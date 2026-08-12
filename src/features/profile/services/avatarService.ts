import { USER_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import type { ChangeAvatarResultDto, UploadAvatarResult } from '../types/avatar.types';
import { ProfileApiError } from '../types/errors';
import { absoluteApiUrl, requiredString, withProfileError } from './profileMappers';

export const avatarService = {
  async uploadAvatar(file: File): Promise<UploadAvatarResult> {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      throw new ProfileApiError('Định dạng file không hỗ trợ. Vui lòng chọn ảnh JPG, PNG, WEBP hoặc GIF.');
    }
    if (file.size > 5 * 1024 * 1024) throw new ProfileApiError('Dung lượng ảnh quá lớn. Kích thước tối đa là 5MB.');
    return withProfileError(async () => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await apiClient.post<ChangeAvatarResultDto>(USER_ENDPOINTS.avatar, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      return { avatarUrl: absoluteApiUrl(requiredString(response.data.avatarUrl, 'avatarUrl')) };
    }, 'Không thể cập nhật ảnh đại diện.');
  },
};
