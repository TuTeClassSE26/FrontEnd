import { USER_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../shared/services/apiClient';
import type { TeacherBankResponseDto, UpdateTeacherBankRequest, UpdateTeacherBankRequestDto, UserProfile } from '../types';
import { normalizeProfile, withProfileError } from './profileMappers';

export const teacherBankService = {
  updateTeacherBank(payload: UpdateTeacherBankRequest): Promise<UserProfile> {
    return withProfileError(async () => {
      const request = { ...payload } satisfies UpdateTeacherBankRequestDto;
      return normalizeProfile((await apiClient.put<TeacherBankResponseDto>(USER_ENDPOINTS.bank, request)).data);
    }, 'Không thể cập nhật thông tin ngân hàng.');
  },
};
