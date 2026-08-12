import { AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import type { RegisterInput, RegisterRequestDto, RegisterResponseDto, RegisterResult } from '../types';
import { AuthApiError } from '../types';
import { normalizeEmail, normalizeRegisterInput, validateRegisterInput } from '../utils/authValidation';
import { toAuthError } from './authErrorMapper';
import { requiredDate, requiredString } from './authMappers';
import { setPendingVerificationContext } from '../utils/authStorage';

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
    const response = await apiClient.post<RegisterResponseDto>(AUTH_ENDPOINTS.register, payload);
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
