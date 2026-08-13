import { AUTH_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import type { LoginRequestDto, LoginResponseDto } from '../types/dto/login.dto';
import type { AuthenticatedLoginResult } from '../types/models/identity.models';
import type { LoginInput } from '../types/models/login.models';
import { normalizeEmail } from '../utils/authValidation';
import { toAuthError } from './authErrorMapper';
import { storeAuthResponse } from './authMappers';
import { setPendingVerificationContext } from '../utils/authStorage';

export async function login(input: LoginInput): Promise<AuthenticatedLoginResult> {
  const email = normalizeEmail(input.email);
  const requestDto: LoginRequestDto = { email, password: input.password };
  try {
    const { data: responseDto } = await apiClient.post<LoginResponseDto>(AUTH_ENDPOINTS.login, requestDto);
    return storeAuthResponse(responseDto);
  } catch (error) {
    const authError = toAuthError(error);
    if (authError.code === 'ACCOUNT_UNVERIFIED') {
      setPendingVerificationContext({ email, resendAvailableAt: new Date().toISOString() });
    }
    throw authError;
  }
}
