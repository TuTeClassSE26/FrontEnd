import { USER_ENDPOINTS, AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import { clearAuthTokens, readAuthTokens } from '../../../services/authTokenStorage';
import type { LogoutRequestDto, UserProfileDto } from '../types/dto/session.dto';
import type { SessionUser } from '../types/models/identity.models';
import { toAuthError } from './authErrorMapper';
import { mapProfileToSessionUser } from './authMappers';

export async function getCurrentSession(): Promise<SessionUser | null> {
  if (!readAuthTokens()) return null;
  try {
    const { data: responseDto } = await apiClient.get<UserProfileDto>(USER_ENDPOINTS.me);
    return mapProfileToSessionUser(responseDto);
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
      const requestDto: LogoutRequestDto = { refreshToken };
      await apiClient.post(AUTH_ENDPOINTS.logout, requestDto);
    }
  } finally {
    clearAuthTokens();
  }
}
