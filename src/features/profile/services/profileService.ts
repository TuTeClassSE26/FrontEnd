import { apiClient } from '../../../shared/services/apiClient';

export interface UserProfileDto {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  dob?: string;
  gender?: string;
  role: string;
  address?: string;
  joinedAt?: string;
  bio?: string;
  avatarUrl?: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  phone?: string;
  dob?: string;
  gender?: string;
  address?: string;
  bio?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ActiveSessionDto {
  id: string;
  device: string;
  ipAddress: string;
  lastActive: string;
  isCurrent: boolean;
}

export const profileService = {
  /** GET /api/users/me - View Personal Information */
  async getProfile(): Promise<UserProfileDto> {
    const response = await apiClient.get<UserProfileDto>('/api/users/me');
    return response.data;
  },

  /** PUT /api/users/me - Update Personal Information */
  async updateProfile(payload: UpdateProfileRequest): Promise<UserProfileDto> {
    const response = await apiClient.put<UserProfileDto>('/api/users/me', payload);
    return response.data;
  },

  /** POST /api/users/me/avatar - Change Avatar */
  async updateAvatar(file: File): Promise<{ avatarUrl: string }> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<{ avatarUrl: string }>('/api/users/me/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /** POST /api/users/me/change-password - Change Password */
  async changePassword(payload: ChangePasswordRequest): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post<{ success: boolean; message: string }>('/api/users/me/change-password', payload);
    return response.data;
  },

  /** GET /api/users/me/sessions - List active sessions */
  async getActiveSessions(): Promise<ActiveSessionDto[]> {
    const response = await apiClient.get<ActiveSessionDto[]>('/api/users/me/sessions');
    return response.data;
  },

  /** DELETE /api/users/me/sessions/{id} - Revoke session */
  async revokeSession(sessionId: string): Promise<void> {
    await apiClient.delete(`/api/users/me/sessions/${sessionId}`);
  },
};
