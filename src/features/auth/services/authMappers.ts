import { writeAuthTokens } from '../../../services/authTokenStorage';
import type { AuthResponseDto, UserProfileDto } from '../types/dto/session.dto';
import { AuthApiError } from '../types/errors';
import type { AuthenticatedLoginResult, RegistrationRole, SessionUser, UserRole } from '../types/models/identity.models';
import { normalizeEmail } from '../utils/authValidation';

export function requiredString(value: unknown, message: string) {
  if (typeof value !== 'string' || value.length === 0) throw new AuthApiError('UNKNOWN', message);
  return value;
}

export function requiredDate(value: unknown, message: string) {
  const result = requiredString(value, message);
  if (Number.isNaN(Date.parse(result))) throw new AuthApiError('UNKNOWN', message);
  return result;
}

export function requiredNumber(value: unknown, message: string) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new AuthApiError('UNKNOWN', message);
  return value;
}

export function mapRole(roleName: unknown): UserRole {
  if (typeof roleName !== 'string') throw new AuthApiError('UNKNOWN', 'Vai trò tài khoản do máy chủ trả về không hợp lệ.');
  const role = roleName.trim().toLowerCase();
  if (role !== 'student' && role !== 'teacher' && role !== 'admin') {
    throw new AuthApiError('UNKNOWN', 'Vai trò tài khoản do máy chủ trả về không hợp lệ.');
  }
  return role;
}

function mapAuthUser(responseDto: AuthResponseDto): AuthenticatedLoginResult {
  const user = responseDto.user;
  if (!user) throw new AuthApiError('UNKNOWN', 'Dữ liệu tài khoản do máy chủ trả về không đầy đủ.');
  const rawAvatar = (user as unknown as Record<string, unknown>).avatarUrl;
  const isFirstLogin = user.isFirstLogin;
  if (typeof isFirstLogin !== 'boolean') {
    throw new AuthApiError('UNKNOWN', 'Invalid auth session response.');
  }
  return {
    user: {
    id: requiredString(user.userId, 'Dữ liệu tài khoản do máy chủ trả về không đầy đủ.'),
    fullName: requiredString(user.fullName, 'Dữ liệu tài khoản do máy chủ trả về không đầy đủ.'),
    email: normalizeEmail(requiredString(user.email, 'Dữ liệu tài khoản do máy chủ trả về không đầy đủ.')),
    role: mapRole(user.roleName),
    avatarUrl: typeof rawAvatar === 'string' && rawAvatar.length > 0 ? rawAvatar : undefined,
    },
    isFirstLogin,
  };
}

export function storeAuthResponse(responseDto: AuthResponseDto) {
  const message = 'Dữ liệu phiên đăng nhập do máy chủ trả về không hợp lệ.';
  const accessToken = requiredString(responseDto.accessToken, message);
  const refreshToken = requiredString(responseDto.refreshToken, message);
  const accessTokenExpiresAt = requiredDate(responseDto.accessTokenExpiresAt, message);
  const refreshTokenExpiresAt = requiredDate(responseDto.refreshTokenExpiresAt, message);
  const result = mapAuthUser(responseDto);
  writeAuthTokens({ accessToken, refreshToken, accessTokenExpiresAt, refreshTokenExpiresAt });
  return result;
}

export function mapProfileToSessionUser(responseDto: UserProfileDto): SessionUser {
  return {
    id: requiredString(responseDto.userId, 'Dữ liệu hồ sơ do máy chủ trả về không đầy đủ.'),
    fullName: requiredString(responseDto.fullName, 'Dữ liệu hồ sơ do máy chủ trả về không đầy đủ.'),
    email: normalizeEmail(requiredString(responseDto.email, 'Dữ liệu hồ sơ do máy chủ trả về không đầy đủ.')),
    role: mapRole(responseDto.roleName),
    avatarUrl: typeof responseDto.avatarUrl === 'string' && responseDto.avatarUrl.length > 0 ? responseDto.avatarUrl : undefined,
  };
}

export function mapGoogleRole(role: RegistrationRole | undefined) {
  return role === 'teacher' ? 'Teacher' : role === 'student' ? 'Student' : undefined;
}

export function isSafeReturnTo(value: string | null | undefined): value is string {
  return Boolean(value?.startsWith('/') && !value.startsWith('//'));
}

export function maskEmail(email: string) {
  const normalized = normalizeEmail(email);
  const [local, domain] = normalized.split('@');
  if (!local || !domain) return normalized;
  const visibleLength = local.length <= 2 ? 1 : 2;
  return `${local.slice(0, visibleLength)}${'*'.repeat(Math.max(3, local.length - visibleLength))}@${domain}`;
}
