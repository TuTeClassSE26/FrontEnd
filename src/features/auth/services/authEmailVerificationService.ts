import { AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import type {
  EmailVerificationResponseDto,
  RequestEmailVerificationRequestDto,
  VerifyEmailRequestDto,
} from '../types/dto/email-verification.dto';
import { AuthApiError } from '../types/errors';
import type {
  ResendVerificationInput,
  ResendVerificationResult,
  VerifyEmailInput,
  VerifyEmailResult,
} from '../types/models/verification.models';
import { normalizeEmail, validateEmail } from '../utils/authValidation';
import { toAuthError } from './authErrorMapper';
import { requiredDate, requiredNumber } from './authMappers';
import { clearPendingVerificationContext, setPendingVerificationContext } from '../utils/authStorage';

export async function resendVerificationEmail(input: ResendVerificationInput): Promise<ResendVerificationResult> {
  const email = normalizeEmail(input.email);
  const validationError = validateEmail(email);
  if (validationError) throw new AuthApiError('VALIDATION_FAILED', validationError);
  const requestDto: RequestEmailVerificationRequestDto = { email };
  try {
    const { data: responseDto } = await apiClient.post<EmailVerificationResponseDto>(
      AUTH_ENDPOINTS.requestEmailVerification,
      requestDto,
    );
    const message = 'Dữ liệu xác minh email không hợp lệ.';
    const result: ResendVerificationResult = {
      status: 'sent',
      email,
      resendAvailableAt: requiredDate(responseDto.resendAvailableAt, message),
      tokenExpiresInMinutes: requiredNumber(responseDto.tokenExpiresInMinutes, message),
      tokenExpiresAt: requiredDate(responseDto.tokenExpiresAt, message),
    };
    setPendingVerificationContext({ email, resendAvailableAt: result.resendAvailableAt, emailVerificationExpiresAt: result.tokenExpiresAt });
    return result;
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function verifyEmail(input: VerifyEmailInput): Promise<VerifyEmailResult> {
  const token = input.token.trim();
  if (!token) throw new AuthApiError('EMAIL_VERIFICATION_INVALID', 'Link xác minh không hợp lệ hoặc bị thiếu token.');
  const requestDto: VerifyEmailRequestDto = { token };
  try {
    await apiClient.post(AUTH_ENDPOINTS.verifyEmail, requestDto);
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
