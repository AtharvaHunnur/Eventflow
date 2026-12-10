"""Organization dashboard and per-event analytics APIs."""
from django.apps import apps
from django.db.models import Count
from django.db.models.functions import TruncDate
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsOrganizationOwner, IsOrganizationUser
from events.models import Event
from events.serializers import EventSerializer
from registrations.models import Registration
from registrations.services import compute_event_availability


class OrganizationDashboardView(APIView):
    """GET /api/dashboard/ — Real-time metrics for the authenticated organization."""

    permission_classes = [IsOrganizationUser]

    def get(self, request):
        org = request.user.organization
        today = timezone.localdate()

        org_events = Event.objects.filter(organization=org)
        total_events = org_events.count()
        active_events = org_events.filter(
            status=Event.Status.PUBLISHED,
            event_date__gte=today,
        ).count()

        upcoming_qs = (
            org_events.filter(event_date__gte=today)
            .exclude(status__in=[Event.Status.CANCELLED, Event.Status.TAKEN_DOWN])
            .order_by('event_date', 'start_time')
        )
        past_qs = org_events.filter(event_date__lt=today).order_by('-event_date', '-start_time')

        upcoming_count = upcoming_qs.count()
        past_count = past_qs.count()

        total_registrations = 0
        recent_registrations = []

        try:
            Registration = apps.get_model('registrations', 'Registration')
        except LookupError:
            Registration = None

        if Registration is not None:
            reg_qs = Registration.objects.filter(
                event__organization=org,
                status='confirmed',
            ).select_related('event', 'ticket_category')
            total_registrations = reg_qs.count()
            recent_registrations = [
                {
                    'id': reg.id,
                    'registration_id': reg.registration_id,
                    'participant_name': reg.participant_name,
                    'participant_email': reg.participant_email,
                    'event_id': reg.event_id,
                    'event_title': reg.event.title,
                    'ticket_category': reg.ticket_category.name,
                    'status': reg.status,
                    'created_at': reg.created_at,
                }
                for reg in reg_qs.order_by('-created_at')[:6]
            ]

        return Response({
            'summary': {
                'total_events': total_events,
                'active_events': active_events,
                'total_registrations': total_registrations,
                'upcoming_events': upcoming_count,
                'past_events': past_count,
            },
            'upcoming_events': EventSerializer(
                upcoming_qs[:5], many=True, context={'request': request}
            ).data,
            'past_events': EventSerializer(
                past_qs[:5], many=True, context={'request': request}
            ).data,
            'recent_registrations': recent_registrations,
        })


class EventAnalyticsView(APIView):
    """GET /api/events/{id}/stats/ — Per-event analytics, ticket breakdown & Recharts trends."""

    permission_classes = [IsOrganizationUser, IsOrganizationOwner]

    def get(self, request, pk):
        event = get_object_or_404(Event, pk=pk)
        self.check_object_permissions(request, event)

        availability = compute_event_availability(event)
        confirmed_qs = event.registrations.filter(status=Registration.Status.CONFIRMED)
        cancelled_count = event.registrations.filter(status=Registration.Status.CANCELLED).count()

        by_ticket = [
            {
                'id': t.id,
                'name': t.name,
                'sold_count': t.sold_count,
                'total_quantity': t.total_quantity,
                'remaining_seats': t.remaining_seats,
                'is_available': t.is_available,
            }
            for t in event.ticket_categories.all()
        ]

        trends_qs = (
            confirmed_qs.annotate(date=TruncDate('created_at'))
            .values('date')
            .annotate(count=Count('id'))
            .order_by('date')
        )
        trends = [
            {'date': row['date'].isoformat(), 'count': row['count']}
            for row in trends_qs
            if row['date'] is not None
        ]

        return Response({
            'event_id': event.id,
            'event_title': event.title,
            'total_registrations': confirmed_qs.count(),
            'cancelled_registrations': cancelled_count,
            'max_capacity': event.max_capacity,
            'seats_remaining': availability['overall_remaining'],
            'can_register': availability['can_register'],
            'registration_status_reason': availability['reason'],
            'by_ticket_category': by_ticket,
            'trends_over_time': trends,
        })

