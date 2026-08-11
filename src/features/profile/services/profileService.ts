import axios from 'axios';
import { apiClient, API_BASE_URL } from '../../../shared/services/apiClient';
import { readAuthTokens } from '../../../shared/services/authTokenStorage';
import type {
  UserProfile,
  UpdateProfileRequest,
  UploadAvatarResponse,
  ChangePasswordRequest,
  UpdateTeacherBankRequest,
  UserSession,
  BackendProblemDetails,
} from '../types';
import { ProfileApiError } from '../types';
import type {
  ChangeAvatarResultDto,
  ChangePasswordRequestDto,
  RevokeOtherSessionsRequestDto,
  UpdateMyProfileRequestDto,
  UpdateTeacherBankRequestDto,
  UserProblemDetailsDto,
  UserProfileDto,
  UserSessionDto,
} from '../dto';

export * from '../types';

export function toProfileError(error: unknown, fallback = 'Không thể hoàn tất yêu cầu hồ sơ.'): ProfileApiError {
  if (error instanceof ProfileApiError) {
    return error;
  }
  if (error instanceof Error && !axios.isAxiosError(error)) {
    return new ProfileApiError(error.message);
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as (UserProblemDetailsDto & BackendProblemDetails) | undefined;
    const validationMessage = data?.errors
      ? Object.values(data.errors).flat().find(Boolean)
      : undefined;
    return new ProfileApiError(
      validationMessage ?? data?.title ?? fallback,
      status,
    );
  }

  return new ProfileApiError(fallback);
}

async function withProfileError<T>(action: () => Promise<T>, fallback: string): Promise<T> {
  try {
    return await action();
  } catch (error) {
    throw toProfileError(error, fallback);
  }
}

