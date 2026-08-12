export interface ResetPasswordInput {
  otp: string;
  newPassword: string;
}

export interface PasswordResetRequestResult {
  message: string;
  otpExpiresInMinutes: number;
  otpExpiresAt: string;
  resendAvailableAt: string;
}

export interface PendingPasswordResetContext {
  email: string;
  otpExpiresAt: string;
  resendAvailableAt: string;
}

export interface ResetPasswordResult {
  message: string;
}
