"""Tests for email delivery (Brevo / SMTP / not configured) and the auth
flows that depend on it."""
import json
import re
import urllib.error
from unittest import mock

from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from . import email_service
from .models import PendingRegistration, User

REGISTER = '/api/auth/register'
VERIFY = '/api/auth/verify-email'
RESEND = '/api/auth/resend-otp'
LOGIN = '/api/auth/login'
FORGOT = '/api/auth/forgot-password'

# No Brevo key and no SMTP credentials, with a real (non-test) backend.
NOT_CONFIGURED = dict(
    EMAIL_BACKEND='django.core.mail.backends.smtp.EmailBackend',
    EMAIL_HOST_USER=None,
    EMAIL_HOST_PASSWORD=None,
    BREVO_API_KEY='',
)
BREVO = dict(
    EMAIL_BACKEND='django.core.mail.backends.smtp.EmailBackend',
    EMAIL_HOST_USER=None,
    EMAIL_HOST_PASSWORD=None,
    BREVO_API_KEY='test-brevo-key',
    DEFAULT_FROM_EMAIL='support@crystalreadymades.com',
)

SIGNUP = {
    'name': 'Meera', 'phone': '9222222222',
    'email': 'meera@example.com', 'password': 'secret-pass-1',
}


class ProviderTests(TestCase):
    def test_test_runner_backend_counts_as_configured(self):
        self.assertEqual(email_service.email_provider(), 'smtp')
        self.assertTrue(email_service.email_configured())

    @override_settings(**NOT_CONFIGURED)
    def test_nothing_set_is_not_configured(self):
        self.assertIsNone(email_service.email_provider())
        self.assertFalse(email_service.email_configured())

    @override_settings(**BREVO)
    def test_brevo_key_selects_brevo(self):
        self.assertEqual(email_service.email_provider(), 'brevo')

    @override_settings(EMAIL_BACKEND='django.core.mail.backends.smtp.EmailBackend',
                       EMAIL_HOST_USER='me@example.com', EMAIL_HOST_PASSWORD='pw', BREVO_API_KEY='')
    def test_smtp_credentials_select_smtp(self):
        self.assertEqual(email_service.email_provider(), 'smtp')

    @override_settings(**NOT_CONFIGURED)
    def test_send_returns_false_when_not_configured(self):
        self.assertFalse(email_service.send_welcome_email('Meera', 'meera@example.com'))

    def test_send_returns_false_for_blank_address(self):
        self.assertFalse(email_service.send_welcome_email('Meera', '  '))
        self.assertEqual(len(mail.outbox), 0)

    def test_send_returns_true_via_django_backend(self):
        self.assertTrue(email_service.send_welcome_email('Meera', 'meera@example.com'))
        self.assertEqual(mail.outbox[0].to, ['meera@example.com'])


class _FakeResponse:
    status = 201

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


@override_settings(**BREVO)
class BrevoTests(TestCase):
    def test_builds_brevo_request(self):
        with mock.patch('store.email_service.urllib.request.urlopen', return_value=_FakeResponse()) as urlopen:
            ok = email_service.send_verification_otp('Meera', 'meera@example.com', '123456')
        self.assertTrue(ok)
        self.assertEqual(urlopen.call_count, 1)
        req = urlopen.call_args.args[0]
        self.assertEqual(urlopen.call_args.kwargs.get('timeout'), 10)
        self.assertEqual(req.full_url, 'https://api.brevo.com/v3/smtp/email')
        self.assertEqual(req.get_method(), 'POST')
        headers = {k.lower(): v for k, v in req.header_items()}
        self.assertEqual(headers['api-key'], 'test-brevo-key')
        self.assertEqual(headers['content-type'], 'application/json')
        self.assertEqual(headers['accept'], 'application/json')
        body = json.loads(req.data.decode('utf-8'))
        self.assertEqual(body['sender'], {'name': 'Crystal Readymade', 'email': 'support@crystalreadymades.com'})
        self.assertEqual(body['to'], [{'email': 'meera@example.com'}])
        self.assertEqual(body['subject'], 'Your Crystal Readymade verification code')
        self.assertIn('123456', body['textContent'])
        self.assertIn('123456', body['htmlContent'])
        self.assertEqual(len(mail.outbox), 0)

    def test_network_error_returns_false(self):
        with mock.patch('store.email_service.urllib.request.urlopen',
                        side_effect=urllib.error.URLError('timed out')):
            self.assertFalse(email_service.send_welcome_email('Meera', 'meera@example.com'))

    def test_http_error_returns_false(self):
        err = urllib.error.HTTPError('https://api.brevo.com/v3/smtp/email', 401, 'Unauthorized', {}, None)
        with mock.patch('store.email_service.urllib.request.urlopen', side_effect=err):
            self.assertFalse(email_service.send_welcome_email('Meera', 'meera@example.com'))


class RegisterNotConfiguredTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    @override_settings(**NOT_CONFIGURED)
    def test_creates_account_and_returns_token(self):
        res = self.client.post(REGISTER, SIGNUP, format='json')
        self.assertEqual(res.status_code, 201, res.data)
        self.assertEqual(res.data['detail'], 'Account created.')
        self.assertFalse(res.data['email_verification_required'])
        self.assertTrue(res.data['token'])
        self.assertEqual(res.data['user']['email'], 'meera@example.com')
        user = User.objects.get(phone='9222222222')
        self.assertTrue(user.is_email_verified)
        self.assertEqual(user.role, 'user')
        self.assertTrue(user.check_password('secret-pass-1'))
        self.assertFalse(PendingRegistration.objects.exists())
        self.assertEqual(len(mail.outbox), 0)

        login = self.client.post(LOGIN, {'phone': '9222222222', 'password': 'secret-pass-1'}, format='json')
        self.assertEqual(login.status_code, 200, login.data)

        me = self.client.get('/api/user/me', HTTP_AUTHORIZATION=f"Bearer {res.data['token']}")
        self.assertEqual(me.status_code, 200)

    @override_settings(**NOT_CONFIGURED)
    def test_duplicate_checks_still_apply(self):
        self.assertEqual(self.client.post(REGISTER, SIGNUP, format='json').status_code, 201)
        again = self.client.post(REGISTER, SIGNUP, format='json')
        self.assertEqual(again.status_code, 400)
        self.assertEqual(User.objects.count(), 1)

    @override_settings(**NOT_CONFIGURED)
    def test_short_password_rejected(self):
        res = self.client.post(REGISTER, {**SIGNUP, 'password': 'short'}, format='json')
        self.assertEqual(res.status_code, 400)
        self.assertEqual(res.data['detail'], 'Password must be at least 8 characters.')
        self.assertFalse(User.objects.exists())


class RegisterConfiguredTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_sends_otp_and_requires_verification(self):
        res = self.client.post(REGISTER, SIGNUP, format='json')
        self.assertEqual(res.status_code, 200, res.data)
        self.assertEqual(res.data, {'message': 'OTP sent successfully', 'email_verification_required': True})
        self.assertFalse(User.objects.exists())
        self.assertEqual(PendingRegistration.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ['meera@example.com'])

        code = re.search(r'\b(\d{6})\b', mail.outbox[0].body).group(1)
        verify = self.client.post(VERIFY, {'email': 'meera@example.com', 'otp': code}, format='json')
        self.assertEqual(verify.status_code, 200, verify.data)
        self.assertTrue(User.objects.get(phone='9222222222').is_email_verified)

    def test_send_failure_returns_503_and_keeps_nothing(self):
        with mock.patch('store.email_service._send', return_value=False):
            res = self.client.post(REGISTER, SIGNUP, format='json')
        self.assertEqual(res.status_code, 503)
        self.assertEqual(res.data['detail'],
                         "We couldn't send the verification email right now. Please try again in a few minutes.")
        self.assertFalse(PendingRegistration.objects.exists())
        self.assertFalse(User.objects.exists())

    def test_backend_exception_returns_503(self):
        with mock.patch('store.email_service.EmailMultiAlternatives.send', side_effect=OSError('blocked')):
            res = self.client.post(REGISTER, SIGNUP, format='json')
        self.assertEqual(res.status_code, 503)
        self.assertFalse(PendingRegistration.objects.exists())

    @override_settings(**BREVO)
    def test_brevo_failure_returns_503(self):
        with mock.patch('store.email_service.urllib.request.urlopen',
                        side_effect=urllib.error.URLError('timed out')):
            res = self.client.post(REGISTER, SIGNUP, format='json')
        self.assertEqual(res.status_code, 503)
        self.assertFalse(PendingRegistration.objects.exists())


class ResendOTPTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.client.post(REGISTER, SIGNUP, format='json')

    def test_resend_sends_new_code(self):
        res = self.client.post(RESEND, {'email': 'meera@example.com'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 2)

    def test_resend_send_failure_returns_503(self):
        with mock.patch('store.email_service._send', return_value=False):
            res = self.client.post(RESEND, {'email': 'meera@example.com'}, format='json')
        self.assertEqual(res.status_code, 503)

    @override_settings(**NOT_CONFIGURED)
    def test_resend_not_configured_returns_503(self):
        res = self.client.post(RESEND, {'email': 'meera@example.com'}, format='json')
        self.assertEqual(res.status_code, 503)
        self.assertEqual(res.data['detail'], "Email verification isn't available right now.")


class ForgotPasswordNotConfiguredTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        User.objects.create_user(
            username='9111111111', phone='9111111111', name='Asha',
            email='asha@example.com', password='old-password-1', is_email_verified=True,
        )

    @override_settings(**NOT_CONFIGURED)
    def test_returns_503_for_any_phone(self):
        for phone in ('9111111111', '9000000999'):
            res = self.client.post(FORGOT, {'phone': phone}, format='json')
            self.assertEqual(res.status_code, 503)
            self.assertEqual(res.data['detail'],
                             "Password reset by email isn't available yet. "
                             "Please contact the store to reset your password.")

    @override_settings(**NOT_CONFIGURED)
    def test_empty_phone_still_400(self):
        self.assertEqual(self.client.post(FORGOT, {'phone': ''}, format='json').status_code, 400)


class EmailChangeTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='9111111111', phone='9111111111', name='Asha',
            email='asha@example.com', password='old-password-1', is_email_verified=True,
        )
        self.client.force_authenticate(self.user)

    def test_configured_requires_verification(self):
        res = self.client.put('/api/user/update', {'email': 'new@example.com'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data['email_verification_required'])
        self.user.refresh_from_db()
        self.assertFalse(self.user.is_email_verified)
        self.assertEqual(len(mail.outbox), 1)

    @override_settings(**NOT_CONFIGURED)
    def test_not_configured_keeps_user_verified(self):
        res = self.client.put('/api/user/update', {'email': 'new@example.com'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertNotIn('email_verification_required', res.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, 'new@example.com')
        self.assertTrue(self.user.is_email_verified)
        self.assertEqual(len(mail.outbox), 0)
