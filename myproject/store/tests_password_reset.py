"""Tests for the forgot-password / reset-password flow."""
import re
from datetime import timedelta

from django.core import mail
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from .models import PasswordResetOTP, User

FORGOT = '/api/auth/forgot-password'
RESET = '/api/auth/reset-password'


class PasswordResetTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='9111111111', phone='9111111111', name='Asha',
            email='asha@example.com', password='old-password-1', is_email_verified=True,
        )

    def request_code(self, phone='9111111111'):
        res = self.client.post(FORGOT, {'phone': phone}, format='json')
        self.assertEqual(res.status_code, 200)
        return res

    def last_code(self):
        return re.search(r'\b(\d{6})\b', mail.outbox[-1].body).group(1)

    def reset(self, code, password='new-password-1', phone='9111111111'):
        return self.client.post(RESET, {'phone': phone, 'otp': code, 'new_password': password}, format='json')

    def test_full_flow_changes_password(self):
        self.request_code()
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ['asha@example.com'])
        res = self.reset(self.last_code())
        self.assertEqual(res.status_code, 200, res.data)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('new-password-1'))
        login = self.client.post('/api/auth/login', {'phone': '9111111111', 'password': 'new-password-1'}, format='json')
        self.assertEqual(login.status_code, 200)

    def test_code_works_only_once(self):
        self.request_code()
        code = self.last_code()
        self.assertEqual(self.reset(code).status_code, 200)
        self.assertEqual(self.reset(code, password='another-pass-2').status_code, 400)

    def test_unknown_phone_gets_same_answer_and_no_email(self):
        known = self.request_code().data['detail']
        unknown = self.request_code('9000000999').data['detail']
        self.assertEqual(known, unknown)
        self.assertEqual(len(mail.outbox), 1)

    def test_wrong_code_counts_attempts_then_locks(self):
        self.request_code()
        code = self.last_code()
        wrong = '000000' if code != '000000' else '111111'
        for _ in range(PasswordResetOTP.MAX_ATTEMPTS):
            self.assertEqual(self.reset(wrong).status_code, 400)
        # Even the right code no longer works after too many wrong guesses.
        self.assertEqual(self.reset(code).status_code, 400)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('old-password-1'))

    def test_expired_code_rejected(self):
        self.request_code()
        code = self.last_code()
        PasswordResetOTP.objects.update(created_at=timezone.now() - timedelta(minutes=11))
        self.assertEqual(self.reset(code).status_code, 400)

    def test_short_password_rejected(self):
        self.request_code()
        res = self.reset(self.last_code(), password='short')
        self.assertEqual(res.status_code, 400)
        self.assertIn('8 characters', res.data['detail'])

    def test_resend_is_throttled_and_replaces_old_code(self):
        self.request_code()
        self.request_code()
        self.assertEqual(len(mail.outbox), 1)  # second request within a minute sends nothing
        first = self.last_code()
        PasswordResetOTP.objects.update(created_at=timezone.now() - timedelta(seconds=61))
        self.request_code()
        self.assertEqual(len(mail.outbox), 2)
        second = self.last_code()
        if first != second:
            self.assertEqual(self.reset(first).status_code, 400)
        self.assertEqual(self.reset(second).status_code, 200)
