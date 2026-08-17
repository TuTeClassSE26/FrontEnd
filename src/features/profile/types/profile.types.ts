export type {
  UpdateMyProfileRequest as UpdateMyProfileRequestDto,
  UserProfileDto,
} from '../../../shared/api/generated/users.schema';
import type { TeachingWindow } from './teaching-window.types';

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
  teachingWindow?: TeachingWindow | null;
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

export interface ProfileFormData {
  fullName: string;
  email: string;
  phone: string;
  dob: string;
  schoolName: string;
  parentName: string;
  parentPhone: string;
}
