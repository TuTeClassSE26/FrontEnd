import { USER_ENDPOINTS, AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../shared/services/apiClient';
import { clearAuthTokens, readAuthTokens } from '../../../shared/services/authTokenStorage';
import type { LogoutRequestDto, SessionUser, UserProfileDto } from '../types';
import { toAuthError } from './authErrorMapper';
import { mapProfileToSessionUser } from './authMappers';

export async function getCurrentSession(): Promise<SessionUser | null> {
  if (!readAuthTokens()) return null;
  try {
    const response = await apiClient.get<UserProfileDto>(USER_ENDPOINTS.me);
    return mapProfileToSessionUser(response.data);
  } catch (error) {
    if ((error as { response?: { status?: number } })?.response?.status === 401) {
      clearAuthTokens();
      return null;
    }
    throw toAuthError(error);
  }
}

export async function logout(): Promise<void> {
  const refreshToken = readAuthTokens()?.refreshToken;
  try {
    if (refreshToken) {
      const payload = { refreshToken } satisfies LogoutRequestDto;
      await apiClient.post(AUTH_ENDPOINTS.logout, payload);
    }
  } finally {
    clearAuthTokens();
  }
}
