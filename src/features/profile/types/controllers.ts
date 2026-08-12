import type { ChangeEvent, MutableRefObject, ReactNode } from 'react';
import type { SessionUser } from '../../auth/types';
import type { UserProfile, UserSession } from './models';

export type ProfileViewMode = 'profile' | 'change-password' | 'sessions';
export interface ProfileFormData { fullName: string; email: string; phone: string; dob: string; schoolName: string; parentName: string; parentPhone: string; }
export interface BankFormData { bankName: string; bankAccountNumber: string; bankAccountHolderName: string; }
export interface PasswordFormData { currentPassword: string; newPassword: string; confirmPassword: string; }

export interface ActiveSessionsController {
  sessions: UserSession[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: unknown;
  otherSessionsCount: number;
  isBusy: boolean;
  revokeOthersPending: boolean;
  messageContextHolder: ReactNode;
  refetch: () => Promise<unknown>;
  handleRevokeOne: (session: UserSession) => Promise<void>;
  handleRevokeOthers: () => Promise<void>;
}

export interface ProfileFlowController {
  user: SessionUser | null;
  profile?: UserProfile;
  profileError: unknown;
  isProfileLoading: boolean;
  isProfileError: boolean;
  viewMode: ProfileViewMode;
  isEditingProfile: boolean;
  isEditingBank: boolean;
  isAvatarModalOpen: boolean;
  formData: ProfileFormData;
  bankForm: BankFormData;
  passwordForm: PasswordFormData;
  previewAvatarUrl: string | null;
  fileInputRef: MutableRefObject<HTMLInputElement | null>;
  effectiveRole: string;
  isTeacher: boolean;
  isStudent: boolean;
  canChangePassword: boolean;
  isSaving: boolean;
  updateTeacherBankPending: boolean;
  messageContextHolder: ReactNode;
  sessions: ActiveSessionsController;
  refetch: () => Promise<unknown>;
  navigateToProfileRoot: () => void;
  handleFieldChange: (field: keyof ProfileFormData, value: string) => void;
  handleBankFieldChange: (field: keyof BankFormData, value: string) => void;
  handlePasswordFieldChange: (field: keyof PasswordFormData, value: string) => void;
  startEditingProfile: () => void;
  cancelProfileEdit: () => void;
  startEditingBank: () => void;
  cancelBankEdit: () => void;
  openAvatarModal: () => void;
  cancelAvatar: () => void;
  handleSaveProfile: () => Promise<void>;
  handleSaveBank: () => Promise<void>;
  handleChangePasswordSubmit: () => Promise<void>;
  handleFileSelect: (event: ChangeEvent<HTMLInputElement>) => void;
  handleSaveAvatar: () => Promise<void>;
}
