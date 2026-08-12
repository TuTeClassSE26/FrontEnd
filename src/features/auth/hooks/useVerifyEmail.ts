import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createLogger, createOperationId } from '../../../services/logger';
import { verifyEmail } from '../services/authEmailVerificationService';
import type { VerifyEmailStage } from '../types/controllers/verification.controllers';
import { AuthApiError, type AuthErrorCode } from '../types/errors';

const logger = createLogger('auth.email-verification');

export function useVerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();
  const tokenRef = useRef(new URLSearchParams(location.search).get('token') ?? '');
  const completionRef = useRef<Promise<string> | null>(null);
  const timerRef = useRef<number>();
  const [attempt, setAttempt] = useState(0);
  const [stage, setStage] = useState<VerifyEmailStage>('loading');
  const [error, setError] = useState<string>();
  const [errorCode, setErrorCode] = useState<AuthErrorCode>('UNKNOWN');

  useEffect(() => { if (location.search) navigate(location.pathname, { replace: true }); }, [location.pathname, location.search, navigate]);
  useEffect(() => {
    let active = true;
    const operationId = createOperationId('verify-email');
    completionRef.current ??= (async () => {
      logger.info('verify.submit', { hasToken: Boolean(tokenRef.current) }, operationId);
      await verifyEmail({ token: tokenRef.current });
      return '/login';
    })();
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
    return () => { active = false; if (timerRef.current !== undefined) window.clearTimeout(timerRef.current); };
  }, [attempt, navigate]);

  return {
    stage, error, errorCode,
    retry: () => { completionRef.current = null; setError(undefined); setStage('loading'); setAttempt((value) => value + 1); },
    canResend: errorCode === 'EMAIL_VERIFICATION_EXPIRED' || errorCode === 'EMAIL_VERIFICATION_REPLACED',
  };
}
