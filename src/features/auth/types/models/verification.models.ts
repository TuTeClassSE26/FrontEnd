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
