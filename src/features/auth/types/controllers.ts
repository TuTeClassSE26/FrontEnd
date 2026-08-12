import type { MutableRefObject, ReactNode, RefObject } from 'react';
import type { AuthErrorCode } from './errors';
import type {
  LoginInput,
  PendingPasswordResetContext,
  PendingVerificationContext,
  RegisterInput,
  RegistrationRole,
  SessionUser,
} from './models';

export type VerifyEmailStage = 'loading' | 'success' | 'error';

export interface LoginController {
  error?: string;
  googleRole: RegistrationRole;
  isPending: boolean;
  returnTo: string | null;
  setGoogleRole: (role: RegistrationRole) => void;
  setExternalError: (message: string | undefined) => void;
  submit: (values: LoginInput) => Promise<void>;
  logValidationFailure: (fieldNames: string[]) => void;
}

export interface RegisterFormSubmission extends Omit<RegisterInput, 'role' | 'fullName' | 'email'> {
  fullName: string;
  email: string;
}

export interface RegisterController {
  error?: string;
  isPending: boolean;
  selectedRole: RegistrationRole;
  termsAccepted: boolean;
  setSelectedRole: (role: RegistrationRole) => void;
  setTermsAccepted: (accepted: boolean) => void;
  setExternalError: (message: string | undefined) => void;
  submit: (values: RegisterFormSubmission) => Promise<void>;
  logValidationFailure: (fieldNames: string[]) => void;
}

export interface GoogleAuthController {
  clientIdMissing: boolean;
  containerRef: RefObject<HTMLDivElement>;
  effectiveDisabled: boolean;
  isReady: boolean;
}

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

export interface VerifyEmailController {
  stage: VerifyEmailStage;
  error?: string;
  errorCode: AuthErrorCode;
  retry: () => void;
  canResend: boolean;
}

export interface ForbiddenController {
  target: string;
  goToTarget: () => void;
}

export interface SessionControlsController {
  user: SessionUser | null;
  isPending: boolean;
  roleLabel: string;
  profilePath: string;
  notificationsPath: string;
  isProfileActive: boolean;
  initials: string;
  messageContextHolder: ReactNode;
  navigateTo: (target: string) => void;
  signOut: () => Promise<void>;
}
