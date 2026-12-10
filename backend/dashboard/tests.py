"""Tests for Organization Dashboard real-time metrics and isolation."""
from datetime import timedelta
from django.utils import timezone
from rest_framework.test import APITestCase

from events.models import Event
from organizations.models import Organization


class DashboardTests(APITestCase):
    def setUp(self):
        res_a = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Dash Org A',
                'email': 'dasha@example.com',
                'phone': '+91 9111111111',
                'password': 'DashPassword#2027',
            },
            format='json',
        )
        self.token_a = res_a.json()['tokens']['access']
        self.org_a = Organization.objects.get(email='dasha@example.com')

        res_b = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Dash Org B',
                'email': 'dashb@example.com',
                'phone': '+91 9222222222',
                'password': 'DashPassword#2027',
            },
            format='json',
        )
        self.org_b = Organization.objects.get(email='dashb@example.com')

        today = timezone.localdate()
        # Upcoming published for Org A
        Event.objects.create(
            organization=self.org_a,
            title='Upcoming Conf',
            description='Desc',
            category='conference',
            event_date=today + timedelta(days=5),
            start_time='10:00:00',
            end_time='16:00:00',
            mode='online',
            meeting_link='https://meet.example.com/1',
            organizer_name='Org A',
            organizer_email='dasha@example.com',
            organizer_phone='+91 9111111111',
            status=Event.Status.PUBLISHED,
        )
        # Past event for Org A
        Event.objects.create(
            organization=self.org_a,
            title='Past Meetup',
            description='Desc',
            category='meetup',
            event_date=today - timedelta(days=10),
            start_time='10:00:00',
            end_time='12:00:00',
            mode='offline',
            venue_name='Hall 1',
            organizer_name='Org A',
            organizer_email='dasha@example.com',
            organizer_phone='+91 9111111111',
            status=Event.Status.PUBLISHED,
        )
        # Event belonging to Org B (must never leak into Org A's dashboard)
        Event.objects.create(
            organization=self.org_b,
            title='Org B Secret Event',
            description='Desc',
            category='workshop',
            event_date=today + timedelta(days=3),
            start_time='10:00:00',
            end_time='12:00:00',
            mode='online',
            meeting_link='https://meet.example.com/b',
            organizer_name='Org B',
            organizer_email='dashb@example.com',
            organizer_phone='+91 9222222222',
            status=Event.Status.PUBLISHED,
        )

    def test_dashboard_aggregates_only_own_organization(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')
        res = self.client.get('/api/dashboard/')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data['summary']['total_events'], 2)
        self.assertEqual(data['summary']['active_events'], 1)
        self.assertEqual(data['summary']['upcoming_events'], 1)
        self.assertEqual(data['summary']['past_events'], 1)
        self.assertEqual(len(data['upcoming_events']), 1)
        self.assertEqual(data['upcoming_events'][0]['title'], 'Upcoming Conf')
        self.assertEqual(len(data['past_events']), 1)

