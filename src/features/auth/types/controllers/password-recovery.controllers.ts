import type { MutableRefObject } from 'react';
import type { PendingPasswordResetContext } from '../models/password-recovery.models';

export interface ForgotPasswordController {
  submit: (email: string) => Promise<void>;
  isSubmitting: boolean;
  error?: string;
  logValidationFailure: (fields: string[]) => void;
}

export interface ResetPasswordController {
  error?: string;
  notice?: string;
  success: boolean;
  isSubmitting: boolean;
  isResending: boolean;
  otpDigits: string[];
  otpInputRefs: MutableRefObject<Array<HTMLInputElement | null>>;
  pendingReset: PendingPasswordResetContext | null;
  otpSecondsRemaining?: number;
  resendSecondsRemaining: number;
  setDigit: (index: number, value: string) => void;
  pasteOtp: (value: string) => void;
  submit: (newPassword: string) => Promise<void>;
  resend: () => Promise<void>;
  logValidationFailure: (fields: string[]) => void;
}
