"""Tests for dynamic registration form builder and server-side validation."""
import json
import shutil
import tempfile
from datetime import timedelta
from unittest.mock import patch
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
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


class PublicRegistrationEmailAndQrTests(APITestCase):
    def setUp(self):
        self.temp_media = tempfile.mkdtemp()
        self.addCleanup(lambda: shutil.rmtree(self.temp_media, ignore_errors=True))

        res = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Summit Org',
                'email': 'summit@events.org',
                'phone': '+91 9000088888',
                'password': 'SummitPassword#2027',
            },
            format='json',
        )
        self.token = res.json()['tokens']['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token}')

        ev = self.client.post(
            '/api/events/',
            {
                'title': 'AI Builders Conf',
                'description': 'Hands-on AI summit.',
                'category': 'conference',
                'event_date': (timezone.localdate() + timedelta(days=14)).isoformat(),
                'start_time': '09:30:00',
                'end_time': '17:30:00',
                'mode': 'offline',
                'venue_name': 'AI Hall',
                'organizer_name': 'Rohan',
                'organizer_email': 'rohan@events.org',
                'organizer_phone': '+91 9000088888',
                'max_capacity': 2,
            },
            format='json',
        ).json()
        self.event_id = ev['id']
        self.slug = ev['slug']

        # Add a custom file field
        self.client.post(
            f'/api/events/{self.event_id}/fields/',
            {'field_key': 'id_proof', 'label': 'ID Card', 'field_type': 'file', 'is_required': False},
            format='json',
        )

        # Default General Pass has capacity 2; add VIP Pass with capacity 1
        tickets = self.client.get(f'/api/events/{self.event_id}/tickets/').json()
        self.general_ticket_id = tickets[0]['id']
        vip = self.client.post(
            f'/api/events/{self.event_id}/tickets/',
            {'name': 'VIP Pass', 'total_quantity': 1},
            format='json',
        ).json()
        self.vip_ticket_id = vip['id']

        self.client.post(f'/api/events/{self.event_id}/publish/')
        self.anon = self.client.__class__()

    @override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
    def test_valid_registration_email_qr_ticket_and_verify(self):
        with override_settings(MEDIA_ROOT=self.temp_media):
            pdf = SimpleUploadedFile('id.pdf', b'%PDF-1.4 id', content_type='application/pdf')
            res = self.anon.post(
                f'/api/public/events/{self.slug}/register/',
                {
                    'ticket_category_id': str(self.vip_ticket_id),
                    'answers': json.dumps({
                        'full_name': 'Neha Verma',
                        'email': 'neha@example.com',
                        'phone': '+91 9876543210',
                    }),
                    'file_id_proof': pdf,
                },
                format='multipart',
            )
            self.assertEqual(res.status_code, 201)
            data = res.json()
            self.assertTrue(data['registration_id'].startswith('EVT-'))
            self.assertEqual(data['ticket_category_name'], 'VIP Pass')
            self.assertTrue(data['confirmation_email_sent'])
            self.assertEqual(len(mail.outbox), 1)
            self.assertIn(data['registration_id'], mail.outbox[0].body)

            # Verify endpoint exposes safe info only (no email/answers)
            ver = self.anon.get(f"/api/public/registrations/{data['verification_token']}/verify/")
            self.assertEqual(ver.status_code, 200)
            self.assertNotIn('participant_email', ver.json())
            self.assertNotIn('answers', ver.json())

            # QR & Ticket Card PNG endpoints return valid image/png
            qr_res = self.anon.get(f"/api/public/registrations/{data['verification_token']}/ticket-qr/")
            self.assertEqual(qr_res.status_code, 200)
            self.assertEqual(qr_res['Content-Type'], 'image/png')

            card_res = self.anon.get(
                f"/api/public/registrations/{data['verification_token']}/ticket-card/"
            )
            self.assertEqual(card_res.status_code, 200)
            self.assertEqual(card_res['Content-Type'], 'image/png')

            # Duplicate email registration blocked (409)
            dup_res = self.anon.post(
                f'/api/public/events/{self.slug}/register/',
                {
                    'ticket_category_id': self.general_ticket_id,
                    'answers': {
                        'full_name': 'Neha Verma',
                        'email': 'NEHA@example.com',
                        'phone': '+91 9876543210',
                    },
                },
                format='json',
            )
            self.assertEqual(dup_res.status_code, 409)

            # VIP Pass (qty 1) is now sold out
            sold_out_vip = self.anon.post(
                f'/api/public/events/{self.slug}/register/',
                {
                    'ticket_category_id': self.vip_ticket_id,
                    'answers': {
                        'full_name': 'Second Person',
                        'email': 'second@example.com',
                        'phone': '+91 9876500001',
                    },
                },
                format='json',
            )
            self.assertEqual(sold_out_vip.status_code, 409)

            # Second overall seat via General Pass succeeds -> fills event max_capacity=2
            second_ok = self.anon.post(
                f'/api/public/events/{self.slug}/register/',
                {
                    'ticket_category_id': self.general_ticket_id,
                    'answers': {
                        'full_name': 'Second Person',
                        'email': 'second@example.com',
                        'phone': '+91 9876500001',
                    },
                },
                format='json',
            )
            self.assertEqual(second_ok.status_code, 201)

            # Third overall registration blocked because event max_capacity=2 is reached
            third_blocked = self.anon.post(
                f'/api/public/events/{self.slug}/register/',
                {
                    'ticket_category_id': self.general_ticket_id,
                    'answers': {
                        'full_name': 'Third Person',
                        'email': 'third@example.com',
                        'phone': '+91 9876500002',
                    },
                },
                format='json',
            )
            self.assertEqual(third_blocked.status_code, 409)

    @patch('registrations.services.send_mail', side_effect=RuntimeError('SMTP down'))
    def test_registration_succeeds_gracefully_if_email_fails(self, _mock_mail):
        res = self.anon.post(
            f'/api/public/events/{self.slug}/register/',
            {
                'ticket_category_id': self.general_ticket_id,
                'answers': {
                    'full_name': 'Resilient User',
                    'email': 'resilient@example.com',
                    'phone': '+91 9876500099',
                },
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201)
        self.assertFalse(res.json()['confirmation_email_sent'])


class ParticipantManagementAndExportTests(APITestCase):
    def setUp(self):
        res_a = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Export Org A',
                'email': 'exporta@events.org',
                'phone': '+91 9333300001',
                'password': 'ExportPassword#2027',
            },
            format='json',
        )
        self.token_a = res_a.json()['tokens']['access']

        res_b = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Export Org B',
                'email': 'exportb@events.org',
                'phone': '+91 9333300002',
                'password': 'ExportPassword#2027',
            },
            format='json',
        )
        self.token_b = res_b.json()['tokens']['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')
        ev = self.client.post(
            '/api/events/',
            {
                'title': 'Developer Expo 2027',
                'description': 'Expo description.',
                'category': 'conference',
                'event_date': (timezone.localdate() + timedelta(days=25)).isoformat(),
                'start_time': '10:00:00',
                'end_time': '18:00:00',
                'mode': 'offline',
                'venue_name': 'Expo Center',
                'organizer_name': 'Karan',
                'organizer_email': 'karan@events.org',
                'organizer_phone': '+91 9333300001',
                'max_capacity': 50,
            },
            format='json',
        ).json()
        self.event_id = ev['id']
        self.slug = ev['slug']

        self.client.post(
            f'/api/events/{self.event_id}/fields/',
            {
                'field_key': 'college_university',
                'label': 'College / University',
                'field_type': 'short_text',
                'is_required': False,
            },
            format='json',
        )

        tickets = self.client.get(f'/api/events/{self.event_id}/tickets/').json()
        self.general_id = tickets[0]['id']
        self.vip_id = self.client.post(
            f'/api/events/{self.event_id}/tickets/',
            {'name': 'VIP Pass', 'total_quantity': 10},
            format='json',
        ).json()['id']

        self.client.post(f'/api/events/{self.event_id}/publish/')

        anon = self.client.__class__()
        anon.post(
            f'/api/public/events/{self.slug}/register/',
            {
                'ticket_category_id': self.general_id,
                'answers': {
                    'full_name': 'Aarav Mehta',
                    'email': 'aarav@example.com',
                    'phone': '+91 9811111111',
                    'college_university': 'IIT Delhi',
                },
            },
            format='json',
        )
        anon.post(
            f'/api/public/events/{self.slug}/register/',
            {
                'ticket_category_id': self.vip_id,
                'answers': {
                    'full_name': 'Diya Kapoor',
                    'email': 'diya@example.com',
                    'phone': '+91 9822222222',
                    'college_university': 'NIT Trichy',
                },
            },
            format='json',
        )

    def test_search_filter_detail_csv_export_and_isolation(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_a}')

        # Paginated list
        list_res = self.client.get(f'/api/events/{self.event_id}/registrations/')
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(list_res.json()['count'], 2)

        # Search by phone
        phone_res = self.client.get(f'/api/events/{self.event_id}/registrations/?search=9822222222')
        self.assertEqual(phone_res.json()['count'], 1)
        self.assertEqual(phone_res.json()['results'][0]['participant_name'], 'Diya Kapoor')

        # Filter by ticket category
        vip_res = self.client.get(
            f'/api/events/{self.event_id}/registrations/?ticket_category={self.vip_id}'
        )
        self.assertEqual(vip_res.json()['count'], 1)
        reg_pk = vip_res.json()['results'][0]['id']

        # Detail endpoint
        detail_res = self.client.get(f'/api/events/{self.event_id}/registrations/{reg_pk}/')
        self.assertEqual(detail_res.status_code, 200)
        self.assertEqual(detail_res.json()['answers']['college_university'], 'NIT Trichy')

        # CSV export includes dynamic column header & values
        csv_res = self.client.get(f'/api/events/{self.event_id}/export/')
        self.assertEqual(csv_res.status_code, 200)
        self.assertIn('text/csv', csv_res['Content-Type'])
        csv_body = csv_res.content.decode('utf-8')
        self.assertIn('College / University', csv_body)
        self.assertIn('IIT Delhi', csv_body)
        self.assertIn('NIT Trichy', csv_body)

        # Analytics stats endpoint
        stats_res = self.client.get(f'/api/events/{self.event_id}/stats/')
        self.assertEqual(stats_res.status_code, 200)
        self.assertEqual(stats_res.json()['total_registrations'], 2)
        self.assertEqual(stats_res.json()['seats_remaining'], 48)
        self.assertEqual(len(stats_res.json()['trends_over_time']), 1)

        # Organization B cannot access participants, export, or stats
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token_b}')
        self.assertEqual(self.client.get(f'/api/events/{self.event_id}/registrations/').status_code, 403)
        self.assertEqual(self.client.get(f'/api/events/{self.event_id}/export/').status_code, 403)
        self.assertEqual(self.client.get(f'/api/events/{self.event_id}/stats/').status_code, 403)

