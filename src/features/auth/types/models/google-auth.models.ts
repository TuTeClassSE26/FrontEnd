import type { RegistrationRole } from './identity.models';

export type OAuthIntent = 'login' | 'register';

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
