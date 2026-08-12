import type { AuthProblemDetailsDto } from '../types/dto/problem-details.dto';
import { AuthApiError, type AuthErrorCode } from '../types/errors';

const knownCodes = new Set<AuthErrorCode>([
  'VALIDATION_FAILED',
  'EMAIL_ALREADY_REGISTERED',
  'INVALID_CREDENTIALS',
  'ACCOUNT_UNVERIFIED',
  'ACCOUNT_SUSPENDED',
  'EMAIL_VERIFICATION_INVALID',
  'EMAIL_VERIFICATION_EXPIRED',
  'EMAIL_VERIFICATION_USED',
  'EMAIL_VERIFICATION_REPLACED',
  'VERIFICATION_RESEND_COOLDOWN',
  'OAUTH_FAILED',
  'RATE_LIMITED',
  'INVALID_RESET_TOKEN',
  'EXPIRED_RESET_TOKEN',
  'UNKNOWN',
]);

type ExtendedProblemDetails = AuthProblemDetailsDto & {
  code?: string;
  message?: string;
};

export function toAuthError(error: unknown): AuthApiError {
  if (error instanceof AuthApiError) return error;

  const response = (error as { response?: { data?: ExtendedProblemDetails; status?: number } })?.response;
  const data = response?.data;
  const status = response?.status;
  const backendCode = data?.code;
  const code: AuthErrorCode = backendCode && knownCodes.has(backendCode as AuthErrorCode)
    ? backendCode as AuthErrorCode
    : status === 409 ? 'EMAIL_ALREADY_REGISTERED'
      : status === 429 ? 'RATE_LIMITED'
        : status === 401 && /verification is required/i.test(data?.title ?? '') ? 'ACCOUNT_UNVERIFIED'
          : status === 401 ? 'INVALID_CREDENTIALS'
            : 'UNKNOWN';
  const validationMessage = data?.errors
    ? Object.values(data.errors).flat().find(Boolean)
    : undefined;

  return new AuthApiError(
    code,
    validationMessage ?? data?.message ?? data?.title ?? 'Không thể hoàn tất yêu cầu xác thực.',
    status,
  );
}
