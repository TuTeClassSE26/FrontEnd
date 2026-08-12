import { USER_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import { readAuthTokens } from '../../../services/authTokenStorage';
import { ProfileApiError } from '../types/errors';
import type { RevokeOtherSessionsRequestDto, UserSession, UserSessionDto } from '../types/sessions.types';
import { mapSession, withProfileError } from './profileMappers';

export const sessionsService = {
  getSessions(): Promise<UserSession[]> {
    return withProfileError(async () => {
      const refreshToken = readAuthTokens()?.refreshToken;
      const response = await apiClient.get<UserSessionDto[]>(USER_ENDPOINTS.sessions, { headers: refreshToken ? { 'X-Refresh-Token': refreshToken } : undefined });
      return Array.isArray(response.data) ? response.data.map(mapSession) : [];
    }, 'Không thể tải danh sách phiên đăng nhập.');
  },
  revokeSession(sessionId: string): Promise<void> {
    return withProfileError(() => apiClient.delete(USER_ENDPOINTS.revokeSession(sessionId)).then(() => undefined), 'Không thể thu hồi phiên đăng nhập.');
  },
  revokeOtherSessions(): Promise<void> {
    return withProfileError(async () => {
      const refreshToken = readAuthTokens()?.refreshToken;
      if (!refreshToken) throw new ProfileApiError('Không tìm thấy phiên hiện tại. Vui lòng đăng nhập lại.');
      const request = { currentRefreshToken: refreshToken } satisfies RevokeOtherSessionsRequestDto;
      await apiClient.post(USER_ENDPOINTS.revokeOtherSessions, request);
    }, 'Không thể thu hồi các phiên đăng nhập khác.');
  },
};
