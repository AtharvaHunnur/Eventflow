"""Views for dynamic registration form builder."""
from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsOrganizationOwner, IsOrganizationUser
from events.models import Event
from .models import RegistrationField
from .serializers import RegistrationFieldSerializer
from .services import PREDEFINED_FIELD_CATALOG, ensure_default_registration_fields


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
