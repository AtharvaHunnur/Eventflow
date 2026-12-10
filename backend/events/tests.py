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


class LandingPageBuilderTests(APITestCase):
    def setUp(self):
        self.temp_media = tempfile.mkdtemp()
        self.addCleanup(lambda: shutil.rmtree(self.temp_media, ignore_errors=True))

        res_a = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Builder Org A',
                'email': 'buildera@events.org',
                'phone': '+91 9000033333',
                'password': 'BuilderPassword#2027',
            },
            format='json',
        )
        self.token_a = res_a.json()['tokens']['access']

        res_b = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Builder Org B',
                'email': 'builderb@events.org',
                'phone': '+91 9000044444',
                'password': 'BuilderPassword#2027',
            },
            format='json',
        )
        self.token_b = res_b.json()['tokens']['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')
        ev_res = self.client.post(
            '/api/events/',
            {
                'title': 'Design Conference 2027',
                'description': 'UI/UX and full-stack product summit.',
                'category': 'conference',
                'event_date': (timezone.localdate() + timedelta(days=20)).isoformat(),
                'start_time': '09:00:00',
                'end_time': '17:00:00',
                'mode': 'offline',
                'venue_name': 'Design Center',
                'organizer_name': 'Aria',
                'organizer_email': 'aria@events.org',
                'organizer_phone': '+91 9000033333',
            },
            format='json',
        )
        self.event_id = ev_res.json()['id']

    def test_builder_lifecycle_templates_sections_reorder_and_upload(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')

        # Initial GET returns initialized page and starter sections
        page_res = self.client.get(f'/api/events/{self.event_id}/page/')
        self.assertEqual(page_res.status_code, 200)
        data = page_res.json()
        self.assertEqual(data['page']['template_key'], 'modern_conference')
        initial_count = len(data['sections'])
        self.assertGreaterEqual(initial_count, 5)

        # Add sponsor section
        add_res = self.client.post(
            f'/api/events/{self.event_id}/sections/',
            {
                'section_type': 'sponsors',
                'title': 'Our Sponsors',
                'content': {'items': [{'sponsor_name': 'Acme Corp', 'logo': '', 'website_url': 'https://acme.example.com'}]},
            },
            format='json',
        )
        self.assertEqual(add_res.status_code, 201)
        new_section_id = add_res.json()['id']

        # Edit & toggle visibility
        patch_res = self.client.patch(
            f'/api/events/{self.event_id}/sections/{new_section_id}/',
            {'title': 'Platinum Partners', 'is_visible': False},
            format='json',
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.json()['title'], 'Platinum Partners')
        self.assertFalse(patch_res.json()['is_visible'])

        # Reorder sections (move new section to top)
        sections = self.client.get(f'/api/events/{self.event_id}/sections/').json()
        ids = [s['id'] for s in sections]
        reordered = [ids[-1]] + ids[:-1]
        reorder_res = self.client.post(
            f'/api/events/{self.event_id}/sections/reorder/',
            {'ordered_ids': reordered},
            format='json',
        )
        self.assertEqual(reorder_res.status_code, 200)
        self.assertEqual(reorder_res.json()[0]['id'], new_section_id)

        # Switch template & theme via PUT /page/
        put_res = self.client.put(
            f'/api/events/{self.event_id}/page/',
            {
                'template_key': 'minimal_professional',
                'theme_config': {
                    'primary_color': '#0F766E',
                    'accent_color': '#1E293B',
                    'background_color': '#FFFFFF',
                    'font_family': 'Space Grotesk',
                },
            },
            format='json',
        )
        self.assertEqual(put_res.status_code, 200)
        self.assertEqual(put_res.json()['page']['template_key'], 'minimal_professional')
        self.assertEqual(put_res.json()['page']['theme_config']['font_family'], 'Space Grotesk')

        # Upload builder image
        with override_settings(MEDIA_ROOT=self.temp_media):
            up_res = self.client.post(
                f'/api/events/{self.event_id}/builder-upload/',
                {'image': make_test_image('speaker.png')},
                format='multipart',
            )
            self.assertEqual(up_res.status_code, 201)
            self.assertIn('url', up_res.json())

        # Delete section
        del_res = self.client.delete(f'/api/events/{self.event_id}/sections/{new_section_id}/')
        self.assertEqual(del_res.status_code, 204)

    def test_builder_cross_organization_isolation(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_b}')
        self.assertEqual(self.client.get(f'/api/events/{self.event_id}/page/').status_code, 403)
        self.assertEqual(
            self.client.put(
                f'/api/events/{self.event_id}/page/',
                {'template_key': 'minimal_professional'},
                format='json',
            ).status_code,
            403,
        )


class PublicEventDirectoryTests(APITestCase):
    def setUp(self):
        res = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Directory Org',
                'email': 'dir@events.org',
                'phone': '+91 9555500001',
                'password': 'DirPassword#2027',
            },
            format='json',
        )
        self.token = res.json()['tokens']['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token}')

        ev1 = self.client.post(
            '/api/events/',
            {
                'title': 'Public AI Summit',
                'description': 'Open AI meetup.',
                'category': 'conference',
                'event_date': (timezone.localdate() + timedelta(days=10)).isoformat(),
                'start_time': '09:00:00',
                'end_time': '17:00:00',
                'mode': 'hybrid',
                'venue_name': 'Main Hall',
                'meeting_link': 'https://meet.example.com/ai',
                'organizer_name': 'Dir',
                'organizer_email': 'dir@events.org',
                'organizer_phone': '+91 9555500001',
                'max_capacity': 100,
            },
            format='json',
        ).json()
        self.client.post(f"/api/events/{ev1['id']}/publish/")

        # Second event remains draft (must NOT appear in public listing)
        self.client.post(
            '/api/events/',
            {
                'title': 'Private Draft Event',
                'description': 'Hidden.',
                'category': 'workshop',
                'event_date': (timezone.localdate() + timedelta(days=15)).isoformat(),
                'start_time': '10:00:00',
                'end_time': '12:00:00',
                'mode': 'online',
                'meeting_link': 'https://meet.example.com/draft',
                'organizer_name': 'Dir',
                'organizer_email': 'dir@events.org',
                'organizer_phone': '+91 9555500001',
            },
            format='json',
        )

    def test_public_directory_lists_only_published_events_and_filters(self):
        anon = self.client.__class__()
        res = anon.get('/api/public/events/')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]['title'], 'Public AI Summit')
        self.assertEqual(data[0]['seats_remaining'], 100)

        filtered = anon.get('/api/public/events/?category=workshop')
        self.assertEqual(filtered.status_code, 200)
        self.assertEqual(len(filtered.json()), 0)

