import type { AuthErrorCode } from '../errors';
import type { PendingVerificationContext } from '../models/verification.models';

export type VerifyEmailStage = 'loading' | 'success' | 'error';

export interface CheckEmailController {
  context: PendingVerificationContext | null;
  maskedEmail?: string;
  remainingSeconds: number;
  verificationRemainingSeconds?: number;
  isSending: boolean;
  error?: string;
  notice?: string;
  requestForEmail: (email: string) => Promise<void>;
  resend: () => Promise<void>;
  clearContext: () => void;
  logValidationFailure: (fields: string[]) => void;
}

export interface VerifyEmailController {
  stage: VerifyEmailStage;
  error?: string;
  errorCode: AuthErrorCode;
  retry: () => void;
  canResend: boolean;
}
