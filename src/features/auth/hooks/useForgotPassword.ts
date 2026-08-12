import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createLogger, createOperationId } from '../../../services/logger';
import { requestPasswordReset } from '../services/authPasswordService';
import { normalizeEmail } from '../utils/authValidation';

const logger = createLogger('auth.password-recovery');

export function useForgotPassword() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const submit = async (emailValue: string) => {
    const operationId = createOperationId('forgot-password');
    const email = normalizeEmail(emailValue);
    setError(undefined); setIsSubmitting(true);
    logger.info('submit', { email }, operationId);
    try {
      await requestPasswordReset(email);
      logger.info('success', { email, navigation: '/reset-password' }, operationId);
      navigate('/reset-password', { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi mã OTP đặt lại mật khẩu.');
      logger.error('failed', { email, error: reason }, operationId);
    } finally { setIsSubmitting(false); }
  };
  return { submit, isSubmitting, error, logValidationFailure: (fields: string[]) => logger.warn('validation.failed', { fields }) };
}
