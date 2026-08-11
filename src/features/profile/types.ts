export interface TeacherBank {
  bankAccountNumber: string | null;
  bankName: string | null;
  bankAccountHolderName: string | null;
}

export interface StudentProfile {
  dateOfBirth?: string | null;
  schoolName?: string | null;
  parentName?: string | null;
  parentPhone?: string | null;
}

export interface UserProfile {
  userId: string;
  fullName: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  roleName: 'Teacher' | 'Student' | 'Admin' | string;
  emailVerified: boolean;
  provider: 'local' | 'google' | string;
  teacherBank?: TeacherBank | null;
  studentProfile?: StudentProfile | null;
}

export interface UpdateProfileRequest {
  fullName: string;
  phone?: string;
  dateOfBirth?: string;
  schoolName?: string;
  parentName?: string;
  parentPhone?: string;
}

export interface UpdateTeacherBankRequest {
  bankAccountNumber?: string | null;
  bankName?: string | null;
  bankAccountHolderName?: string | null;
}

export interface UploadAvatarResponse {
  avatarUrl: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  currentRefreshToken: string;
}

export interface UserSession {
  sessionId: string;
  createdAt: string;
  expiresAt: string;
  createdByIp: string | null;
  isCurrent: boolean;
}

export interface RevokeOtherSessionsRequest {
  currentRefreshToken: string;
}

export interface BackendProblemDetails {
  status?: number;
  title?: string;
  errors?: Record<string, string[]> | null;
}

export class ProfileApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ProfileApiError';
    this.status = status;
  }
}
