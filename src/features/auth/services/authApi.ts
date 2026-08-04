import { API_BASE_URL, apiClient } from '../../../shared/services/apiClient';
import type { LoginInput, RegisterInput, RegisterResult, SessionUser, UserRole } from '../types';
import { AuthApiError } from '../types';

const authMode = import.meta.env.VITE_AUTH_MODE ?? 'mock';
const mockSessionKey = 'tuteclass.mock.session';
const mockAccounts = [
  { email: 'teacher@example.com', password: 'Password1!', fullName: 'Giáo viên Demo', role: 'teacher' as const },
  { email: 'student@example.com', password: 'Password1!', fullName: 'Học sinh Demo', role: 'student' as const },
  { email: 'admin@example.com', password: 'Password1!', fullName: 'Quản trị viên Demo', role: 'admin' as const },
];

function toSessionUser(account: (typeof mockAccounts)[number]): SessionUser {
  return {
    id: `mock-${account.role}-1`,
    fullName: account.fullName,
    email: account.email,
    role: account.role,
  };
}

function readMockSession(): SessionUser | null {
  try {
    const value = window.sessionStorage.getItem(mockSessionKey);
    return value ? JSON.parse(value) as SessionUser : null;
  } catch {
    return null;
  }
}

function writeMockSession(user: SessionUser | null) {
  try {
    if (user) {
      window.sessionStorage.setItem(mockSessionKey, JSON.stringify(user));
    } else {
      window.sessionStorage.removeItem(mockSessionKey);
    }
  } catch {
    // Browser storage can be unavailable in preview contexts.
  }
}

function toAuthError(error: unknown): AuthApiError {
  if (error instanceof AuthApiError) {
    return error;
  }

  const data = (error as { response?: { data?: { code?: string; message?: string } } })?.response?.data;
  const code = data?.code;
  const knownCode = code === 'EMAIL_ALREADY_REGISTERED' || code === 'INVALID_CREDENTIALS'
    || code === 'ACCOUNT_UNVERIFIED' || code === 'ACCOUNT_SUSPENDED'
    || code === 'OAUTH_FAILED' || code === 'RATE_LIMITED'
    ? code
    : 'UNKNOWN';

  return new AuthApiError(knownCode, data?.message ?? 'Không thể hoàn tất yêu cầu xác thực.');
}

export async function getCurrentSession(): Promise<SessionUser | null> {
  if (authMode === 'mock') {
    return readMockSession();
  }

  try {
    const response = await apiClient.get<SessionUser>('/api/auth/me');
    return response.data;
  } catch (error) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 401) {
      return null;
    }
    throw toAuthError(error);
  }
}

export async function login(input: LoginInput): Promise<SessionUser> {
  if (authMode === 'mock') {
    const account = mockAccounts.find((candidate) => candidate.email === input.email.toLowerCase());
    if (!account || account.password !== input.password) {
      throw new AuthApiError('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác.');
    }

    const user = toSessionUser(account);
    writeMockSession(user);
    return user;
  }

  try {
    const response = await apiClient.post<SessionUser>('/api/auth/login', input);
    return response.data;
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function register(input: RegisterInput): Promise<RegisterResult> {
  if (authMode === 'mock') {
    if (mockAccounts.some((account) => account.email === input.email.toLowerCase())) {
      throw new AuthApiError('EMAIL_ALREADY_REGISTERED', 'Email này đã được đăng ký.');
    }

    return { status: 'pending_verification', email: input.email };
  }

  try {
    const response = await apiClient.post<RegisterResult>('/api/auth/register', input);
    return response.data;
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function logout(): Promise<void> {
  if (authMode === 'mock') {
    writeMockSession(null);
    return;
  }

  try {
    await apiClient.post('/api/auth/logout');
  } catch (error) {
    throw toAuthError(error);
  }
}

export function startGoogleAuth(intent: 'login' | 'register', role?: Exclude<UserRole, 'admin'>) {
  if (authMode === 'mock') {
    const mockRole = role ?? 'teacher';
    window.location.assign(`/auth/callback?mockRole=${mockRole}`);
    return;
  }

  const params = new URLSearchParams({
    intent,
    returnUrl: `${window.location.origin}/auth/callback`,
  });
  if (role) {
    params.set('role', role);
  }
  window.location.assign(`${API_BASE_URL}/api/auth/google?${params.toString()}`);
}

export async function completeMockGoogleLogin(role: UserRole): Promise<SessionUser> {
  const account = mockAccounts.find((candidate) => candidate.role === role);
  if (!account) {
    throw new AuthApiError('OAUTH_FAILED', 'Không thể xác thực tài khoản Google.');
  }
  const user = toSessionUser(account);
  writeMockSession(user);
  return user;
}

export function isMockAuthMode() {
  return authMode === 'mock';
}
