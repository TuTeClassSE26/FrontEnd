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
  emailVerificationExpiresAt?: string;
  deliveryWarning?: string;
}

export interface VerifyEmailInput {
  token: string;
}

export interface VerifyEmailResult {
  status: 'verified';
  user?: SessionUser;
}

export interface ResendVerificationInput {
  email: string;
}

export interface ResendVerificationResult {
  status: 'sent';
  email: string;
  resendAvailableAt: string;
  tokenExpiresInMinutes?: number;
  tokenExpiresAt?: string;
}

export interface PendingVerificationContext {
  email: string;
  resendAvailableAt: string;
  emailVerificationExpiresAt?: string;
  deliveryWarning?: string;
}

export interface MockVerificationEmail {
  id: string;
  email: string;
  fullName: string;
  sentAt: string;
  expiresAt: string;
  verificationUrl: string;
}

export interface MockPasswordResetEmail {
  id: string;
  email: string;
  sentAt: string;
  expiresAt: string;
  otp: string;
}

export type OAuthIntent = 'login' | 'register';
export type RegistrationRole = Exclude<UserRole, 'admin'>;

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
  | 'INVALID_RESET_TOKEN'
  | 'EXPIRED_RESET_TOKEN'
  | 'UNKNOWN';

export interface ResetPasswordInput {
  otp: string;
  newPassword: string;
}
export interface BackendForgotPasswordResponse {
  otpExpiresInMinutes: number;
  otpExpiresAt: string;
  resendAvailableAt: string;
}

export interface PasswordResetRequestResult {
  message: string;
  otpExpiresInMinutes?: number;
  otpExpiresAt?: string;
  resendAvailableAt?: string;
}

export interface PendingPasswordResetContext {
  email: string;
  otpExpiresAt: string;
  resendAvailableAt?: string;
}

export interface BackendEmailVerificationResponse {
  tokenExpiresInMinutes: number;
  tokenExpiresAt: string;
  resendAvailableAt: string;
}

export interface ResetPasswordResult {
  message: string;
}

export interface BackendAuthUser {
  userId: string;
  fullName: string;
  email: string;
  roleName: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
  user: BackendAuthUser;
}

export interface BackendRegisterResponse {
  userId: string;
  fullName: string;
  email: string;
  roleName: string;
  createdAt: string;
  emailVerified: boolean;
  emailVerificationExpiresAt: string;
  resendAvailableAt: string;
}

export interface BackendProblemDetails {
  status?: number;
  title?: string;
  errors?: Record<string, string[]> | null;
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
