import { apiClient } from '../../../services/apiClient';
import { AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import type {
  ForgotPasswordRequestDto,
  ForgotPasswordResponseDto,
  ResetPasswordRequestDto,
} from '../types/dto/password-recovery.dto';
import { AuthApiError } from '../types/errors';
import type { PasswordResetRequestResult, ResetPasswordResult } from '../types/models/password-recovery.models';
import { validatePassword } from '../../../utils/passwordValidation';
import { normalizeEmail, validateEmail } from '../utils/authValidation';
import { toAuthError } from './authErrorMapper';
import { requiredDate, requiredNumber } from './authMappers';
import { clearPendingPasswordResetContext, setPendingPasswordResetContext } from '../utils/authStorage';

export async function requestPasswordReset(emailValue: string): Promise<PasswordResetRequestResult> {
  const email = normalizeEmail(emailValue);
  const validationError = validateEmail(email);
  if (validationError) throw new AuthApiError('VALIDATION_FAILED', validationError);
  const requestDto: ForgotPasswordRequestDto = { email };
  try {
    const { data: responseDto } = await apiClient.post<ForgotPasswordResponseDto>(
      AUTH_ENDPOINTS.forgotPassword,
      requestDto,
    );
    const message = 'Dữ liệu đặt lại mật khẩu không hợp lệ.';
    const result: PasswordResetRequestResult = {
      message: 'Nếu email tồn tại, mã OTP đặt lại mật khẩu đã được gửi.',
      otpExpiresInMinutes: requiredNumber(responseDto.otpExpiresInMinutes, message),
      otpExpiresAt: requiredDate(responseDto.otpExpiresAt, message),
      resendAvailableAt: requiredDate(responseDto.resendAvailableAt, message),
    };
    setPendingPasswordResetContext({ email, otpExpiresAt: result.otpExpiresAt, resendAvailableAt: result.resendAvailableAt });
    return result;
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function resetPasswordWithOtp(otpValue: string, newPassword: string): Promise<ResetPasswordResult> {
  const otp = otpValue.trim();
  if (!otp) throw new AuthApiError('INVALID_RESET_TOKEN', 'Mã OTP đặt lại mật khẩu là bắt buộc.');
  const passwordError = validatePassword(newPassword);
  if (passwordError) throw new AuthApiError('VALIDATION_FAILED', passwordError);
  const requestDto: ResetPasswordRequestDto = { otp, newPassword };
  try {
    await apiClient.post(AUTH_ENDPOINTS.resetPassword, requestDto);
    clearPendingPasswordResetContext();
    return { message: 'Đặt lại mật khẩu thành công.' };
  } catch (error) {
    const authError = toAuthError(error);
    if (authError.code !== 'UNKNOWN') throw authError;
    if (authError.status === 400) {
      throw new AuthApiError('INVALID_RESET_TOKEN', 'Mã OTP đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.', 400);
    }
    throw authError;
  }
}

export const resetPasswordWithToken = resetPasswordWithOtp;
