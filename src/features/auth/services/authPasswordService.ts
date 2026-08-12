import { apiClient } from '../../../services/apiClient';
import { AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import type {
  ForgotPasswordRequestDto,
  ForgotPasswordResponseDto,
  PasswordResetRequestResult,
  ResetPasswordRequestDto,
  ResetPasswordResult,
} from '../types';
import { AuthApiError } from '../types';
import { validatePassword } from '../../../utils/passwordValidation';
import { normalizeEmail, validateEmail } from '../utils/authValidation';
import { toAuthError } from './authErrorMapper';
import { requiredDate, requiredNumber } from './authMappers';
import { clearPendingPasswordResetContext, setPendingPasswordResetContext } from '../utils/authStorage';

export async function requestPasswordReset(emailValue: string): Promise<PasswordResetRequestResult> {
  const email = normalizeEmail(emailValue);
  const validationError = validateEmail(email);
  if (validationError) throw new AuthApiError('VALIDATION_FAILED', validationError);
  const payload = { email } satisfies ForgotPasswordRequestDto;
  try {
    const response = await apiClient.post<ForgotPasswordResponseDto>(AUTH_ENDPOINTS.forgotPassword, payload);
    const message = 'Dữ liệu đặt lại mật khẩu không hợp lệ.';
    const result: PasswordResetRequestResult = {
      message: 'Nếu email tồn tại, mã OTP đặt lại mật khẩu đã được gửi.',
      otpExpiresInMinutes: requiredNumber(response.data.otpExpiresInMinutes, message),
      otpExpiresAt: requiredDate(response.data.otpExpiresAt, message),
      resendAvailableAt: requiredDate(response.data.resendAvailableAt, message),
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
  const payload = { otp, newPassword } satisfies ResetPasswordRequestDto;
  try {
    await apiClient.post(AUTH_ENDPOINTS.resetPassword, payload);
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
