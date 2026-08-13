export const userRoles = ['student', 'teacher', 'admin'] as const;
export type UserRole = (typeof userRoles)[number];
export type RegistrationRole = Exclude<UserRole, 'admin'>;

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

/** Available only from a successful login response, not persisted session state. */
export interface AuthenticatedLoginResult {
  user: SessionUser;
  isFirstLogin: boolean;
}
