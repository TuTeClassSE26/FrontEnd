import type { RegistrationRole } from './identity.models';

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
