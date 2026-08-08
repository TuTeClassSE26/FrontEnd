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
}

export type AuthErrorCode =
  | 'EMAIL_ALREADY_REGISTERED'
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_UNVERIFIED'
  | 'ACCOUNT_SUSPENDED'
  | 'OAUTH_FAILED'
  | 'RATE_LIMITED'
  | 'UNKNOWN';

export class AuthApiError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'AuthApiError';
  }
}
