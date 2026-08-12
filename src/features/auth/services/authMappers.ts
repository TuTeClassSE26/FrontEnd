import { writeAuthTokens } from '../../../services/authTokenStorage';
import type {
  AuthResponseDto,
  RegistrationRole,
  SessionUser,
  UserProfileDto,
  UserRole,
} from '../types';
import { AuthApiError } from '../types';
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

function mapAuthUser(response: AuthResponseDto): SessionUser {
  const user = response.user;
  if (!user) throw new AuthApiError('UNKNOWN', 'Dữ liệu tài khoản do máy chủ trả về không đầy đủ.');
  return {
    id: requiredString(user.userId, 'Dữ liệu tài khoản do máy chủ trả về không đầy đủ.'),
    fullName: requiredString(user.fullName, 'Dữ liệu tài khoản do máy chủ trả về không đầy đủ.'),
    email: normalizeEmail(requiredString(user.email, 'Dữ liệu tài khoản do máy chủ trả về không đầy đủ.')),
    role: mapRole(user.roleName),
  };
}

export function storeAuthResponse(response: AuthResponseDto) {
  const message = 'Dữ liệu phiên đăng nhập do máy chủ trả về không hợp lệ.';
  const accessToken = requiredString(response.accessToken, message);
  const refreshToken = requiredString(response.refreshToken, message);
  const accessTokenExpiresAt = requiredDate(response.accessTokenExpiresAt, message);
  const refreshTokenExpiresAt = requiredDate(response.refreshTokenExpiresAt, message);
  const user = mapAuthUser(response);
  writeAuthTokens({ accessToken, refreshToken, accessTokenExpiresAt, refreshTokenExpiresAt });
  return user;
}

export function mapProfileToSessionUser(profile: UserProfileDto): SessionUser {
  return {
    id: requiredString(profile.userId, 'Dữ liệu hồ sơ do máy chủ trả về không đầy đủ.'),
    fullName: requiredString(profile.fullName, 'Dữ liệu hồ sơ do máy chủ trả về không đầy đủ.'),
    email: normalizeEmail(requiredString(profile.email, 'Dữ liệu hồ sơ do máy chủ trả về không đầy đủ.')),
    role: mapRole(profile.roleName),
    avatarUrl: typeof profile.avatarUrl === 'string' ? profile.avatarUrl : undefined,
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
