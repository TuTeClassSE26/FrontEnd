import type { RefObject } from 'react';
import type { LoginInput } from '../models/login.models';
import type { RegistrationRole } from '../models/identity.models';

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

export interface GoogleAuthController {
  clientIdMissing: boolean;
  containerRef: RefObject<HTMLDivElement>;
  effectiveDisabled: boolean;
  isReady: boolean;
}
