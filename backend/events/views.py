"""Organization-isolated event CRUD, status control, and gallery views."""
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsOrganizationOwner, IsOrganizationUser
from .models import Event, EventImage
from .serializers import EventImageSerializer, EventSerializer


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
        serializer = EventSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        event = serializer.save(organization=request.user.organization)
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

