import { USER_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import type { UpdateMyProfileRequestDto, UpdateProfileRequest, UserProfile, UserProfileDto } from '../types/profile.types';
import { normalizeProfile, toUtcDateTime, withProfileError } from './profileMappers';

export const profileDetailsService = {
  getProfile(): Promise<UserProfile> {
    return withProfileError(async () => normalizeProfile((await apiClient.get<UserProfileDto>(USER_ENDPOINTS.me)).data), 'Không thể tải hồ sơ cá nhân.');
  },
  updateProfile(payload: UpdateProfileRequest): Promise<UserProfile> {
    return withProfileError(async () => {
      const request = { ...payload, dateOfBirth: toUtcDateTime(payload.dateOfBirth) } satisfies UpdateMyProfileRequestDto;
      return normalizeProfile((await apiClient.put<UserProfileDto>(USER_ENDPOINTS.me, request)).data);
    }, 'Không thể cập nhật thông tin cá nhân.');
  },
};
