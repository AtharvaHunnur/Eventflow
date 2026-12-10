"""Tests for Organization Dashboard real-time metrics and isolation."""
from datetime import timedelta
from django.utils import timezone
from rest_framework.test import APITestCase

from events.models import Event
from organizations.models import Organization
from accounts.models import User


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


class PlatformAdminTests(APITestCase):
    def setUp(self):
        org_res = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Moderation Org',
                'email': 'mod@events.org',
                'phone': '+91 9444400001',
                'password': 'ModPassword#2027',
            },
            format='json',
        )
        self.org_token = org_res.json()['tokens']['access']
        self.org = Organization.objects.get(email='mod@events.org')

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.org_token}')
        ev = self.client.post(
            '/api/events/',
            {
                'title': 'Reported Event',
                'description': 'Test event.',
                'category': 'meetup',
                'event_date': (timezone.localdate() + timedelta(days=10)).isoformat(),
                'start_time': '10:00:00',
                'end_time': '13:00:00',
                'mode': 'online',
                'meeting_link': 'https://meet.example.com/mod',
                'organizer_name': 'Mod',
                'organizer_email': 'mod@events.org',
                'organizer_phone': '+91 9444400001',
            },
            format='json',
        ).json()
        self.event_id = ev['id']
        self.slug = ev['slug']
        self.client.post(f'/api/events/{self.event_id}/publish/')

        User.objects.create_superuser(
            email='super@eventflow.org',
            password='SuperPassword#2027',
            full_name='Super Admin',
        )
        admin_res = self.client.post(
            '/api/auth/admin-login/',
            {'email': 'super@eventflow.org', 'password': 'SuperPassword#2027'},
            format='json',
        )
        self.admin_token = admin_res.json()['tokens']['access']

    def test_ordinary_org_blocked_and_admin_can_moderate(self):
        # Ordinary org blocked from admin endpoints
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.org_token}')
        self.assertEqual(self.client.get('/api/admin/overview/').status_code, 403)
        self.assertEqual(self.client.get('/api/admin/organizations/').status_code, 403)
        self.assertEqual(self.client.get('/api/admin/events/').status_code, 403)

        # Admin can view overview, take down event, and deactivate organization
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.admin_token}')
        ov = self.client.get('/api/admin/overview/')
        self.assertEqual(ov.status_code, 200)
        self.assertEqual(ov.json()['total_organizations'], 1)
        self.assertEqual(ov.json()['published_events'], 1)

        takedown = self.client.patch(
            f'/api/admin/events/{self.event_id}/',
            {'status': 'taken_down', 'takedown_reason': 'Policy violation'},
            format='json',
        )
        self.assertEqual(takedown.status_code, 200)
        self.assertEqual(takedown.json()['status'], 'taken_down')

        # Taken down event disappears from public URL
        anon = self.client.__class__()
        self.assertEqual(anon.get(f'/api/public/events/{self.slug}/').status_code, 404)

        # Deactivate organization
        deact = self.client.patch(
            f'/api/admin/organizations/{self.org.id}/',
            {'is_active': False},
            format='json',
        )
        self.assertEqual(deact.status_code, 200)
        self.assertFalse(deact.json()['is_active'])

        # Deactivated org is now blocked from org APIs
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.org_token}')
        self.assertEqual(self.client.get('/api/events/').status_code, 403)

