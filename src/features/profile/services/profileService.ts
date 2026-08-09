import { apiClient } from '../../../shared/services/apiClient';
import type {
  UserProfile,
  UpdateProfileRequest,
  UploadAvatarResponse,
  ChangePasswordRequest,
} from '../types';

export * from '../types';

export const profileService = {
  /** GET /api/users/me - View Current User Profile */
  async getProfile(): Promise<UserProfile> {
    const response = await apiClient.get<UserProfile>('/api/users/me');
    return response.data;
  },

  /** PUT /api/users/me - Update User Profile */
  async updateProfile(payload: UpdateProfileRequest): Promise<UserProfile> {
    const response = await apiClient.put<UserProfile>('/api/users/me', payload);
    return response.data;
  },

  /** POST /api/users/me/avatar - Upload Avatar */
  async uploadAvatar(file: File): Promise<UploadAvatarResponse> {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const maxSizeBytes = 5 * 1024 * 1024; // 5MB

    if (!allowedTypes.includes(file.type)) {
      throw new Error('Định dạng file không hỗ trợ. Vui lòng chọn ảnh JPG, PNG, WEBP hoặc GIF.');
    }

    if (file.size > maxSizeBytes) {
      throw new Error('Dung lượng ảnh quá lớn. Kích thước tối đa là 5MB.');
    }

    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<UploadAvatarResponse>('/api/users/me/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /** POST /api/users/me/change-password - Change Password (204 No Content) */
  async changePassword(payload: ChangePasswordRequest): Promise<void> {
    await apiClient.post('/api/users/me/change-password', {
      currentPassword: payload.currentPassword,
      newPassword: payload.newPassword,
    });
  },
};
