"""Tests for dynamic registration form builder and server-side validation."""
from datetime import timedelta
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework.test import APITestCase

from events.models import Event
from registrations.services import validate_dynamic_answers


class FormBuilderTests(APITestCase):
    def setUp(self):
        res_a = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Form Org A',
                'email': 'forma@events.org',
                'phone': '+91 9000055555',
                'password': 'FormPassword#2027',
            },
            format='json',
        )
        self.token_a = res_a.json()['tokens']['access']

        res_b = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Form Org B',
                'email': 'formb@events.org',
                'phone': '+91 9000066666',
                'password': 'FormPassword#2027',
            },
            format='json',
        )
        self.token_b = res_b.json()['tokens']['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')
        ev_res = self.client.post(
            '/api/events/',
            {
                'title': 'Hackathon 2027',
                'description': '24-hour coding event.',
                'category': 'hackathon',
                'event_date': (timezone.localdate() + timedelta(days=12)).isoformat(),
                'start_time': '09:00:00',
                'end_time': '18:00:00',
                'mode': 'offline',
                'venue_name': 'Tech Hub',
                'organizer_name': 'Dev',
                'organizer_email': 'dev@events.org',
                'organizer_phone': '+91 9000055555',
            },
            format='json',
        )
        self.event_id = ev_res.json()['id']

    def test_starter_fields_catalog_crud_reorder_and_isolation(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')
        fields_res = self.client.get(f'/api/events/{self.event_id}/fields/')
        self.assertEqual(fields_res.status_code, 200)
        self.assertEqual(len(fields_res.json()), 3)

        catalog_res = self.client.get(f'/api/events/{self.event_id}/fields/catalog/')
        self.assertEqual(catalog_res.status_code, 200)
        self.assertEqual(len(catalog_res.json()), 11)

        # Dropdown without options must fail
        bad_dd = self.client.post(
            f'/api/events/{self.event_id}/fields/',
            {'label': 'T-Shirt Size', 'field_type': 'dropdown', 'options': []},
            format='json',
        )
        self.assertEqual(bad_dd.status_code, 400)

        # Valid custom dropdown field
        good_dd = self.client.post(
            f'/api/events/{self.event_id}/fields/',
            {
                'label': 'T-Shirt Size',
                'field_type': 'dropdown',
                'is_required': True,
                'options': ['S', 'M', 'L', 'XL'],
            },
            format='json',
        )
        self.assertEqual(good_dd.status_code, 201)
        new_id = good_dd.json()['id']

        # Edit label
        patch_res = self.client.patch(
            f'/api/events/{self.event_id}/fields/{new_id}/',
            {'label': 'Shirt Size', 'is_required': False},
            format='json',
        )
        self.assertEqual(patch_res.status_code, 200)
        self.assertEqual(patch_res.json()['label'], 'Shirt Size')
        self.assertFalse(patch_res.json()['is_required'])

        # Reorder fields
        all_fields = self.client.get(f'/api/events/{self.event_id}/fields/').json()
        reversed_ids = [f['id'] for f in reversed(all_fields)]
        reorder_res = self.client.post(
            f'/api/events/{self.event_id}/fields/reorder/',
            {'ordered_ids': reversed_ids},
            format='json',
        )
        self.assertEqual(reorder_res.status_code, 200)
        self.assertEqual(reorder_res.json()[0]['id'], reversed_ids[0])

        # Delete custom field
        del_res = self.client.delete(f'/api/events/{self.event_id}/fields/{new_id}/')
        self.assertEqual(del_res.status_code, 204)

        # Cross-organization isolation
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_b}')
        self.assertEqual(self.client.get(f'/api/events/{self.event_id}/fields/').status_code, 403)

    def test_dynamic_answer_validation_rules_and_unexpected_fields(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')
        self.client.post(
            f'/api/events/{self.event_id}/fields/',
            {
                'field_key': 'age',
                'label': 'Age',
                'field_type': 'number',
                'is_required': True,
                'validation_rules': {'min_value': 16, 'max_value': 99},
            },
            format='json',
        )
        self.client.post(
            f'/api/events/{self.event_id}/fields/',
            {
                'field_key': 'track',
                'label': 'Track',
                'field_type': 'radio',
                'is_required': True,
                'options': ['AI', 'Web', 'Cloud'],
            },
            format='json',
        )
        self.client.post(
            f'/api/events/{self.event_id}/fields/',
            {
                'field_key': 'resume',
                'label': 'Resume',
                'field_type': 'file',
                'is_required': False,
            },
            format='json',
        )

        event = Event.objects.get(pk=self.event_id)
        fields = list(event.registration_fields.all())

        # Reject unconfigured fields
        _, err_unknown = validate_dynamic_answers(
            fields,
            {'full_name': 'Sam', 'email': 'sam@x.com', 'phone': '9876543210', 'hack': '1'},
        )
        self.assertIn('_unexpected', err_unknown)

        # Reject invalid email, age out of range, bad radio choice
        _, err_bad = validate_dynamic_answers(
            fields,
            {
                'full_name': 'Sam',
                'email': 'not-an-email',
                'phone': '123',
                'age': 12,
                'track': 'Blockchain',
            },
        )
        self.assertIn('email', err_bad)
        self.assertIn('phone', err_bad)
        self.assertIn('age', err_bad)
        self.assertIn('track', err_bad)

        # Valid submission with PDF file
        pdf = SimpleUploadedFile('resume.pdf', b'%PDF-1.4 sample', content_type='application/pdf')
        cleaned, err_ok = validate_dynamic_answers(
            fields,
            {
                'full_name': 'Sam Patel',
                'email': 'SAM@Example.com',
                'phone': '+91 9876543210',
                'age': 22,
                'track': 'AI',
            },
            uploaded_files={'resume': pdf},
        )
        self.assertEqual(err_ok, {})
        self.assertEqual(cleaned['email'], 'sam@example.com')
        self.assertEqual(cleaned['age'], 22)
        self.assertEqual(cleaned['resume'], 'resume.pdf')


class TicketAndPublicEventTests(APITestCase):
    def setUp(self):
        res = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Ticket Org',
                'email': 'tickets@events.org',
                'phone': '+91 9000077777',
                'password': 'TicketPassword#2027',
            },
            format='json',
        )
        self.token = res.json()['tokens']['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token}')
        ev = self.client.post(
            '/api/events/',
            {
                'title': 'Cloud Summit 2027',
                'description': 'Cloud architecture conference.',
                'category': 'conference',
                'event_date': (timezone.localdate() + timedelta(days=30)).isoformat(),
                'start_time': '09:00:00',
                'end_time': '17:00:00',
                'mode': 'offline',
                'venue_name': 'Cloud Arena',
                'organizer_name': 'Asha',
                'organizer_email': 'asha@events.org',
                'organizer_phone': '+91 9000077777',
                'max_capacity': 150,
            },
            format='json',
        ).json()
        self.event_id = ev['id']
        self.slug = ev['slug']

    def test_ticket_crud_and_public_access_rules(self):
        # Draft event must NOT be accessible publicly
        anon_client = self.client.__class__()
        self.assertEqual(anon_client.get(f'/api/public/events/{self.slug}/').status_code, 404)

        # Starter General Pass exists + create VIP Pass
        tickets = self.client.get(f'/api/events/{self.event_id}/tickets/').json()
        self.assertEqual(len(tickets), 1)

        vip = self.client.post(
            f'/api/events/{self.event_id}/tickets/',
            {'name': 'VIP Pass', 'description': 'Front row seating', 'total_quantity': 25},
            format='json',
        )
        self.assertEqual(vip.status_code, 201)

        # Duplicate ticket name rejected
        dup = self.client.post(
            f'/api/events/{self.event_id}/tickets/',
            {'name': 'vip pass', 'total_quantity': 10},
            format='json',
        )
        self.assertEqual(dup.status_code, 400)

        # Publish event -> now public endpoint returns event, page, sections, fields, tickets & availability
        self.client.post(f'/api/events/{self.event_id}/publish/')
        pub_res = anon_client.get(f'/api/public/events/{self.slug}/')
        self.assertEqual(pub_res.status_code, 200)
        data = pub_res.json()
        self.assertEqual(data['event']['slug'], self.slug)
        self.assertTrue(data['availability']['can_register'])
        self.assertEqual(len(data['ticket_categories']), 2)

        # Registration window in future blocks registration
        self.client.patch(
            f'/api/events/{self.event_id}/',
            {'registration_start': (timezone.now() + timedelta(days=2)).isoformat()},
            format='json',
        )
        pub_future = anon_client.get(f'/api/public/events/{self.slug}/').json()
        self.assertFalse(pub_future['availability']['can_register'])

        # Report event publicly
        rep = anon_client.post(
            f'/api/public/events/{self.slug}/report/',
            {'reporter_email': 'visitor@example.com', 'reason': 'Spam test', 'details': 'Check'},
            format='json',
        )
        self.assertEqual(rep.status_code, 201)

