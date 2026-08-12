import type { RegisterInput } from '../models/registration.models';
import type { RegistrationRole } from '../models/identity.models';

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
