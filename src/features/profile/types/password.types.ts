export type { ChangePasswordRequest as ChangePasswordRequestDto } from '../../../shared/api/generated/users.schema';

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  currentRefreshToken?: string;
}

export interface PasswordFormData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}
