import { USER_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import type { TeacherBankResponseDto, UpdateTeacherBankRequest, UpdateTeacherBankRequestDto } from '../types/bank.types';
import type { UserProfile } from '../types/profile.types';
import { normalizeProfile, withProfileError } from './profileMappers';

export const teacherBankService = {
  updateTeacherBank(payload: UpdateTeacherBankRequest): Promise<UserProfile> {
    return withProfileError(async () => {
      const request = { ...payload } satisfies UpdateTeacherBankRequestDto;
      return normalizeProfile((await apiClient.put<TeacherBankResponseDto>(USER_ENDPOINTS.bank, request)).data);
    }, 'Không thể cập nhật thông tin ngân hàng.');
  },
};
