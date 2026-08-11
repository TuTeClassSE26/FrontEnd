import { useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { createLogger, createOperationId } from '../../../shared/services/logger';
import { register } from '../services/authRegistrationService';
import type { RegisterInput, RegistrationRole } from '../types';
import { normalizeEmail, normalizeFullName } from '../validation';

const logger = createLogger('Auth');

export interface RegisterFormSubmission extends Omit<RegisterInput, 'role' | 'fullName' | 'email'> {
  fullName: string;
  email: string;
}

export function useRegister() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const submissionLockRef = useRef(false);
  const initialRole: RegistrationRole = searchParams.get('role') === 'student' ? 'student' : 'teacher';
  const [selectedRole, setSelectedRole] = useState<RegistrationRole>(initialRole);
  const [externalError, setExternalError] = useState<string>();

  const mutation = useMutation({
    mutationFn: ({ input }: { input: RegisterInput; operationId: string }) => register(input),
    onSuccess: (result, variables) => {
      logger.info('register.succeeded', {
        email: result.email,
        status: result.status,
        target: '/register/check-email',
      }, variables.operationId);
      navigate('/register/check-email', { replace: true });
    },
    onError: (reason, variables) => {
      logger.error('register.failed', { error: reason }, variables.operationId);
    },
  });

  const submit = async (formValues: RegisterFormSubmission) => {
    if (submissionLockRef.current) {
      logger.warn('register.duplicate_submit_blocked');
      return;
    }
    submissionLockRef.current = true;
    setExternalError(undefined);
    const operationId = createOperationId();
    const input: RegisterInput = {
      role: selectedRole,
      fullName: normalizeFullName(formValues.fullName),
      email: normalizeEmail(formValues.email),
      password: formValues.password,
      termsAccepted: formValues.termsAccepted,
    };
    logger.info('register.submitted', { role: input.role, email: input.email }, operationId);
    try {
      await mutation.mutateAsync({ input, operationId });
    } catch {
      // The mutation exposes the sanitized user-facing error.
    } finally {
      submissionLockRef.current = false;
    }
  };

  const error = externalError
    ?? (mutation.error instanceof Error ? mutation.error.message : mutation.error ? 'Không thể tạo tài khoản. Vui lòng thử lại.' : undefined);

  return {
    error,
    isPending: mutation.isPending,
    selectedRole,
    setSelectedRole,
    setExternalError,
    submit,
    logValidationFailure: (fieldNames: string[]) => logger.warn('register.validation_failed', { fieldNames }),
  };
}
