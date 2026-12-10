"""Organization-isolated event CRUD, status control, and gallery views."""
import os
import uuid
from django.core.files.storage import default_storage
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsOrganizationOwner, IsOrganizationUser
from config.validators import validate_image_file
from .models import Event, EventImage, PageSection
from .serializers import (
    EventImageSerializer,
    EventPageSerializer,
    EventReportSerializer,
    EventSerializer,
    PageSectionSerializer,
    PublicEventSerializer,
    PublicEventSummarySerializer,
)
from .services import default_section_content, ensure_default_event_page


def get_owned_event(view, request, pk):
    """Fetch event and enforce strict organization ownership."""
    event = get_object_or_404(Event, pk=pk)
    view.check_object_permissions(request, event)
    return event


class EventListCreateView(APIView):
    """GET / POST /api/events/ scoped strictly to request.user.organization."""

    permission_classes = [IsOrganizationUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        org = request.user.organization
        qs = Event.objects.filter(organization=org).prefetch_related('gallery_images')

        status_filter = request.query_params.get('status', '').strip()
        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)

        search = request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(category__icontains=search))

        serializer = EventSerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)

    def post(self, request):
        from registrations.services import (
            ensure_default_registration_fields,
            ensure_default_ticket_category,
        )

        serializer = EventSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        event = serializer.save(organization=request.user.organization)
        ensure_default_event_page(event)
        ensure_default_registration_fields(event)
        ensure_default_ticket_category(event)
        return Response(
            EventSerializer(event, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class EventDetailView(APIView):
    """GET / PUT / PATCH / DELETE /api/events/{id}/ with strict ownership check."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request, pk):
        event = get_owned_event(self, request, pk)
        return Response(EventSerializer(event, context={'request': request}).data)

    def put(self, request, pk):
        return self._update(request, pk, partial=False)

    def patch(self, request, pk):
        return self._update(request, pk, partial=True)

    def _update(self, request, pk, partial):
        event = get_owned_event(self, request, pk)
        if event.status == Event.Status.TAKEN_DOWN:
            return Response(
                {'detail': 'This event has been taken down by an administrator and cannot be edited.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = EventSerializer(
            event,
            data=request.data,
            partial=partial,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(EventSerializer(updated, context={'request': request}).data)

    def delete(self, request, pk):
        event = get_owned_event(self, request, pk)
        event.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventStatusActionView(APIView):
    """POST /api/events/{id}/{action}/ for publish, unpublish, close/reopen registrations, cancel."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]
    action = None

    def post(self, request, pk):
        event = get_owned_event(self, request, pk)

        if event.status == Event.Status.TAKEN_DOWN:
            return Response(
                {'detail': 'Taken-down events cannot be modified or republished.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        if self.action == 'publish':
            if event.status == Event.Status.CANCELLED:
                return Response(
                    {'detail': 'Cancelled events cannot be published.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            event.status = Event.Status.PUBLISHED
        elif self.action == 'unpublish':
            event.status = Event.Status.DRAFT
        elif self.action == 'close_registrations':
            event.registrations_open = False
        elif self.action == 'reopen_registrations':
            if event.status == Event.Status.CANCELLED:
                return Response(
                    {'detail': 'Cannot reopen registrations for a cancelled event.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            event.registrations_open = True
        elif self.action == 'cancel':
            event.status = Event.Status.CANCELLED
            event.registrations_open = False

        event.save()
        return Response(EventSerializer(event, context={'request': request}).data)


class EventGalleryView(APIView):
    """GET / POST /api/events/{id}/gallery/ for bonus multiple event images."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request, pk):
        event = get_owned_event(self, request, pk)
        images = event.gallery_images.all()
        return Response(EventImageSerializer(images, many=True, context={'request': request}).data)

    def post(self, request, pk):
        event = get_owned_event(self, request, pk)
        serializer = EventImageSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        next_order = event.gallery_images.count()
        img = serializer.save(event=event, display_order=next_order)
        return Response(
            EventImageSerializer(img, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class EventGalleryDetailView(APIView):
    """DELETE /api/events/{id}/gallery/{image_id}/."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def delete(self, request, pk, image_id):
        event = get_owned_event(self, request, pk)
        image = get_object_or_404(EventImage, pk=image_id, event=event)
        image.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventPageView(APIView):
    """GET / PUT /api/events/{id}/page/ for landing page template, theme & sections."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def get(self, request, pk):
        event = get_owned_event(self, request, pk)
        page = ensure_default_event_page(event)
        sections = event.sections.all()
        return Response({
            'event': EventSerializer(event, context={'request': request}).data,
            'page': EventPageSerializer(page).data,
            'sections': PageSectionSerializer(sections, many=True).data,
        })

    @transaction.atomic
    def put(self, request, pk):
        event = get_owned_event(self, request, pk)
        page = ensure_default_event_page(event)

        page_payload = {
            'template_key': request.data.get('template_key', page.template_key),
            'theme_config': request.data.get('theme_config', page.theme_config),
        }
        page_serializer = EventPageSerializer(page, data=page_payload, partial=True)
        page_serializer.is_valid(raise_exception=True)
        page_serializer.save()

        # Optional bulk section save when builder submits updated sections list
        sections_data = request.data.get('sections')
        if isinstance(sections_data, list):
            existing_map = {sec.id: sec for sec in event.sections.all()}
            for idx, item in enumerate(sections_data):
                sec_id = item.get('id')
                if sec_id and sec_id in existing_map:
                    sec = existing_map[sec_id]
                    sec_serializer = PageSectionSerializer(
                        sec,
                        data={
                            'title': item.get('title', sec.title),
                            'content': item.get('content', sec.content),
                            'is_visible': item.get('is_visible', sec.is_visible),
                            'display_order': idx,
                        },
                        partial=True,
                    )
                    sec_serializer.is_valid(raise_exception=True)
                    sec_serializer.save()

        sections = event.sections.all()
        return Response({
            'event': EventSerializer(event, context={'request': request}).data,
            'page': EventPageSerializer(page).data,
            'sections': PageSectionSerializer(sections, many=True).data,
        })


class PageSectionListCreateView(APIView):
    """GET / POST /api/events/{id}/sections/."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def get(self, request, pk):
        event = get_owned_event(self, request, pk)
        ensure_default_event_page(event)
        return Response(PageSectionSerializer(event.sections.all(), many=True).data)

    def post(self, request, pk):
        event = get_owned_event(self, request, pk)
        ensure_default_event_page(event)

        section_type = request.data.get('section_type')
        data = dict(request.data)
        if 'content' not in data or not data['content']:
            data['content'] = default_section_content(event, section_type)
        if 'title' not in data or not str(data['title']).strip():
            label_map = dict(PageSection.SectionType.choices)
            data['title'] = label_map.get(section_type, 'New Section')
        data['display_order'] = event.sections.count()

        serializer = PageSectionSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        section = serializer.save(event=event)
        return Response(PageSectionSerializer(section).data, status=status.HTTP_201_CREATED)


class PageSectionDetailView(APIView):
    """PATCH / DELETE /api/events/{id}/sections/{section_id}/."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def patch(self, request, pk, section_id):
        event = get_owned_event(self, request, pk)
        section = get_object_or_404(PageSection, pk=section_id, event=event)
        serializer = PageSectionSerializer(section, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def delete(self, request, pk, section_id):
        event = get_owned_event(self, request, pk)
        section = get_object_or_404(PageSection, pk=section_id, event=event)
        section.delete()
        # Normalize remaining display_order values
        for idx, sec in enumerate(event.sections.all()):
            if sec.display_order != idx:
                sec.display_order = idx
                sec.save(update_fields=['display_order'])
        return Response(status=status.HTTP_204_NO_CONTENT)


class PageSectionReorderView(APIView):
    """POST /api/events/{id}/sections/reorder/ accepting { ordered_ids: [...] }."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    @transaction.atomic
    def post(self, request, pk):
        event = get_owned_event(self, request, pk)
        ordered_ids = request.data.get('ordered_ids', [])
        if not isinstance(ordered_ids, list):
            return Response(
                {'detail': 'ordered_ids must be a list of section IDs.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        sections_by_id = {sec.id: sec for sec in event.sections.all()}
        if set(ordered_ids) != set(sections_by_id.keys()):
            return Response(
                {'detail': 'ordered_ids must include every section belonging to this event.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        for idx, sec_id in enumerate(ordered_ids):
            sec = sections_by_id[sec_id]
            if sec.display_order != idx:
                sec.display_order = idx
                sec.save(update_fields=['display_order'])

        return Response(PageSectionSerializer(event.sections.all(), many=True).data)


class BuilderImageUploadView(APIView):
    """POST /api/events/{id}/builder-upload/ for hero/speaker/sponsor images."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        event = get_owned_event(self, request, pk)
        image_file = request.FILES.get('image')
        if not image_file:
            return Response({'image': 'An image file is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            validate_image_file(image_file)
        except Exception as exc:
            msg = getattr(exc, 'message', str(exc))
            return Response({'image': msg}, status=status.HTTP_400_BAD_REQUEST)

        ext = os.path.splitext(image_file.name)[1].lower() or '.png'
        storage_path = f'events/builder/{event.id}/{uuid.uuid4().hex}{ext}'
        saved_name = default_storage.save(storage_path, image_file)
        file_url = default_storage.url(saved_name)
        if file_url.startswith('/'):
            file_url = request.build_absolute_uri(file_url)
        return Response({'url': file_url}, status=status.HTTP_201_CREATED)


class PublicEventListView(APIView):
    """GET /api/public/events/ — List all published events from active organizations."""

    permission_classes = [AllowAny]

    def get(self, request):
        qs = (
            Event.objects.filter(
                status=Event.Status.PUBLISHED,
                organization__is_active=True,
            )
            .select_related('organization')
            .prefetch_related('ticket_categories', 'registrations')
            .order_by('event_date', 'start_time')
        )

        search = (request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(venue_name__icontains=search)
                | Q(organization__name__icontains=search)
                | Q(category__icontains=search)
            )

        category = (request.query_params.get('category') or '').strip()
        if category and category != 'all':
            qs = qs.filter(category=category)

        mode = (request.query_params.get('mode') or '').strip()
        if mode and mode != 'all':
            qs = qs.filter(mode=mode)

        serializer = PublicEventSummarySerializer(qs, many=True, context={'request': request})
        return Response(serializer.data)


class PublicEventDetailView(APIView):
    """GET /api/public/events/{slug}/ — Public landing page, tickets & dynamic form schema."""

    permission_classes = [AllowAny]

    def get(self, request, slug):
        from registrations.serializers import RegistrationFieldSerializer, TicketCategorySerializer
        from registrations.services import (
            compute_event_availability,
            ensure_default_registration_fields,
            ensure_default_ticket_category,
        )

        event = get_object_or_404(
            Event.objects.select_related('organization').prefetch_related('gallery_images'),
            slug=slug,
            status=Event.Status.PUBLISHED,
            organization__is_active=True,
        )
        page = ensure_default_event_page(event)
        ensure_default_registration_fields(event)
        ensure_default_ticket_category(event)

        visible_sections = event.sections.filter(is_visible=True)
        fields = event.registration_fields.all()
        tickets = event.ticket_categories.all()
        availability = compute_event_availability(event)

        return Response({
            'event': PublicEventSerializer(event, context={'request': request}).data,
            'page': EventPageSerializer(page).data,
            'sections': PageSectionSerializer(visible_sections, many=True).data,
            'registration_fields': RegistrationFieldSerializer(fields, many=True).data,
            'ticket_categories': TicketCategorySerializer(tickets, many=True).data,
            'availability': availability,
        })


class PublicEventReportView(APIView):
    """POST /api/public/events/{slug}/report/ — Report an event for admin moderation."""

    permission_classes = [AllowAny]

    def post(self, request, slug):
        event = get_object_or_404(Event, slug=slug, status=Event.Status.PUBLISHED)
        serializer = EventReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        report = serializer.save(event=event)
        return Response(EventReportSerializer(report).data, status=status.HTTP_201_CREATED)

