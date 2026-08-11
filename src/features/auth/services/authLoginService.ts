import { AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../shared/services/apiClient';
import type { LoginInput, LoginRequestDto, LoginResponseDto, SessionUser } from '../types';
import { normalizeEmail } from '../validation';
import { toAuthError } from './authErrorMapper';
import { storeAuthResponse } from './authMappers';
import { setPendingVerificationContext } from './authStorage';

export async function login(input: LoginInput): Promise<SessionUser> {
  const email = normalizeEmail(input.email);
  const payload = { email, password: input.password } satisfies LoginRequestDto;
  try {
    const response = await apiClient.post<LoginResponseDto>(AUTH_ENDPOINTS.login, payload);
    return storeAuthResponse(response.data);
  } catch (error) {
    const authError = toAuthError(error);
    if (authError.code === 'ACCOUNT_UNVERIFIED') {
      setPendingVerificationContext({ email, resendAvailableAt: new Date().toISOString() });
    }
    throw authError;
  }
}
