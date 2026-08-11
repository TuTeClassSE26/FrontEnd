import { apiClient } from '../../../shared/services/apiClient';
import type {
  EmailVerificationResponseDto,
  RegisterInput,
  RegisterRequestDto,
  RegisterResponseDto,
  RegisterResult,
  RequestEmailVerificationRequestDto,
  ResendVerificationInput,
  ResendVerificationResult,
  VerifyEmailInput,
  VerifyEmailRequestDto,
  VerifyEmailResult,
} from '../types';
import { AuthApiError } from '../types';
import { normalizeEmail, normalizeRegisterInput, validateEmail, validateRegisterInput } from '../validation';
import { toAuthError } from './authErrorMapper';
import { requiredDate, requiredNumber, requiredString } from './authMappers';
import { clearPendingVerificationContext, setPendingVerificationContext } from './authStorage';

export async function register(input: RegisterInput): Promise<RegisterResult> {
  const normalized = normalizeRegisterInput(input);
  const validationError = validateRegisterInput(normalized);
  if (validationError) throw new AuthApiError('VALIDATION_FAILED', validationError);
  const payload = {
    fullName: normalized.fullName,
    email: normalized.email,
    password: normalized.password,
    role: normalized.role === 'teacher' ? 'Teacher' : 'Student',
  } satisfies RegisterRequestDto;
  try {
    const response = await apiClient.post<RegisterResponseDto>('/api/auth/register', payload);
    const message = 'Dữ liệu đăng ký do máy chủ trả về không hợp lệ.';
    const result: RegisterResult = {
      status: 'pending_verification',
      email: normalizeEmail(requiredString(response.data.email, message)),
      resendAvailableAt: requiredDate(response.data.resendAvailableAt, message),
      emailVerificationExpiresAt: requiredDate(response.data.emailVerificationExpiresAt, message),
    };
    setPendingVerificationContext({
      email: result.email,
      resendAvailableAt: result.resendAvailableAt,
      emailVerificationExpiresAt: result.emailVerificationExpiresAt,
    });
    return result;
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function resendVerificationEmail(input: ResendVerificationInput): Promise<ResendVerificationResult> {
  const email = normalizeEmail(input.email);
  const validationError = validateEmail(email);
  if (validationError) throw new AuthApiError('VALIDATION_FAILED', validationError);
  const payload = { email } satisfies RequestEmailVerificationRequestDto;
  try {
    const response = await apiClient.post<EmailVerificationResponseDto>('/api/auth/email-verification', payload);
    const message = 'Dữ liệu xác minh email không hợp lệ.';
    const result: ResendVerificationResult = {
      status: 'sent',
      email,
      resendAvailableAt: requiredDate(response.data.resendAvailableAt, message),
      tokenExpiresInMinutes: requiredNumber(response.data.tokenExpiresInMinutes, message),
      tokenExpiresAt: requiredDate(response.data.tokenExpiresAt, message),
    };
    setPendingVerificationContext({
      email,
      resendAvailableAt: result.resendAvailableAt,
      emailVerificationExpiresAt: result.tokenExpiresAt,
    });
    return result;
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function verifyEmail(input: VerifyEmailInput): Promise<VerifyEmailResult> {
  const token = input.token.trim();
  if (!token) throw new AuthApiError('EMAIL_VERIFICATION_INVALID', 'Link xác minh không hợp lệ hoặc bị thiếu token.');
  const payload = { token } satisfies VerifyEmailRequestDto;
  try {
    await apiClient.post('/api/auth/verify-email', payload);
    clearPendingVerificationContext();
    return { status: 'verified' };
  } catch (error) {
    const authError = toAuthError(error);
    if (authError.code !== 'UNKNOWN') throw authError;
    if (authError.status === 400) {
      throw new AuthApiError('EMAIL_VERIFICATION_INVALID', 'Link xác minh không hợp lệ hoặc đã hết hạn.', 400);
    }
    throw authError;
  }
}
