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

export class AuthApiError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'AuthApiError';
  }
}
