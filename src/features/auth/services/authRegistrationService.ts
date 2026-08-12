import { AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import type { RegisterRequestDto, RegisterResponseDto } from '../types/dto/registration.dto';
import { AuthApiError } from '../types/errors';
import type { RegisterInput, RegisterResult } from '../types/models/registration.models';
import { normalizeEmail, normalizeRegisterInput, validateRegisterInput } from '../utils/authValidation';
import { toAuthError } from './authErrorMapper';
import { requiredDate, requiredString } from './authMappers';
import { setPendingVerificationContext } from '../utils/authStorage';

export async function register(input: RegisterInput): Promise<RegisterResult> {
  const normalized = normalizeRegisterInput(input);
  const validationError = validateRegisterInput(normalized);
  if (validationError) throw new AuthApiError('VALIDATION_FAILED', validationError);
  const requestDto: RegisterRequestDto = {
    fullName: normalized.fullName,
    email: normalized.email,
    password: normalized.password,
    role: normalized.role === 'teacher' ? 'Teacher' : 'Student',
  };
  try {
    const { data: responseDto } = await apiClient.post<RegisterResponseDto>(AUTH_ENDPOINTS.register, requestDto);
    const message = 'Dữ liệu đăng ký do máy chủ trả về không hợp lệ.';
    const result: RegisterResult = {
      status: 'pending_verification',
      email: normalizeEmail(requiredString(responseDto.email, message)),
      resendAvailableAt: requiredDate(responseDto.resendAvailableAt, message),
      emailVerificationExpiresAt: requiredDate(responseDto.emailVerificationExpiresAt, message),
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
