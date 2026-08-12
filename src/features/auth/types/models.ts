export const userRoles = ['student', 'teacher', 'admin'] as const;
export type UserRole = (typeof userRoles)[number];
export type RegistrationRole = Exclude<UserRole, 'admin'>;

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  role: RegistrationRole;
  fullName: string;
  email: string;
  password: string;
  termsAccepted: boolean;
}

export interface RegisterResult {
  status: 'pending_verification';
  email: string;
  resendAvailableAt: string;
  emailVerificationExpiresAt?: string;
  deliveryWarning?: string;
}

export interface VerifyEmailInput {
  token: string;
}

export interface VerifyEmailResult {
  status: 'verified';
}

export interface ResendVerificationInput {
  email: string;
}

export interface ResendVerificationResult {
  status: 'sent';
  email: string;
  resendAvailableAt: string;
  tokenExpiresInMinutes: number;
  tokenExpiresAt: string;
}

export interface PendingVerificationContext {
  email: string;
  resendAvailableAt: string;
  emailVerificationExpiresAt?: string;
  deliveryWarning?: string;
}

export type OAuthIntent = 'login' | 'register';

export interface GoogleOAuthStartInput {
  intent: OAuthIntent;
  role?: RegistrationRole;
  termsAccepted?: boolean;
  returnTo?: string;
}

export interface GoogleLoginInput {
  idToken: string;
  role?: RegistrationRole;
}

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
