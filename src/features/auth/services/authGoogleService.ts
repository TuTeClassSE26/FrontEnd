import { AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import type { GoogleLoginRequestDto, GoogleLoginResponseDto } from '../types/dto/google-auth.dto';
import { AuthApiError } from '../types/errors';
import type { GoogleLoginInput } from '../types/models/google-auth.models';
import type { AuthenticatedLoginResult } from '../types/models/identity.models';
import { toAuthError } from './authErrorMapper';
import { mapGoogleRole, storeAuthResponse } from './authMappers';

export async function loginWithGoogle(input: GoogleLoginInput): Promise<AuthenticatedLoginResult> {
  const idToken = input.idToken.trim();
  if (!idToken) throw new AuthApiError('OAUTH_FAILED', 'Google không trả về ID token hợp lệ.');
  const requestDto: GoogleLoginRequestDto = { idToken, role: mapGoogleRole(input.role) };
  try {
    const { data: responseDto } = await apiClient.post<GoogleLoginResponseDto>(AUTH_ENDPOINTS.google, requestDto);
    return storeAuthResponse(responseDto);
  } catch (error) {
    throw toAuthError(error);
  }
}

export function loginWithGoogleIdToken(idToken: string) {
  return loginWithGoogle({ idToken });
}
