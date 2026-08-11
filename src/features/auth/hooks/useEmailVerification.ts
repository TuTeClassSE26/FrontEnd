import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  clearPendingVerificationContext,
  getPendingVerificationContext,
} from '../services/authStorage';
import { resendVerificationEmail, verifyEmail } from '../services/authService';
import { AuthApiError } from '../types';
import type { AuthErrorCode, PendingVerificationContext } from '../types';
import { normalizeEmail } from '../validation';
import { createLogger, createOperationId } from '../../../shared/services/logger';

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

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const send = async (emailValue: string, isResend: boolean) => {
    if (isSending) return;
    const operationId = createOperationId('verify-email');
    const email = normalizeEmail(emailValue);
    setError(undefined);
    setNotice(undefined);
    setIsSending(true);
    logger.info(isResend ? 'resend.submit' : 'request.submit', { email }, operationId);
    try {
      const result = await resendVerificationEmail({ email });
      const nextContext: PendingVerificationContext = {
        email: result.email,
        resendAvailableAt: result.resendAvailableAt,
        emailVerificationExpiresAt: result.tokenExpiresAt,
      };
      setContext(nextContext);
      setNow(Date.now());
      setNotice(isResend
        ? 'Email xác minh mới đã được gửi. Link cũ không còn hiệu lực.'
        : 'Nếu email đang chờ xác minh, một thư mới đã được gửi.');
      logger.info(isResend ? 'resend.success' : 'request.success', { email: result.email }, operationId);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi email xác minh.');
      logger.error(isResend ? 'resend.failed' : 'request.failed', { email, error: reason }, operationId);
    } finally {
      setIsSending(false);
    }
  };

  const requestForEmail = (email: string) => send(email, false);
  const resend = () => {
    const remaining = secondsUntil(context?.resendAvailableAt, now) ?? 0;
    if (!context || remaining > 0) return Promise.resolve();
    return send(context.email, true);
  };

  return {
    context,
    now,
    isSending,
    error,
    notice,
    requestForEmail,
    resend,
    clearContext: clearPendingVerificationContext,
    logValidationFailure: (fields: string[]) => logger.warn('validation.failed', { fields }),
  };
}

type VerificationStage = 'loading' | 'success' | 'error';

export function useVerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();
  const tokenRef = useRef(new URLSearchParams(location.search).get('token') ?? '');
  const completionRef = useRef<Promise<string> | null>(null);
  const timerRef = useRef<number>();
  const [attempt, setAttempt] = useState(0);
  const [stage, setStage] = useState<VerificationStage>('loading');
  const [error, setError] = useState<string>();
  const [errorCode, setErrorCode] = useState<AuthErrorCode>('UNKNOWN');

  useEffect(() => {
    if (location.search) navigate(location.pathname, { replace: true });
  }, [location.pathname, location.search, navigate]);

  useEffect(() => {
    let active = true;
    const operationId = createOperationId('verify-email');
    const complete = async () => {
      logger.info('verify.submit', { hasToken: Boolean(tokenRef.current) }, operationId);
      await verifyEmail({ token: tokenRef.current });
      return '/login';
    };
    completionRef.current ??= complete();
    void completionRef.current.then((target) => {
      if (!active) return;
      setStage('success');
      logger.info('verify.success', undefined, operationId);
      timerRef.current = window.setTimeout(() => navigate(target, { replace: true }), 650);
    }).catch((reason: unknown) => {
      if (!active) return;
      setError(reason instanceof Error ? reason.message : 'Không thể xác minh email.');
      setErrorCode(reason instanceof AuthApiError ? reason.code : 'UNKNOWN');
      setStage('error');
      logger.error('verify.failed', { error: reason }, operationId);
    });
    return () => {
      active = false;
      if (timerRef.current !== undefined) window.clearTimeout(timerRef.current);
    };
  }, [attempt, navigate]);

  const retry = () => {
    completionRef.current = null;
    setError(undefined);
    setStage('loading');
    setAttempt((current) => current + 1);
  };

  return {
    stage,
    error,
    errorCode,
    retry,
    canResend: errorCode === 'EMAIL_VERIFICATION_EXPIRED' || errorCode === 'EMAIL_VERIFICATION_REPLACED',
  };
}
