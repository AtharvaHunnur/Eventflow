"""Platform Administrator moderation and analytics views."""
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsPlatformAdmin
from events.models import Event, EventReport
from organizations.models import Organization
from registrations.models import Registration


class AdminOverviewView(APIView):
    """GET /api/admin/overview/ — Platform-wide statistics for admins only."""

    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        return Response({
            'total_organizations': Organization.objects.count(),
            'active_organizations': Organization.objects.filter(is_active=True).count(),
            'total_events': Event.objects.count(),
            'published_events': Event.objects.filter(status=Event.Status.PUBLISHED).count(),
            'taken_down_events': Event.objects.filter(status=Event.Status.TAKEN_DOWN).count(),
            'total_registrations': Registration.objects.filter(
                status=Registration.Status.CONFIRMED
            ).count(),
            'open_reports': EventReport.objects.filter(status=EventReport.ReportStatus.OPEN).count(),
        })


class AdminOrganizationListView(APIView):
    """GET /api/admin/organizations/ — View all registered organizations."""

    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        qs = Organization.objects.annotate(
            events_count=Count('events', distinct=True),
            registrations_count=Count(
                'events__registrations',
                filter=Q(events__registrations__status=Registration.Status.CONFIRMED),
                distinct=True,
            ),
        ).order_by('-created_at')

        search = (request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(email__icontains=search))

        active_filter = request.query_params.get('is_active')
        if active_filter in ('true', 'false'):
            qs = qs.filter(is_active=(active_filter == 'true'))

        data = [
            {
                'id': org.id,
                'name': org.name,
                'slug': org.slug,
                'email': org.email,
                'phone': org.phone,
                'is_active': org.is_active,
                'events_count': org.events_count,
                'registrations_count': org.registrations_count,
                'created_at': org.created_at,
            }
            for org in qs
        ]
        return Response(data)


class AdminOrganizationDetailView(APIView):
    """PATCH /api/admin/organizations/{id}/ — Activate or deactivate an organization."""

    permission_classes = [IsPlatformAdmin]

    def patch(self, request, pk):
        org = get_object_or_404(Organization, pk=pk)
        if 'is_active' not in request.data:
            return Response(
                {'is_active': 'This field is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        is_active = bool(request.data.get('is_active'))
        org.is_active = is_active
        org.save(update_fields=['is_active', 'updated_at'])
        return Response({
            'id': org.id,
            'name': org.name,
            'email': org.email,
            'is_active': org.is_active,
        })


class AdminEventListView(APIView):
    """GET /api/admin/events/ — View all platform events across organizations."""

    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        qs = Event.objects.select_related('organization').annotate(
            registrations_count=Count(
                'registrations',
                filter=Q(registrations__status=Registration.Status.CONFIRMED),
                distinct=True,
            ),
            open_reports_count=Count(
                'reports',
                filter=Q(reports__status=EventReport.ReportStatus.OPEN),
                distinct=True,
            ),
        ).order_by('-created_at')

        status_filter = (request.query_params.get('status') or '').strip()
        if status_filter and status_filter != 'all':
            qs = qs.filter(status=status_filter)

        search = (request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(
                Q(title__icontains=search) | Q(organization__name__icontains=search)
            )

        data = [
            {
                'id': ev.id,
                'title': ev.title,
                'slug': ev.slug,
                'organization_id': ev.organization_id,
                'organization_name': ev.organization.name,
                'event_date': ev.event_date,
                'status': ev.status,
                'registrations_open': ev.registrations_open,
                'takedown_reason': ev.takedown_reason,
                'registrations_count': ev.registrations_count,
                'open_reports_count': ev.open_reports_count,
                'created_at': ev.created_at,
            }
            for ev in qs
        ]
        return Response(data)


class AdminEventDetailView(APIView):
    """PATCH /api/admin/events/{id}/ — Take down or restore an event."""

    permission_classes = [IsPlatformAdmin]

    def patch(self, request, pk):
        event = get_object_or_404(Event, pk=pk)
        new_status = request.data.get('status')
        if new_status not in (Event.Status.TAKEN_DOWN, Event.Status.DRAFT, Event.Status.PUBLISHED):
            return Response(
                {'status': 'Allowed admin transitions: taken_down, draft, published.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        event.status = new_status
        if new_status == Event.Status.TAKEN_DOWN:
            event.registrations_open = False
            event.takedown_reason = str(
                request.data.get('takedown_reason') or 'Removed by platform administrator.'
            ).strip()
            event.reports.filter(status=EventReport.ReportStatus.OPEN).update(
                status=EventReport.ReportStatus.REVIEWED
            )
        else:
            event.takedown_reason = ''

        event.save()
        return Response({
            'id': event.id,
            'title': event.title,
            'status': event.status,
            'registrations_open': event.registrations_open,
            'takedown_reason': event.takedown_reason,
        })


class AdminReportListView(APIView):
    """GET /api/admin/reports/ — List reported events."""

    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        qs = EventReport.objects.select_related('event', 'event__organization').order_by('-created_at')
        data = [
            {
                'id': r.id,
                'event_id': r.event_id,
                'event_title': r.event.title,
                'event_status': r.event.status,
                'organization_name': r.event.organization.name,
                'reporter_email': r.reporter_email,
                'reason': r.reason,
                'details': r.details,
                'status': r.status,
                'created_at': r.created_at,
            }
            for r in qs
        ]
        return Response(data)

