import { USER_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import { readAuthTokens } from '../../../services/authTokenStorage';
import { ProfileApiError } from '../types/errors';
import type { ChangePasswordRequest, ChangePasswordRequestDto } from '../types/password.types';
import { withProfileError } from './profileMappers';

export const changePasswordService = {
  changePassword(payload: ChangePasswordRequest): Promise<void> {
    return withProfileError(async () => {
      const refreshToken = payload.currentRefreshToken || readAuthTokens()?.refreshToken;
      if (!refreshToken) throw new ProfileApiError('Không tìm thấy phiên hiện tại. Vui lòng đăng nhập lại.');
      const request = { currentPassword: payload.currentPassword, newPassword: payload.newPassword, currentRefreshToken: refreshToken } satisfies ChangePasswordRequestDto;
      await apiClient.post(USER_ENDPOINTS.changePassword, request);
    }, 'Không thể đổi mật khẩu. Vui lòng kiểm tra lại mật khẩu hiện tại.');
  },
};
