"""Views for dynamic registration form builder."""
import csv
import json
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsOrganizationOwner, IsOrganizationUser
from events.models import Event
from .models import Registration, RegistrationField, RegistrationFile, TicketCategory
from .serializers import (
    PublicRegistrationVerificationSerializer,
    RegistrationFieldSerializer,
    RegistrationSerializer,
    TicketCategorySerializer,
)
from .services import (
    PREDEFINED_FIELD_CATALOG,
    build_qr_png_bytes,
    build_ticket_card_png_bytes,
    ensure_default_registration_fields,
    ensure_default_ticket_category,
    extract_participant_identity,
    generate_registration_code,
    send_registration_confirmation_email,
    validate_dynamic_answers,
)


def get_owned_event(view, request, pk):
    event = get_object_or_404(Event, pk=pk)
    view.check_object_permissions(request, event)
    return event


class RegistrationFieldListCreateView(APIView):
    """GET / POST /api/events/{id}/fields/."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def get(self, request, pk):
        event = get_owned_event(self, request, pk)
        ensure_default_registration_fields(event)
        fields = event.registration_fields.all()
        return Response(RegistrationFieldSerializer(fields, many=True).data)

    def post(self, request, pk):
        event = get_owned_event(self, request, pk)
        ensure_default_registration_fields(event)
        serializer = RegistrationFieldSerializer(
            data=request.data,
            context={'event': event},
        )
        serializer.is_valid(raise_exception=True)
        next_order = event.registration_fields.count()
        field = serializer.save(event=event, display_order=next_order)
        return Response(RegistrationFieldSerializer(field).data, status=status.HTTP_201_CREATED)


class RegistrationFieldCatalogView(APIView):
    """GET /api/events/{id}/fields/catalog/ returning all 11 predefined field presets."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def get(self, request, pk):
        get_owned_event(self, request, pk)
        return Response(PREDEFINED_FIELD_CATALOG)