export const profileService = {
  /** GET /api/users/me - View Current User Profile */
  async getProfile(): Promise<UserProfile> {
    return withProfileError(async () => {
      const response = await apiClient.get<UserProfileDto>('/api/users/me');
      return normalizeProfile(response.data);
    }, 'Không thể tải hồ sơ cá nhân.');
  },

  /** PUT /api/users/me - Update User Profile */
  async updateProfile(payload: UpdateProfileRequest): Promise<UserProfile> {
    return withProfileError(async () => {
      const request = {
        ...payload,
        dateOfBirth: toUtcDateTime(payload.dateOfBirth),
      } satisfies UpdateMyProfileRequestDto;
      const response = await apiClient.put<UserProfileDto>('/api/users/me', request);
      return normalizeProfile(response.data);
    }, 'Không thể cập nhật thông tin cá nhân.');
  },

  /** PUT /api/users/me/bank - Update Teacher Bank */
  async updateTeacherBank(payload: UpdateTeacherBankRequest): Promise<UserProfile> {
    return withProfileError(async () => {
      const request = { ...payload } satisfies UpdateTeacherBankRequestDto;
      const response = await apiClient.put<UserProfileDto>('/api/users/me/bank', request);
      return normalizeProfile(response.data);
    }, 'Không thể cập nhật thông tin ngân hàng.');
  },

  /** POST /api/users/me/avatar - Upload Avatar */
  async uploadAvatar(file: File): Promise<UploadAvatarResponse> {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    const maxSizeBytes = 5 * 1024 * 1024; // 5MB

    if (!allowedTypes.includes(file.type)) {
      throw new ProfileApiError('Định dạng file không hỗ trợ. Vui lòng chọn ảnh JPG, PNG, WEBP hoặc GIF.');
    }

    if (file.size > maxSizeBytes) {
      throw new ProfileApiError('Dung lượng ảnh quá lớn. Kích thước tối đa là 5MB.');
    }

    return withProfileError(async () => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await apiClient.post<ChangeAvatarResultDto>('/api/users/me/avatar', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return {
        avatarUrl: absoluteApiUrl(requiredString(response.data.avatarUrl, 'avatarUrl')),
      };
    }, 'Không thể cập nhật ảnh đại diện.');
  },

  /** POST /api/users/me/change-password - Change Password (204 No Content) */
  async changePassword(payload: ChangePasswordRequest): Promise<void> {
    return withProfileError(async () => {
      const refreshToken = payload.currentRefreshToken || readAuthTokens()?.refreshToken;
      if (!refreshToken) {
        throw new ProfileApiError('Không tìm thấy phiên hiện tại. Vui lòng đăng nhập lại.');
      }
      const request = {
        currentPassword: payload.currentPassword,
        newPassword: payload.newPassword,
        currentRefreshToken: refreshToken,
      } satisfies ChangePasswordRequestDto;
      await apiClient.post('/api/users/me/change-password', request);
    }, 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.');
  },

  /** GET /api/users/me/sessions - List active sessions */
  async getSessions(): Promise<UserSession[]> {
    return withProfileError(async () => {
      const refreshToken = readAuthTokens()?.refreshToken;
      const response = await apiClient.get<UserSessionDto[]>('/api/users/me/sessions', {
        headers: refreshToken ? { 'X-Refresh-Token': refreshToken } : undefined,
      });
      return Array.isArray(response.data) ? response.data.map(mapSession) : [];
    }, 'Không thể tải danh sách phiên đăng nhập.');
  },

  /** DELETE /api/users/me/sessions/{sessionId} - Revoke one session */
  async revokeSession(sessionId: string): Promise<void> {
    return withProfileError(async () => {
      await apiClient.delete(`/api/users/me/sessions/${sessionId}`);
    }, 'Không thể thu hồi phiên đăng nhập.');
  },

  /** POST /api/users/me/sessions/revoke-others - Revoke all other sessions */
  async revokeOtherSessions(): Promise<void> {
    return withProfileError(async () => {
      const refreshToken = readAuthTokens()?.refreshToken;
      if (!refreshToken) {
        throw new ProfileApiError('Không tìm thấy phiên hiện tại. Vui lòng đăng nhập lại.');
      }
      const request = {
        currentRefreshToken: refreshToken,
      } satisfies RevokeOtherSessionsRequestDto;
      await apiClient.post('/api/users/me/sessions/revoke-others', request);
    }, 'Không thể thu hồi các phiên đăng nhập khác.');
  },
};

function absoluteApiUrl(value: string) {
  if (!value || /^https?:\/\//i.test(value) || value.startsWith('data:') || value.startsWith('blob:')) {
    return value;
  }
  return `${API_BASE_URL.replace(/\/$/, '')}/${value.replace(/^\//, '')}`;
}

function requiredString(value: string | null | undefined, field: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ProfileApiError(`Phản hồi máy chủ thiếu trường ${field}.`);
  }
  return value;
}

function normalizeProfile(profile: UserProfileDto): UserProfile {
  return {
    userId: requiredString(profile.userId, 'userId'),
    fullName: requiredString(profile.fullName, 'fullName'),
    email: requiredString(profile.email, 'email'),
    roleName: requiredString(profile.roleName, 'roleName'),
    provider: requiredString(profile.provider, 'provider'),
    emailVerified: profile.emailVerified === true,
    phone: profile.phone,
    avatarUrl: profile.avatarUrl ? absoluteApiUrl(profile.avatarUrl) : undefined,
    teacherBank: profile.teacherBank ? {
      bankAccountNumber: profile.teacherBank.bankAccountNumber ?? null,
      bankName: profile.teacherBank.bankName ?? null,
      bankAccountHolderName: profile.teacherBank.bankAccountHolderName ?? null,
    } : profile.teacherBank,
    studentProfile: profile.studentProfile,
  };
}

function mapSession(session: UserSessionDto): UserSession {
  return {
    sessionId: requiredString(session.sessionId, 'sessionId'),
    createdAt: requiredString(session.createdAt, 'createdAt'),
    expiresAt: requiredString(session.expiresAt, 'expiresAt'),
    createdByIp: session.createdByIp ?? null,
    isCurrent: session.isCurrent === true,
  };
}

function toUtcDateTime(value?: string) {
  if (!value) return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T00:00:00.000Z`;
  return value;
}
