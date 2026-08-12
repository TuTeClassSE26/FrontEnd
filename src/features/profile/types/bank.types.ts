export type {
  UpdateTeacherBankRequest as UpdateTeacherBankRequestDto,
  UserProfileDto as TeacherBankResponseDto,
} from '../../../shared/api/generated/users.schema';

export interface UpdateTeacherBankRequest {
  bankAccountNumber?: string | null;
  bankName?: string | null;
  bankAccountHolderName?: string | null;
}

export interface BankFormData {
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolderName: string;
}
