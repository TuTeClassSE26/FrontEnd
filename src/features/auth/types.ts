export const userRoles = ['student', 'teacher', 'admin'] as const;
export type UserRole = (typeof userRoles)[number];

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
  role: Exclude<UserRole, 'admin'>;
  fullName: string;
  email: string;
  password: string;
  termsAccepted: boolean;
}

export interface RegisterResult {
  status: 'pending_verification';
  email: string;
  resendAvailableAt: string;
}

export interface VerifyEmailInput {
  token: string;
}

export interface VerifyEmailResult {
  status: 'verified';
  user: SessionUser;
}

export interface ResendVerificationInput {
  email: string;
}

export interface ResendVerificationResult {
  status: 'sent';
  email: string;
  resendAvailableAt: string;
}

export interface PendingVerificationContext {
  email: string;
  resendAvailableAt: string;
}

export interface MockVerificationEmail {
  id: string;
  email: string;
  fullName: string;
  sentAt: string;
  expiresAt: string;
  verificationUrl: string;
}

export type OAuthIntent = 'login' | 'register';
export type RegistrationRole = Exclude<UserRole, 'admin'>;

export interface GoogleOAuthStartInput {
  intent: OAuthIntent;
  role?: RegistrationRole;
  termsAccepted?: boolean;
  returnTo?: string;
}

export interface GoogleOAuthRequestPayload {
  intent: OAuthIntent;
  role?: RegistrationRole;
  termsAccepted?: boolean;
  returnUrl: string;
  returnTo?: string;
}

export interface MockGoogleAccount {
  id: string;
  fullName: string;
  email: string;
  avatarUrl?: string;
  existingRole?: UserRole;
}

export interface MockGoogleOAuthResult {
  provider: 'google';
  intent: OAuthIntent;
  isNewAccount: boolean;
  account: MockGoogleAccount;
  user: SessionUser;
}

export type AuthErrorCode =
  | 'VALIDATION_FAILED'
  | 'EMAIL_ALREADY_REGISTERED'
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_UNVERIFIED'
  | 'ACCOUNT_SUSPENDED'
  | 'EMAIL_VERIFICATION_INVALID'
  | 'EMAIL_VERIFICATION_EXPIRED'
  | 'EMAIL_VERIFICATION_USED'
  | 'EMAIL_VERIFICATION_REPLACED'
  | 'VERIFICATION_RESEND_COOLDOWN'
  | 'OAUTH_FAILED'
  | 'RATE_LIMITED'
  | 'INVALID_OTP'
  | 'EXPIRED_OTP'
  | 'INVALID_RESET_TOKEN'
  | 'EXPIRED_RESET_TOKEN'
  | 'UNKNOWN';

export interface SendOtpInput {
  email: string;
}

export interface SendOtpResult {
  message: string;
  expiresIn: number;
  resendAvailableAt?: string;
}

export interface VerifyOtpInput {
  email: string;
  otp: string;
}

export interface VerifyOtpResult {
  message: string;
  resetToken: string;
}

export interface ResetPasswordInput {
  resetToken: string;
  newPassword: string;
}

export interface ResetPasswordResult {
  message: string;
}

export interface ResendOtpInput {
  email: string;
}

export interface ResendOtpResult {
  message: string;
  expiresIn: number;
  resendAvailableAt?: string;
}

export class AuthApiError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AuthApiError';
  }
}
