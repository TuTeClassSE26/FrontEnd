import { apiClient } from '../../../services/apiClient';
import { USER_ENDPOINTS } from '../../../shared/constants/endpoints';
import type { UserProfile, UserProfileDto } from '../types/profile.types';
import type { UpdateTeachingWindowRequest } from '../types/teaching-window.types';
import { normalizeProfile, withProfileError } from './profileMappers';

// Gửi khung giờ Teacher đã chọn; response Profile được map lại cho Profile hook.
export const teachingWindowService = {
  updateTeachingWindow(payload: UpdateTeachingWindowRequest): Promise<UserProfile> {
    return withProfileError(async () => {
      const response = await apiClient.put<UserProfileDto>(USER_ENDPOINTS.teachingWindow, payload);
      return normalizeProfile(response.data);
    }, 'Không thể cập nhật khung giờ dạy.');
  },
};
