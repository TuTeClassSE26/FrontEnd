import { useEffect, useMemo, useRef, useState } from 'react';
import { createLogger, createOperationId } from '../../../shared/services/logger';
import { requestPasswordReset, resetPasswordWithOtp } from '../services/authPasswordService';
import { getPendingPasswordResetContext } from '../services/authStorage';

const logger = createLogger('auth.password-recovery');
function secondsUntil(value: string | undefined, now: number) {
  if (!value) return undefined;
  return Math.max(0, Math.ceil((Date.parse(value) - now) / 1000));
}

export function useResetPassword() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [success, setSuccess] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(() => Array(6).fill(''));
  const [now, setNow] = useState(() => Date.now());
  const [pendingReset, setPendingReset] = useState(() => getPendingPasswordResetContext());
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!pendingReset?.otpExpiresAt) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [pendingReset?.otpExpiresAt]);

  const otp = otpDigits.join('');
  const otpSecondsRemaining = useMemo(() => secondsUntil(pendingReset?.otpExpiresAt, now), [now, pendingReset?.otpExpiresAt]);
  const resendSecondsRemaining = useMemo(() => secondsUntil(pendingReset?.resendAvailableAt, now) ?? 0, [now, pendingReset?.resendAvailableAt]);
  const updateOtpDigits = (digits: string[]) => { setOtpDigits(digits); if (error?.includes('6')) setError(undefined); };
  const setDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits]; next[index] = digit; updateOtpDigits(next);
    if (digit && index < 5) otpInputRefs.current[index + 1]?.focus();
  };
  const pasteOtp = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 6).split('');
    if (!digits.length) return;
    const next = Array<string>(6).fill(''); digits.forEach((digit, index) => { next[index] = digit; });
    updateOtpDigits(next); otpInputRefs.current[Math.min(digits.length, 6) - 1]?.focus();
  };
  const submit = async (newPassword: string) => {
    const operationId = createOperationId('reset-password');
    if (!/^\d{6}$/.test(otp)) { setError('Mã OTP phải gồm 6 chữ số.'); otpInputRefs.current[0]?.focus(); logger.warn('validation.failed', { fields: ['otp'] }, operationId); return; }
    setError(undefined); setIsSubmitting(true); logger.info('submit', { hasOtp: true }, operationId);
    try { await resetPasswordWithOtp(otp, newPassword); setSuccess(true); logger.info('success', undefined, operationId); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Không thể đặt lại mật khẩu.'); logger.error('failed', { error: reason }, operationId); }
    finally { setIsSubmitting(false); }
  };
  const resend = async () => {
    if (!pendingReset?.email || resendSecondsRemaining > 0 || isResending) return;
    const operationId = createOperationId('resend-otp');
    setError(undefined); setNotice(undefined); setIsResending(true); logger.info('resend.submit', { email: pendingReset.email }, operationId);
    try {
      const result = await requestPasswordReset(pendingReset.email);
      setPendingReset(getPendingPasswordResetContext()); setOtpDigits(Array(6).fill('')); setNow(Date.now()); setNotice(result.message);
      otpInputRefs.current[0]?.focus(); logger.info('resend.success', { email: pendingReset.email }, operationId);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Không thể gửi lại mã OTP.'); logger.error('resend.failed', { email: pendingReset.email, error: reason }, operationId); }
    finally { setIsResending(false); }
  };
  return {
    error, notice, success, isSubmitting, isResending, otpDigits, otpInputRefs, pendingReset,
    otpSecondsRemaining, resendSecondsRemaining, setDigit, pasteOtp, submit, resend,
    logValidationFailure: (fields: string[]) => logger.warn('validation.failed', { fields }),
  };
}
