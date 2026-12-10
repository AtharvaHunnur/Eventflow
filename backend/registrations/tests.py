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