class RegistrationFieldDetailView(APIView):
    """PATCH / DELETE /api/events/{id}/fields/{field_id}/."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def patch(self, request, pk, field_id):
        event = get_owned_event(self, request, pk)
        field = get_object_or_404(RegistrationField, pk=field_id, event=event)
        serializer = RegistrationFieldSerializer(
            field,
            data=request.data,
            partial=True,
            context={'event': event},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, pk, field_id):
        event = get_owned_event(self, request, pk)
        field = get_object_or_404(RegistrationField, pk=field_id, event=event)
        field.delete()
        for idx, item in enumerate(event.registration_fields.all()):
            if item.display_order != idx:
                item.display_order = idx
                item.save(update_fields=['display_order'])
        return Response(status=status.HTTP_204_NO_CONTENT)


class RegistrationFieldReorderView(APIView):
    """POST /api/events/{id}/fields/reorder/ accepting { ordered_ids: [...] }."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    @transaction.atomic
    def post(self, request, pk):
        event = get_owned_event(self, request, pk)
        ordered_ids = request.data.get('ordered_ids', [])
        if not isinstance(ordered_ids, list):
            return Response(
                {'detail': 'ordered_ids must be a list of field IDs.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        fields_by_id = {f.id: f for f in event.registration_fields.all()}
        if set(ordered_ids) != set(fields_by_id.keys()):
            return Response(
                {'detail': 'ordered_ids must include all fields for this event.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        for idx, fid in enumerate(ordered_ids):
            field = fields_by_id[fid]
            if field.display_order != idx:
                field.display_order = idx
                field.save(update_fields=['display_order'])

        return Response(RegistrationFieldSerializer(event.registration_fields.all(), many=True).data)


class TicketCategoryListCreateView(APIView):
    """GET / POST /api/events/{id}/tickets/."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def get(self, request, pk):
        event = get_owned_event(self, request, pk)
        ensure_default_ticket_category(event)
        return Response(TicketCategorySerializer(event.ticket_categories.all(), many=True).data)

    def post(self, request, pk):
        event = get_owned_event(self, request, pk)
        serializer = TicketCategorySerializer(data=request.data, context={'event': event})
        serializer.is_valid(raise_exception=True)
        ticket = serializer.save(event=event, display_order=event.ticket_categories.count())
        return Response(TicketCategorySerializer(ticket).data, status=status.HTTP_201_CREATED)


class TicketCategoryDetailView(APIView):
    """PATCH / DELETE /api/events/{id}/tickets/{ticket_id}/."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def patch(self, request, pk, ticket_id):
        event = get_owned_event(self, request, pk)
        ticket = get_object_or_404(TicketCategory, pk=ticket_id, event=event)
        serializer = TicketCategorySerializer(
            ticket,
            data=request.data,
            partial=True,
            context={'event': event},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, pk, ticket_id):
        event = get_owned_event(self, request, pk)
        ticket = get_object_or_404(TicketCategory, pk=ticket_id, event=event)
        if ticket.sold_count > 0 or (hasattr(ticket, 'registrations') and ticket.registrations.exists()):
            return Response(
                {'detail': 'Cannot delete a ticket category that already has registrations.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        ticket.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PublicEventRegisterView(APIView):
    """POST /api/public/events/{slug}/register/ — Atomic capacity-locked registration."""

    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request, slug):
        raw_answers = request.data.get('answers', {})
        if isinstance(raw_answers, str):
            try:
                raw_answers = json.loads(raw_answers)
            except json.JSONDecodeError:
                return Response(
                    {'detail': 'Invalid answers JSON payload.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        ticket_category_id = request.data.get('ticket_category_id')
        if not ticket_category_id:
            return Response(
                {'ticket_category_id': 'Please select a ticket category.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        uploaded_files = {}
        for key, file_obj in request.FILES.items():
            clean_key = key[5:] if key.startswith('file_') else key
            uploaded_files[clean_key] = file_obj

        try:
            with transaction.atomic():
                event = get_object_or_404(
                    Event.objects.select_for_update().select_related('organization'),
                    slug=slug,
                )
                if event.status != Event.Status.PUBLISHED or not event.organization.is_active:
                    return Response(
                        {'detail': 'This event is not open for public registration.'},
                        status=status.HTTP_404_NOT_FOUND,
                    )

                now = timezone.now()
                if not event.registrations_open:
                    return Response(
                        {'detail': 'Registrations are currently closed for this event.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if event.registration_start and now < event.registration_start:
                    return Response(
                        {'detail': 'Registrations have not opened yet.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if event.registration_end and now > event.registration_end:
                    return Response(
                        {'detail': 'The registration deadline has passed.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                ticket = TicketCategory.objects.select_for_update().filter(
                    pk=ticket_category_id,
                    event=event,
                ).first()
                if ticket is None:
                    return Response(
                        {'ticket_category_id': 'Selected ticket category does not belong to this event.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if not ticket.is_available:
                    return Response(
                        {'detail': 'This ticket category is currently unavailable.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if ticket.sold_count >= ticket.total_quantity:
                    return Response(
                        {'detail': f'"{ticket.name}" is sold out.'},
                        status=status.HTTP_409_CONFLICT,
                    )

                confirmed_count = event.registrations.filter(status=Registration.Status.CONFIRMED).count()
                if confirmed_count >= event.max_capacity:
                    return Response(
                        {'detail': 'This event has reached maximum capacity.'},
                        status=status.HTTP_409_CONFLICT,
                    )

                fields = list(event.registration_fields.all())
                cleaned_answers, validation_errors = validate_dynamic_answers(
                    fields,
                    raw_answers,
                    uploaded_files=uploaded_files,
                )
                if validation_errors:
                    return Response({'errors': validation_errors}, status=status.HTTP_400_BAD_REQUEST)

                participant_name, participant_email, participant_phone = extract_participant_identity(
                    fields, cleaned_answers
                )

                if participant_email and event.registrations.filter(
                    participant_email__iexact=participant_email,
                    status=Registration.Status.CONFIRMED,
                ).exists():
                    return Response(
                        {'detail': 'A registration already exists for this email address.'},
                        status=status.HTTP_409_CONFLICT,
                    )

                registration = Registration.objects.create(
                    registration_id=generate_registration_code(),
                    event=event,
                    ticket_category=ticket,
                    participant_name=participant_name,
                    participant_email=participant_email,
                    participant_phone=participant_phone,
                    answers=cleaned_answers,
                    status=Registration.Status.CONFIRMED,
                )

                for field_key, file_obj in uploaded_files.items():
                    RegistrationFile.objects.create(
                        registration=registration,
                        field_key=field_key,
                        file=file_obj,
                        original_filename=file_obj.name,
                        file_size=file_obj.size,
                    )

                ticket.sold_count += 1
                ticket.save(update_fields=['sold_count', 'updated_at'])
        except IntegrityError:
            return Response(
                {'detail': 'A registration already exists for this email address.'},
                status=status.HTTP_409_CONFLICT,
            )

        # Send confirmation email outside atomic DB transaction so email failures never break registration
        send_registration_confirmation_email(registration)

        return Response(
            PublicRegistrationVerificationSerializer(registration).data,
            status=status.HTTP_201_CREATED,
        )


class PublicRegistrationVerifyView(APIView):
    """GET /api/public/registrations/{verification_token}/verify/."""

    permission_classes = [AllowAny]

    def get(self, request, verification_token):
        registration = get_object_or_404(
            Registration.objects.select_related('event', 'event__organization', 'ticket_category'),
            verification_token=verification_token,
        )
        return Response(PublicRegistrationVerificationSerializer(registration).data)


class PublicRegistrationQRView(APIView):
    """GET /api/public/registrations/{verification_token}/ticket-qr/."""

    permission_classes = [AllowAny]

    def get(self, request, verification_token):
        registration = get_object_or_404(Registration, verification_token=verification_token)
        png_bytes = build_qr_png_bytes(registration.verification_token)
        return HttpResponse(png_bytes, content_type='image/png')


class PublicRegistrationTicketCardView(APIView):
    """GET /api/public/registrations/{verification_token}/ticket-card/."""

    permission_classes = [AllowAny]

    def get(self, request, verification_token):
        registration = get_object_or_404(
            Registration.objects.select_related('event', 'event__organization', 'ticket_category'),
            verification_token=verification_token,
        )
        png_bytes = build_ticket_card_png_bytes(registration)
        response = HttpResponse(png_bytes, content_type='image/png')
        response['Content-Disposition'] = (
            f'attachment; filename="ticket-{registration.registration_id}.png"'
        )
        return response


def filter_event_registrations(event, query_params):
    """Apply search, ticket category, status, and date filters for an Event."""
    qs = event.registrations.select_related('ticket_category').prefetch_related('files')

    search = (query_params.get('search') or '').strip()
    if search:
        qs = qs.filter(
            Q(participant_name__icontains=search)
            | Q(participant_email__icontains=search)
            | Q(participant_phone__icontains=search)
            | Q(registration_id__icontains=search)
        )

    ticket_id = (query_params.get('ticket_category') or '').strip()
    if ticket_id:
        qs = qs.filter(ticket_category_id=ticket_id)

    reg_status = (query_params.get('status') or '').strip()
    if reg_status:
        qs = qs.filter(status=reg_status)

    reg_date = (query_params.get('date') or '').strip()
    if reg_date:
        qs = qs.filter(created_at__date=reg_date)

    date_from = (query_params.get('date_from') or '').strip()
    if date_from:
        qs = qs.filter(created_at__date__gte=date_from)

    date_to = (query_params.get('date_to') or '').strip()
    if date_to:
        qs = qs.filter(created_at__date__lte=date_to)

    return qs


class ParticipantPagination(PageNumberPagination):
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100


class EventRegistrationListView(APIView):
    """GET /api/events/{id}/registrations/ — Paginated, filterable participant list."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def get(self, request, pk):
        event = get_owned_event(self, request, pk)
        qs = filter_event_registrations(event, request.query_params)
        paginator = ParticipantPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        serializer = RegistrationSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)


class EventRegistrationDetailView(APIView):
    """GET /api/events/{id}/registrations/{registration_id}/ — Single participant detail."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def get(self, request, pk, reg_id):
        event = get_owned_event(self, request, pk)
        registration = get_object_or_404(
            Registration.objects.select_related('ticket_category').prefetch_related('files'),
            pk=reg_id,
            event=event,
        )
        return Response(RegistrationSerializer(registration, context={'request': request}).data)


class EventRegistrationExportCSVView(APIView):
    """GET /api/events/{id}/export/ — Export participants & dynamic answers as CSV."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def get(self, request, pk):
        event = get_owned_event(self, request, pk)
        qs = filter_event_registrations(event, request.query_params)
        fields = list(event.registration_fields.all())

        response = HttpResponse(content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="{event.slug}-participants.csv"'
        response.write('\ufeff')

        writer = csv.writer(response)
        header = [
            'Registration ID',
            'Participant Name',
            'Email',
            'Phone',
            'Ticket Category',
            'Status',
            'Email Sent',
            'Registered At',
        ] + [f.label for f in fields]
        writer.writerow(header)

        for reg in qs:
            answers = reg.answers or {}
            dynamic_cols = []
            for f in fields:
                val = answers.get(f.field_key, '')
                if isinstance(val, list):
                    val = '; '.join(str(v) for v in val)
                elif isinstance(val, bool):
                    val = 'Yes' if val else 'No'
                dynamic_cols.append(val)

            writer.writerow([
                reg.registration_id,
                reg.participant_name,
                reg.participant_email,
                reg.participant_phone,
                reg.ticket_category.name,
                reg.status,
                'Yes' if reg.confirmation_email_sent else 'No',
                reg.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            ] + dynamic_cols)

        return response
