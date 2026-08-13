import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { postLoginNavigation } from '../../../shared/constants/routes';
import { createLogger, createOperationId } from '../../../services/logger';
import { AuthApiError } from '../types/errors';
import type { RegistrationRole } from '../types/models/identity.models';
import type { LoginInput } from '../types/models/login.models';
import { normalizeEmail } from '../utils/authValidation';

const logger = createLogger('Auth');

export function useLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [googleRole, setGoogleRole] = useState<RegistrationRole>('student');
  const [externalError, setExternalError] = useState<string>();
  const requestedReturnTo = new URLSearchParams(location.search).get('returnTo');
  const returnTo = requestedReturnTo;

  const mutation = useMutation({
    mutationFn: ({ input }: { input: LoginInput; operationId: string }) => login(input),
    onSuccess: (result, variables) => {
      const navigation = postLoginNavigation(result.user.role, returnTo, result.isFirstLogin);
      logger.info('login.succeeded', {
        role: result.user.role,
        isFirstLogin: result.isFirstLogin,
        destination: navigation.kind,
      }, variables.operationId);
      navigate(navigation.path, { replace: true });
    },
    onError: (reason, variables) => {
      const authError = reason instanceof AuthApiError ? reason : undefined;
      logger.error('login.failed', { error: reason, code: authError?.code }, variables.operationId);
      if (authError?.code === 'ACCOUNT_UNVERIFIED') {
        navigate('/register/check-email', { replace: true });
      }
    },
  });

  const submit = async (values: LoginInput) => {
    setExternalError(undefined);
    const operationId = createOperationId();
    const input = { ...values, email: normalizeEmail(values.email) };
    logger.info('login.submitted', { hasEmail: Boolean(input.email) }, operationId);
    try {
      await mutation.mutateAsync({ input, operationId });
    } catch {
      // The mutation exposes the sanitized user-facing error.
    }
  };

  const error = externalError
    ?? (mutation.error instanceof Error ? mutation.error.message : mutation.error ? 'Không thể đăng nhập. Vui lòng thử lại.' : undefined);

  return {
    error,
    googleRole,
    isPending: mutation.isPending,
    returnTo,
    setGoogleRole,
    setExternalError,
    submit,
    logValidationFailure: (fieldNames: string[]) => logger.warn('login.validation_failed', { fieldNames }),
  };
}
