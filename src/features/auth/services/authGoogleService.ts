import { AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../shared/services/apiClient';
import type { GoogleLoginInput, GoogleLoginRequestDto, GoogleLoginResponseDto, SessionUser } from '../types';
import { AuthApiError } from '../types';
import { toAuthError } from './authErrorMapper';
import { mapGoogleRole, storeAuthResponse } from './authMappers';

export async function loginWithGoogle(input: GoogleLoginInput): Promise<SessionUser> {
  const idToken = input.idToken.trim();
  if (!idToken) throw new AuthApiError('OAUTH_FAILED', 'Google không trả về ID token hợp lệ.');
  const payload = { idToken, role: mapGoogleRole(input.role) } satisfies GoogleLoginRequestDto;
  try {
    const response = await apiClient.post<GoogleLoginResponseDto>(AUTH_ENDPOINTS.google, payload);
    return storeAuthResponse(response.data);
  } catch (error) {
    throw toAuthError(error);
  }
}

export function loginWithGoogleIdToken(idToken: string) {
  return loginWithGoogle({ idToken });
}
