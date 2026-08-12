import { useEffect, useState } from 'react';
import { createLogger, createOperationId } from '../../../services/logger';
import { resendVerificationEmail } from '../services/authEmailVerificationService';
import { clearPendingVerificationContext, getPendingVerificationContext } from '../utils/authStorage';
import { maskEmail } from '../services/authMappers';
import type { PendingVerificationContext } from '../types/models/verification.models';
import { normalizeEmail } from '../utils/authValidation';

const logger = createLogger('auth.email-verification');

export function secondsUntil(value: string | undefined, now: number) {
  if (!value) return undefined;
  return Math.max(0, Math.ceil((Date.parse(value) - now) / 1000));
}

export function useCheckEmail() {
  const [context, setContext] = useState<PendingVerificationContext | null>(() => getPendingVerificationContext());
  const [now, setNow] = useState(() => Date.now());
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);

  const send = async (emailValue: string, isResend: boolean) => {
    if (isSending) return;
    const operationId = createOperationId('verify-email');
    const email = normalizeEmail(emailValue);
    setError(undefined); setNotice(undefined); setIsSending(true);
    logger.info(isResend ? 'resend.submit' : 'request.submit', { email }, operationId);
    try {
      const result = await resendVerificationEmail({ email });
      setContext({ email: result.email, resendAvailableAt: result.resendAvailableAt, emailVerificationExpiresAt: result.tokenExpiresAt });
      setNow(Date.now());
      setNotice(isResend ? 'Email xác minh mới đã được gửi. Link cũ không còn hiệu lực.' : 'Nếu email đang chờ xác minh, một thư mới đã được gửi.');
      logger.info(isResend ? 'resend.success' : 'request.success', { email: result.email }, operationId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi email xác minh.');
      logger.error(isResend ? 'resend.failed' : 'request.failed', { email, error: reason }, operationId);
    } finally { setIsSending(false); }
  };

  return {
    context,
    maskedEmail: context ? maskEmail(context.email) : undefined,
    remainingSeconds: secondsUntil(context?.resendAvailableAt, now) ?? 0,
    verificationRemainingSeconds: secondsUntil(context?.emailVerificationExpiresAt, now),
    isSending, error, notice,
    requestForEmail: (email: string) => send(email, false),
    resend: () => {
      const remaining = secondsUntil(context?.resendAvailableAt, now) ?? 0;
      return !context || remaining > 0 ? Promise.resolve() : send(context.email, true);
    },
    clearContext: clearPendingVerificationContext,
    logValidationFailure: (fields: string[]) => logger.warn('validation.failed', { fields }),
  };
}
