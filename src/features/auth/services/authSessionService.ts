import { apiClient } from '../../../shared/services/apiClient';
import { clearAuthTokens, readAuthTokens } from '../../../shared/services/authTokenStorage';
import type {
  AuthResponseDto,
  GoogleLoginInput,
  GoogleLoginRequestDto,
  LoginInput,
  LoginRequestDto,
  LogoutRequestDto,
  SessionUser,
  UserProfileDto,
} from '../types';
import { AuthApiError } from '../types';
import { normalizeEmail } from '../validation';
import { toAuthError } from './authErrorMapper';
import { mapGoogleRole, mapProfileToSessionUser, storeAuthResponse } from './authMappers';
import { setPendingVerificationContext } from './authStorage';

export async function getCurrentSession(): Promise<SessionUser | null> {
  if (!readAuthTokens()) return null;
  try {
    const response = await apiClient.get<UserProfileDto>('/api/users/me');
    return mapProfileToSessionUser(response.data);
  } catch (error) {
    if ((error as { response?: { status?: number } })?.response?.status === 401) {
      clearAuthTokens();
      return null;
    }
    throw toAuthError(error);
  }
}

export async function login(input: LoginInput): Promise<SessionUser> {
  const email = normalizeEmail(input.email);
  const payload = { email, password: input.password } satisfies LoginRequestDto;
  try {
    const response = await apiClient.post<AuthResponseDto>('/api/auth/login', payload);
    return storeAuthResponse(response.data);
  } catch (error) {
    const authError = toAuthError(error);
    if (authError.code === 'ACCOUNT_UNVERIFIED') {
      setPendingVerificationContext({ email, resendAvailableAt: new Date().toISOString() });
    }
    throw authError;
  }
}

export async function logout(): Promise<void> {
  const refreshToken = readAuthTokens()?.refreshToken;
  try {
    if (refreshToken) {
      const payload = { refreshToken } satisfies LogoutRequestDto;
      await apiClient.post('/api/auth/logout', payload);
    }
  } finally {
    clearAuthTokens();
  }
}

export async function loginWithGoogle(input: GoogleLoginInput): Promise<SessionUser> {
  const idToken = input.idToken.trim();
  if (!idToken) throw new AuthApiError('OAUTH_FAILED', 'Google không trả về ID token hợp lệ.');
  const payload = { idToken, role: mapGoogleRole(input.role) } satisfies GoogleLoginRequestDto;
  try {
    const response = await apiClient.post<AuthResponseDto>('/api/auth/google', payload);
    return storeAuthResponse(response.data);
  } catch (error) {
    throw toAuthError(error);
  }
}

export function loginWithGoogleIdToken(idToken: string) {
  return loginWithGoogle({ idToken });
}
