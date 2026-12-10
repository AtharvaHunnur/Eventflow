"""Tests for Event CRUD, validation, status transitions, gallery, and org isolation."""
import shutil
import tempfile
from datetime import timedelta
from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from accounts.tests import make_test_image


class EventIsolationAndCrudTests(APITestCase):
    def setUp(self):
        self.temp_media = tempfile.mkdtemp()
        self.addCleanup(lambda: shutil.rmtree(self.temp_media, ignore_errors=True))

        res_a = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Org Alpha',
                'email': 'alpha@events.org',
                'phone': '+91 9000011111',
                'password': 'AlphaPassword#2027',
            },
            format='json',
        )
        self.token_a = res_a.json()['tokens']['access']

        res_b = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Org Beta',
                'email': 'beta@events.org',
                'phone': '+91 9000022222',
                'password': 'BetaPassword#2027',
            },
            format='json',
        )
        self.token_b = res_b.json()['tokens']['access']

        self.future_date = (timezone.localdate() + timedelta(days=15)).isoformat()
        self.event_payload = {
            'title': 'TechSummit 2027',
            'description': 'Annual developer conference.',
            'category': 'conference',
            'event_date': self.future_date,
            'start_time': '09:30:00',
            'end_time': '17:00:00',
            'mode': 'offline',
            'venue_name': 'Convention Hall A',
            'venue_address': '123 Innovation Drive',
            'organizer_name': 'Priya Sharma',
            'organizer_email': 'priya@events.org',
            'organizer_phone': '+91 9000011111',
            'max_capacity': 250,
        }

    def test_create_event_with_media_and_status_actions(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')
        with override_settings(MEDIA_ROOT=self.temp_media):
            payload = {
                **self.event_payload,
                'banner': make_test_image('banner.png', size=(300, 120)),
                'logo': make_test_image('logo.png', size=(80, 80)),
            }
            create_res = self.client.post('/api/events/', payload, format='multipart')
            self.assertEqual(create_res.status_code, 201)
            event = create_res.json()
            self.assertEqual(event['status'], 'draft')
            self.assertEqual(event['slug'], 'techsummit-2027')
            self.assertTrue(bool(event['banner']))

            # Gallery upload
            gallery_res = self.client.post(
                f"/api/events/{event['id']}/gallery/",
                {'image': make_test_image('gal1.png'), 'caption': 'Main Auditorium'},
                format='multipart',
            )
            self.assertEqual(gallery_res.status_code, 201)

            # Publish & Unpublish
            pub_res = self.client.post(f"/api/events/{event['id']}/publish/")
            self.assertEqual(pub_res.status_code, 200)
            self.assertEqual(pub_res.json()['status'], 'published')

            close_res = self.client.post(f"/api/events/{event['id']}/close-registrations/")
            self.assertEqual(close_res.status_code, 200)
            self.assertFalse(close_res.json()['registrations_open'])

            unpub_res = self.client.post(f"/api/events/{event['id']}/unpublish/")
            self.assertEqual(unpub_res.status_code, 200)
            self.assertEqual(unpub_res.json()['status'], 'draft')

    def test_event_date_time_and_mode_validation(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')

        # Past date rejected
        past_payload = {
            **self.event_payload,
            'event_date': (timezone.localdate() - timedelta(days=2)).isoformat(),
        }
        res_past = self.client.post('/api/events/', past_payload, format='json')
        self.assertEqual(res_past.status_code, 400)
        self.assertIn('event_date', res_past.json())

        # End time <= start time rejected
        bad_time = {**self.event_payload, 'start_time': '15:00:00', 'end_time': '14:00:00'}
        res_time = self.client.post('/api/events/', bad_time, format='json')
        self.assertEqual(res_time.status_code, 400)
        self.assertIn('end_time', res_time.json())

        # Online mode without meeting_link rejected
        online_bad = {**self.event_payload, 'mode': 'online', 'meeting_link': ''}
        res_mode = self.client.post('/api/events/', online_bad, format='json')
        self.assertEqual(res_mode.status_code, 400)
        self.assertIn('meeting_link', res_mode.json())

    def test_organization_isolation_blocks_cross_tenant_access(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')
        create_res = self.client.post('/api/events/', self.event_payload, format='json')
        event_id = create_res.json()['id']

        # Switch to Org B
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_b}')
        list_b = self.client.get('/api/events/')
        self.assertEqual(list_b.status_code, 200)
        self.assertEqual(len(list_b.json()), 0)

        get_res = self.client.get(f'/api/events/{event_id}/')
        self.assertEqual(get_res.status_code, 403)

        patch_res = self.client.patch(
            f'/api/events/{event_id}/',
            {'title': 'Hijacked Title'},
            format='json',
        )
        self.assertEqual(patch_res.status_code, 403)

        del_res = self.client.delete(f'/api/events/{event_id}/')
        self.assertEqual(del_res.status_code, 403)

        pub_res = self.client.post(f'/api/events/{event_id}/publish/')
        self.assertEqual(pub_res.status_code, 403)

