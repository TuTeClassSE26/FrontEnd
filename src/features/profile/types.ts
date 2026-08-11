export interface TeacherBank {
  bankAccountNumber: string;
  bankName: string;
  bankAccountHolderName: string;
}

export interface StudentProfile {
  dateOfBirth?: string;
  schoolName?: string;
  parentName?: string;
  parentPhone?: string;
}

export interface UserProfile {
  userId: string;
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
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
  bankAccountNumber?: string;
  bankName?: string;
  bankAccountHolderName?: string;
}

export interface UploadAvatarResponse {
  avatarUrl: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
