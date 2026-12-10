"""Automated tests for authentication, JWT lifecycle, and role isolation."""
import io
import shutil
import tempfile
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from accounts.models import User
from organizations.models import Organization


def make_test_image(name='logo.png', size=(64, 64), fmt='PNG'):
    buffer = io.BytesIO()
    img = Image.new('RGB', size, color=(79, 70, 229))
    img.save(buffer, format=fmt)
    buffer.seek(0)
    return SimpleUploadedFile(name, buffer.read(), content_type=f'image/{fmt.lower()}')


class AuthenticationTests(APITestCase):
    def setUp(self):
        self.temp_media = tempfile.mkdtemp()
        self.addCleanup(lambda: shutil.rmtree(self.temp_media, ignore_errors=True))
        self.signup_payload = {
            'organization_name': 'TechNova Foundation',
            'email': 'contact@technova.org',
            'phone': '+91 9876543210',
            'password': 'StrongPassword#2027',
            'description': 'Annual university engineering events.',
        }

    def test_organization_signup_success_with_logo(self):
        with override_settings(MEDIA_ROOT=self.temp_media):
            payload = {**self.signup_payload, 'logo': make_test_image()}
            res = self.client.post('/api/auth/signup/', payload, format='multipart')
            self.assertEqual(res.status_code, 201)
            data = res.json()
            self.assertEqual(data['user']['email'], 'contact@technova.org')
            self.assertEqual(data['user']['role'], 'organization')
            self.assertEqual(data['organization']['name'], 'TechNova Foundation')
            self.assertIn('access', data['tokens'])
            self.assertIn('refresh', data['tokens'])
            self.assertTrue(bool(data['organization']['logo']))

    def test_duplicate_email_signup_rejected(self):
        res1 = self.client.post('/api/auth/signup/', self.signup_payload, format='json')
        self.assertEqual(res1.status_code, 201)

        dup_payload = {**self.signup_payload, 'email': 'CONTACT@TECHNOVA.ORG'}
        res2 = self.client.post('/api/auth/signup/', dup_payload, format='json')
        self.assertEqual(res2.status_code, 400)
        self.assertIn('email', res2.json())

    def test_invalid_logo_file_rejected(self):
        bad_file = SimpleUploadedFile('evil.txt', b'not an image', content_type='text/plain')
        payload = {**self.signup_payload, 'logo': bad_file}
        res = self.client.post('/api/auth/signup/', payload, format='multipart')
        self.assertEqual(res.status_code, 400)
        self.assertIn('logo', res.json())

    def test_login_invalid_credentials_and_valid_login(self):
        self.client.post('/api/auth/signup/', self.signup_payload, format='json')

        bad_res = self.client.post(
            '/api/auth/login/',
            {'email': 'contact@technova.org', 'password': 'WrongPassword'},
            format='json',
        )
        self.assertEqual(bad_res.status_code, 400)

        good_res = self.client.post(
            '/api/auth/login/',
            {'email': 'contact@technova.org', 'password': 'StrongPassword#2027'},
            format='json',
        )
        self.assertEqual(good_res.status_code, 200)
        self.assertIn('access', good_res.json()['tokens'])

    def test_deactivated_organization_cannot_login_or_access_me(self):
        res = self.client.post('/api/auth/signup/', self.signup_payload, format='json')
        access = res.json()['tokens']['access']
        org = Organization.objects.get(email='contact@technova.org')
        org.is_active = False
        org.save()

        login_res = self.client.post(
            '/api/auth/login/',
            {'email': 'contact@technova.org', 'password': 'StrongPassword#2027'},
            format='json',
        )
        self.assertEqual(login_res.status_code, 400)

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        me_res = self.client.get('/api/auth/me/')
        self.assertEqual(me_res.status_code, 403)

    def test_refresh_and_logout_blacklists_token(self):
        res = self.client.post('/api/auth/signup/', self.signup_payload, format='json')
        tokens = res.json()['tokens']

        refresh_res = self.client.post(
            '/api/auth/refresh/',
            {'refresh': tokens['refresh']},
            format='json',
        )
        self.assertEqual(refresh_res.status_code, 200)
        new_refresh = refresh_res.json()['refresh']
        new_access = refresh_res.json()['access']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {new_access}')
        logout_res = self.client.post(
            '/api/auth/logout/',
            {'refresh': new_refresh},
            format='json',
        )
        self.assertEqual(logout_res.status_code, 200)

        # Reusing blacklisted refresh token must fail
        reuse_res = self.client.post(
            '/api/auth/refresh/',
            {'refresh': new_refresh},
            format='json',
        )
        self.assertEqual(reuse_res.status_code, 401)

    def test_unauthenticated_me_blocked(self):
        res = self.client.get('/api/auth/me/')
        self.assertEqual(res.status_code, 401)

    def test_admin_login_separation(self):
        self.client.post('/api/auth/signup/', self.signup_payload, format='json')
        # Organization user cannot log in through admin-login
        org_as_admin = self.client.post(
            '/api/auth/admin-login/',
            {'email': 'contact@technova.org', 'password': 'StrongPassword#2027'},
            format='json',
        )
        self.assertEqual(org_as_admin.status_code, 400)

        # Superuser/Admin can log in through both unified /login/ and /admin-login/
        User.objects.create_superuser(
            email='admin@eventflow.org',
            password='AdminPassword#2027',
            full_name='Platform Admin',
        )
        unified_res = self.client.post(
            '/api/auth/login/',
            {'email': 'admin@eventflow.org', 'password': 'AdminPassword#2027'},
            format='json',
        )
        self.assertEqual(unified_res.status_code, 200)
        self.assertEqual(unified_res.json()['user']['role'], 'admin')
        self.assertIsNone(unified_res.json()['organization'])

        admin_res = self.client.post(
            '/api/auth/admin-login/',
            {'email': 'admin@eventflow.org', 'password': 'AdminPassword#2027'},
            format='json',
        )
        self.assertEqual(admin_res.status_code, 200)
        self.assertEqual(admin_res.json()['user']['role'], 'admin')

