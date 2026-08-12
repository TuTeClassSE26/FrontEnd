import type { ChangeEvent, MutableRefObject, ReactNode } from 'react';
import type { SessionUser } from '../../auth/types';
import type { BankFormData } from './bank.types';
import type { PasswordFormData } from './password.types';
import type { ProfileFormData, UserProfile } from './profile.types';
import type { ActiveSessionsController } from './sessions.types';

export type ProfileViewMode = 'profile' | 'change-password' | 'sessions';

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
