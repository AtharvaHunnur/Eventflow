"""Automated tests for organization profile access and isolation."""
import shutil
import tempfile
from django.test import override_settings
from rest_framework.test import APITestCase

from accounts.models import User
from accounts.tests import make_test_image


class OrganizationProfileTests(APITestCase):
    def setUp(self):
        self.temp_media = tempfile.mkdtemp()
        self.addCleanup(lambda: shutil.rmtree(self.temp_media, ignore_errors=True))
        res = self.client.post(
            '/api/auth/signup/',
            {
                'organization_name': 'Alpha Org',
                'email': 'alpha@example.com',
                'phone': '+1 5550101234',
                'password': 'AlphaPassword#2027',
                'description': 'Initial description',
            },
            format='json',
        )
        self.token = res.json()['tokens']['access']

    def test_profile_requires_authentication(self):
        res = self.client.get('/api/organization/profile/')
        self.assertEqual(res.status_code, 401)

    def test_admin_cannot_access_organization_profile_endpoint(self):
        User.objects.create_superuser(
            email='admin2@example.com',
            password='AdminPassword#2027',
        )
        admin_res = self.client.post(
            '/api/auth/admin-login/',
            {'email': 'admin2@example.com', 'password': 'AdminPassword#2027'},
            format='json',
        )
        admin_token = admin_res.json()['tokens']['access']
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {admin_token}')
        res = self.client.get('/api/organization/profile/')
        self.assertEqual(res.status_code, 403)

    def test_organization_can_read_and_update_own_profile(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.token}')
        get_res = self.client.get('/api/organization/profile/')
        self.assertEqual(get_res.status_code, 200)
        self.assertEqual(get_res.json()['name'], 'Alpha Org')

        with override_settings(MEDIA_ROOT=self.temp_media):
            patch_res = self.client.patch(
                '/api/organization/profile/',
                {
                    'name': 'Alpha Tech Collective',
                    'phone': '+1 5550199999',
                    'description': 'Updated mission statement.',
                    'logo': make_test_image('new_logo.png'),
                },
                format='multipart',
            )
            self.assertEqual(patch_res.status_code, 200)
            data = patch_res.json()
            self.assertEqual(data['name'], 'Alpha Tech Collective')
            self.assertEqual(data['phone'], '+1 5550199999')
            self.assertTrue(bool(data['logo']))

