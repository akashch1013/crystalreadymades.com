import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE, STORE, apiErrorMessage } from '../config';
import { useToast } from '../contexts/ToastContext';
import { usePrivatePageMeta } from '../hooks/usePageMeta';

const RESEND_SECONDS = 60;
const NETWORK_ERROR = "Couldn't reach the server. It may be waking up; please try again in a minute.";

type Step = 'phone' | 'code' | 'unavailable';

/** Message for a failed request: the server's detail, or the "waking up" hint when there was no response. */
const requestErrorMessage = (error: unknown, fallback: string): string => {
  const hasResponse = Boolean((error as { response?: unknown } | null)?.response);
  return hasResponse ? apiErrorMessage(error, fallback) : NETWORK_ERROR;
};

const ForgotPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [unavailableMessage, setUnavailableMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  usePrivatePageMeta('Reset Password');

  // Count down to when "Resend code" is allowed again.
  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const clearFieldError = (name: string) => {
    if (errors[name]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (formError) setFormError('');
  };

  const validatePhone = () => {
    const newErrors: Record<string, string> = {};
    if (!phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!/^\d{10}$/.test(phone.replace(/\D/g, ''))) {
      newErrors.phone = 'Phone number must be 10 digits';
    }
    return newErrors;
  };

  const sendCode = async () => {
    setIsSending(true);
    setFormError('');
    try {
      const response = await axios.post(`${API_BASE}/api/auth/forgot-password`, { phone: phone.trim() });
      setSentMessage(
        response.data?.detail ||
          "If an account with that phone number has an email address, we've sent a 6-digit code to it."
      );
      setStep('code');
      setResendIn(RESEND_SECONDS);
    } catch (error) {
      const status = (error as { response?: { status?: number; data?: { detail?: unknown } } })?.response?.status;
      if (status === 503) {
        const detail = (error as { response?: { data?: { detail?: unknown } } }).response?.data?.detail;
        setUnavailableMessage(
          typeof detail === 'string' && detail
            ? detail
            : "Password reset by email isn't available yet. Please contact the store to reset your password."
        );
        setStep('unavailable');
      } else {
        setFormError(requestErrorMessage(error, 'Could not send the code. Please try again.'));
      }
    } finally {
      setIsSending(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formErrors = validatePhone();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }
    await sendCode();
  };

  const handleResend = async () => {
    if (resendIn > 0 || isSending) return;
    setOtp('');
    await sendCode();
  };

  const validateReset = () => {
    const newErrors: Record<string, string> = {};
    if (!otp.trim()) {
      newErrors.otp = 'Enter the 6-digit code';
    } else if (!/^\d{6}$/.test(otp.trim())) {
      newErrors.otp = 'The code must be 6 digits';
    }
    if (!newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    }
    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (confirmPassword !== newPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    return newErrors;
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formErrors = validateReset();
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setIsResetting(true);
    setFormError('');
    try {
      const response = await axios.post(`${API_BASE}/api/auth/reset-password`, {
        phone: phone.trim(),
        otp: otp.trim(),
        new_password: newPassword,
      });
      toast.success(response.data?.detail || 'Your password has been reset. You can now log in.');
      navigate('/login');
    } catch (error) {
      setFormError(requestErrorMessage(error, 'Could not reset your password. Please try again.'));
    } finally {
      setIsResetting(false);
    }
  };

  const backToPhoneStep = () => {
    setStep('phone');
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
    setErrors({});
    setFormError('');
    setSentMessage('');
    setUnavailableMessage('');
    setResendIn(0);
  };

  return (
    <div className="page">
      <div className="section">
        <div className="container mx-auto">
          <div className="max-w-md w-full mx-auto card p-8">
            <div className="text-center">
              <h1 className="h2 mb-2">Reset Password</h1>
              <p className="text-muted mb-4">
                {step === 'code'
                  ? 'Enter the code we emailed you and choose a new password'
                  : "We'll email a 6-digit code to the address on your account"}
              </p>
            </div>

            {formError && (
              <div className="alert alert-error" role="alert">
                {formError}
              </div>
            )}

            {step === 'phone' && (
              <form noValidate className="mt-8 space-y-6" onSubmit={handlePhoneSubmit}>
                <div>
                  <label htmlFor="phone" className="label mb-1">
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    value={phone}
                    onChange={e => {
                      setPhone(e.target.value);
                      clearFieldError('phone');
                    }}
                    className={`input ${errors.phone ? 'border-red-500' : ''}`}
                    placeholder="10-digit phone number"
                  />
                  {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone}</p>}
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={isSending}
                    className="btn btn-primary w-full disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSending ? 'Sending code...' : 'Send code'}
                  </button>
                </div>
              </form>
            )}

            {step === 'code' && (
              <form noValidate className="mt-6 space-y-6" onSubmit={handleResetSubmit}>
                <p className="text-sm text-muted" role="status">
                  {sentMessage}
                </p>

                <div>
                  <label htmlFor="otp" className="label mb-1">
                    6-digit code
                  </label>
                  <input
                    id="otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    onChange={e => {
                      setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                      clearFieldError('otp');
                    }}
                    className={`input tracking-widest ${errors.otp ? 'border-red-500' : ''}`}
                    placeholder="123456"
                  />
                  {errors.otp && <p className="mt-1 text-sm text-red-600">{errors.otp}</p>}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={resendIn > 0 || isSending}
                      className="text-brand hover:text-brand-strong font-medium disabled:text-muted disabled:cursor-not-allowed"
                    >
                      {isSending ? 'Sending...' : resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                    </button>
                    <button
                      type="button"
                      onClick={backToPhoneStep}
                      className="text-brand hover:text-brand-strong"
                    >
                      Use a different number
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="newPassword" className="label mb-1">
                    New Password
                  </label>
                  <input
                    id="newPassword"
                    name="newPassword"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={e => {
                      setNewPassword(e.target.value);
                      clearFieldError('newPassword');
                    }}
                    className={`input ${errors.newPassword ? 'border-red-500' : ''}`}
                    placeholder="At least 8 characters"
                  />
                  {errors.newPassword && <p className="mt-1 text-sm text-red-600">{errors.newPassword}</p>}
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="label mb-1">
                    Confirm New Password
                  </label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={e => {
                      setConfirmPassword(e.target.value);
                      clearFieldError('confirmPassword');
                    }}
                    className={`input ${errors.confirmPassword ? 'border-red-500' : ''}`}
                    placeholder="Re-enter new password"
                  />
                  {errors.confirmPassword && <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>}
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={isResetting}
                    className="btn btn-primary w-full disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isResetting ? 'Resetting...' : 'Reset password'}
                  </button>
                </div>
              </form>
            )}

            {step === 'unavailable' && (
              <div className="mt-6 space-y-4">
                <div className="alert alert-error" role="alert">
                  {unavailableMessage}
                </div>
                <ul className="space-y-2 text-sm">
                  <li>
                    Call:{' '}
                    <a href={STORE.phoneHref} className="text-brand hover:text-brand-strong font-medium">
                      {STORE.phoneDisplay}
                    </a>
                  </li>
                  <li>
                    <a
                      href={STORE.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-brand hover:text-brand-strong font-medium"
                    >
                      Message us on WhatsApp
                    </a>
                  </li>
                  <li>
                    Email:{' '}
                    <a
                      href={`mailto:${STORE.email}`}
                      className="text-brand hover:text-brand-strong font-medium break-all"
                    >
                      {STORE.email}
                    </a>
                  </li>
                </ul>
                <button type="button" onClick={backToPhoneStep} className="text-sm text-brand hover:text-brand-strong">
                  Try again
                </button>
              </div>
            )}

            <div className="mt-6 text-center">
              <p className="text-sm text-muted">
                Remembered it?{' '}
                <Link to="/login" className="text-brand hover:text-brand-strong font-medium">
                  Back to sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
