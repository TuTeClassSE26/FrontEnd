import { apiClient } from '../../../shared/services/apiClient';
import { clearAuthTokens, readAuthTokens, writeAuthTokens } from '../../../shared/services/authTokenStorage';
import type {
  AuthResponse,
  BackendEmailVerificationResponse,
  BackendForgotPasswordResponse,
  BackendProblemDetails,
  BackendRegisterResponse,
  GoogleOAuthRequestPayload,
  GoogleOAuthStartInput,
  GoogleLoginInput,
  LoginInput,
  MockGoogleAccount,
  MockGoogleOAuthResult,
  MockPasswordResetEmail,
  PasswordResetRequestResult,
  MockVerificationEmail,
  OAuthIntent,
  PendingPasswordResetContext,
  PendingVerificationContext,
  RegisterInput,
  RegisterResult,
  RegistrationRole,
  ResendVerificationInput,
  ResendVerificationResult,
  ResetPasswordResult,
  SessionUser,
  UserRole,
  VerifyEmailInput,
  VerifyEmailResult,
} from '../types';
import { AuthApiError } from '../types';
import {
  normalizeEmail,
  normalizeRegisterInput,
  validateEmail,
  validatePassword,
  validateRegisterInput,
} from '../validation';

const authMode = import.meta.env.VITE_AUTH_MODE ?? 'api';
const mockSessionKey = 'tuteclass.mock.session';
const oauthRequestKey = 'tuteclass.oauth.request';
const pendingVerificationKey = 'tuteclass.email.pending.current';
const pendingPasswordResetKey = 'tuteclass.password-reset.pending.current';
const mockRegisteredAccountsKey = 'tuteclass.mock.registered.accounts';
const mockPasswordResetEmailsKey = 'tuteclass.mock.password-reset.emails';
const mockPasswordOverridesKey = 'tuteclass.mock.password-overrides';

export const EMAIL_VERIFICATION_TTL_MS = 60 * 60 * 1000;
export const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000;
const verificationResendWindowMs = 60 * 60 * 1000;
const verificationResendLimit = 5;

const mockAccounts = [
  { email: 'teacher@example.com', password: 'Password1!', fullName: 'Giáo viên Demo', role: 'teacher' as const },
  { email: 'student@example.com', password: 'Password1!', fullName: 'Học sinh Demo', role: 'student' as const },
  { email: 'admin@example.com', password: 'Password1!', fullName: 'Quản trị viên Demo', role: 'admin' as const },
];

type MockEmailTokenStatus = 'active' | 'replaced' | 'used';

interface MockEmailToken {
  value: string;
  status: MockEmailTokenStatus;
  sentAt: string;
  expiresAt: string;
}

interface MockRegisteredAccount {
  id: string;
  fullName: string;
  email: string;
  role: 'teacher' | 'student';
  passwordSalt: string;
  passwordVerifier: string;
  registeredAt: string;
  verifiedAt?: string;
  resendAvailableAt: string;
  resendAttempts: string[];
  tokens: MockEmailToken[];
}

interface StoredMockPasswordResetEmail extends MockPasswordResetEmail {
  token: string;
  usedAt?: string;
}

interface MockPasswordOverride {
  email: string;
  passwordSalt: string;
  passwordVerifier: string;
  updatedAt: string;
}

const mockGoogleLoginAccounts: MockGoogleAccount[] = [
  { id: 'google-teacher', fullName: 'Cô Nguyễn Lan', email: 'teacher@example.com', existingRole: 'teacher' },
  { id: 'google-student', fullName: 'Minh Anh', email: 'student@example.com', existingRole: 'student' },
  { id: 'google-admin', fullName: 'Quản trị viên Demo', email: 'admin@example.com', existingRole: 'admin' },
];

const mockGoogleRegisterAccounts: MockGoogleAccount[] = [
  { id: 'google-new-minh', fullName: 'Nguyễn Minh Anh', email: 'minhanh.google@example.com' },
  { id: 'google-new-khoi', fullName: 'Trần Minh Khôi', email: 'minhkhoi.google@example.com' },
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

function createOpaqueValue(prefix: string) {
  const randomPart = typeof window.crypto?.randomUUID === 'function'
    ? window.crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${randomPart}`;
}

async function createPasswordVerifier(password: string, salt: string) {
  const value = new TextEncoder().encode(`${salt}:${password}`);
  if (window.crypto?.subtle) {
    const digest = await window.crypto.subtle.digest('SHA-256', value);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  // Development-only fallback for browsers without Web Crypto. Never used in API mode.
  let hash = 2166136261;
  for (const byte of value) {
    hash ^= byte;
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function readMockRegisteredAccounts(): MockRegisteredAccount[] {
  try {
    const value = window.sessionStorage.getItem(mockRegisteredAccountsKey);
    if (!value) return [];
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed as MockRegisteredAccount[] : [];
  } catch {
    return [];
  }
}

function writeMockRegisteredAccounts(accounts: MockRegisteredAccount[]) {
  try {
    window.sessionStorage.setItem(mockRegisteredAccountsKey, JSON.stringify(accounts));
  } catch {
    // Browser storage can be unavailable in preview contexts.
  }
}

function readMockPasswordOverrides(): MockPasswordOverride[] {
  try {
    const value = window.sessionStorage.getItem(mockPasswordOverridesKey);
    if (!value) return [];
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed as MockPasswordOverride[] : [];
  } catch {
    return [];
  }
}

function writeMockPasswordOverrides(overrides: MockPasswordOverride[]) {
  try {
    window.sessionStorage.setItem(mockPasswordOverridesKey, JSON.stringify(overrides));
  } catch {
    // Browser storage can be unavailable in preview contexts.
  }
}

async function setMockPasswordOverride(email: string, newPassword: string) {
  const normalizedEmail = normalizeEmail(email);
  const salt = createOpaqueValue('salt');
  const overrides = readMockPasswordOverrides().filter((override) => override.email !== normalizedEmail);
  overrides.push({
    email: normalizedEmail,
    passwordSalt: salt,
    passwordVerifier: await createPasswordVerifier(newPassword, salt),
    updatedAt: new Date().toISOString(),
  });
  writeMockPasswordOverrides(overrides);
}

async function verifyMockPasswordOverride(email: string, password: string) {
  const override = readMockPasswordOverrides().find((candidate) => candidate.email === normalizeEmail(email));
  if (!override) return undefined;
  const verifier = await createPasswordVerifier(password, override.passwordSalt);
  return verifier === override.passwordVerifier;
}

function writePendingVerificationContext(context: PendingVerificationContext | null) {
  try {
    if (context) {
      window.sessionStorage.setItem(pendingVerificationKey, JSON.stringify(context));
    } else {
      window.sessionStorage.removeItem(pendingVerificationKey);
    }
  } catch {
    // Browser storage can be unavailable in preview contexts.
  }
}

function writePendingPasswordResetContext(context: PendingPasswordResetContext | null) {
  try {
    if (context) {
      window.sessionStorage.setItem(pendingPasswordResetKey, JSON.stringify(context));
    } else {
      window.sessionStorage.removeItem(pendingPasswordResetKey);
    }
  } catch {
    // Browser storage can be unavailable in preview contexts.
  }
}

function pendingPasswordResetContext(
  email: string,
  otpExpiresAt: string,
  resendAvailableAt?: string,
): PendingPasswordResetContext {
  return { email: normalizeEmail(email), otpExpiresAt, resendAvailableAt };
}

function pendingContext(
  email: string,
  resendAvailableAt: string,
  emailVerificationExpiresAt?: string,
  deliveryWarning?: string,
): PendingVerificationContext {
  return { email: normalizeEmail(email), resendAvailableAt, emailVerificationExpiresAt, deliveryWarning };
}

function currentActiveToken(account: MockRegisteredAccount) {
  return [...account.tokens].reverse().find((token) => token.status === 'active');
}

function createMockEmailToken(now: number): MockEmailToken {
  return {
    value: createOpaqueValue('verify'),
    status: 'active',
    sentAt: new Date(now).toISOString(),
    expiresAt: new Date(now + EMAIL_VERIFICATION_TTL_MS).toISOString(),
  };
}

function toRegisteredSessionUser(account: MockRegisteredAccount): SessionUser {
  return {
    id: account.id,
    fullName: account.fullName,
    email: account.email,
    role: account.role,
  };
}

function writeOAuthRequest(request: GoogleOAuthRequestPayload | null) {
  try {
    if (request) {
      window.sessionStorage.setItem(oauthRequestKey, JSON.stringify(request));
    } else {
      window.sessionStorage.removeItem(oauthRequestKey);
    }
  } catch {
    // Browser storage can be unavailable in preview contexts.
  }
}

function isOAuthIntent(value: unknown): value is OAuthIntent {
  return value === 'login' || value === 'register';
}

function isUserRole(value: unknown): value is UserRole {
  return value === 'teacher' || value === 'student' || value === 'admin';
}

function mapRole(roleName: string): UserRole {
  if (typeof roleName !== 'string') {
    throw new AuthApiError('UNKNOWN', 'Vai trò tài khoản do máy chủ trả về không hợp lệ.');
  }
  const normalized = roleName.trim().toLowerCase();
  if (!isUserRole(normalized)) {
    throw new AuthApiError('UNKNOWN', 'Vai trò tài khoản do máy chủ trả về không hợp lệ.');
  }
  return normalized;
}

function mapAuthUser(response: AuthResponse): SessionUser {
  if (!response.user?.userId || !response.user.fullName || !response.user.email) {
    throw new AuthApiError('UNKNOWN', 'Dữ liệu tài khoản do máy chủ trả về không đầy đủ.');
  }
  return {
    id: response.user.userId,
    fullName: response.user.fullName,
    email: normalizeEmail(response.user.email),
    role: mapRole(response.user.roleName),
  };
}

function storeAuthResponse(response: AuthResponse) {
  if (!response
    || typeof response.accessToken !== 'string'
    || response.accessToken.length === 0
    || typeof response.refreshToken !== 'string'
    || response.refreshToken.length === 0
    || Number.isNaN(Date.parse(response.accessTokenExpiresAt))
    || Number.isNaN(Date.parse(response.refreshTokenExpiresAt))) {
    throw new AuthApiError('UNKNOWN', 'Dữ liệu phiên đăng nhập do máy chủ trả về không hợp lệ.');
  }
  const user = mapAuthUser(response);
  writeAuthTokens({
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    accessTokenExpiresAt: response.accessTokenExpiresAt,
    refreshTokenExpiresAt: response.refreshTokenExpiresAt,
  });
  return user;
}

function mapProfileToSessionUser(profile: {
  userId: string;
  fullName: string;
  email: string;
  roleName: string;
  avatarUrl?: string | null;
}): SessionUser {
  if (!profile.userId || !profile.fullName || !profile.email) {
    throw new AuthApiError('UNKNOWN', 'Dữ liệu hồ sơ do máy chủ trả về không đầy đủ.');
  }
  return {
    id: profile.userId,
    fullName: profile.fullName,
    email: normalizeEmail(profile.email),
    role: mapRole(profile.roleName),
    avatarUrl: profile.avatarUrl ?? undefined,
  };
}

export function isSafeReturnTo(value: string | null | undefined): value is string {
  return Boolean(value?.startsWith('/') && !value.startsWith('//'));
}

export function toAuthError(error: unknown): AuthApiError {
  if (error instanceof AuthApiError) {
    return error;
  }

  const data = (error as {
    response?: { data?: BackendProblemDetails & { code?: string; message?: string } };
  })?.response?.data;
  const status = (error as { response?: { status?: number } })?.response?.status;
  const code = data?.code;
  const knownCode = code === 'VALIDATION_FAILED'
    || code === 'EMAIL_ALREADY_REGISTERED' || code === 'INVALID_CREDENTIALS'
    || code === 'ACCOUNT_UNVERIFIED' || code === 'ACCOUNT_SUSPENDED'
    || code === 'EMAIL_VERIFICATION_INVALID' || code === 'EMAIL_VERIFICATION_EXPIRED'
    || code === 'EMAIL_VERIFICATION_USED' || code === 'EMAIL_VERIFICATION_REPLACED'
    || code === 'VERIFICATION_RESEND_COOLDOWN'
    || code === 'INVALID_RESET_TOKEN' || code === 'EXPIRED_RESET_TOKEN'
    || code === 'OAUTH_FAILED' || code === 'RATE_LIMITED'
    ? code
    : status === 409 ? 'EMAIL_ALREADY_REGISTERED'
      : status === 429 ? 'RATE_LIMITED'
        : status === 401 && /verification is required/i.test(data?.title ?? '')
          ? 'ACCOUNT_UNVERIFIED'
          : status === 401 ? 'INVALID_CREDENTIALS'
            : 'UNKNOWN';

  const validationMessage = data?.errors
    ? Object.values(data.errors).flat().find(Boolean)
    : undefined;
  return new AuthApiError(
    knownCode,
    validationMessage ?? data?.message ?? data?.title ?? 'Không thể hoàn tất yêu cầu xác thực.',
  );
}

function readMockPasswordResetEmails(): StoredMockPasswordResetEmail[] {
  try {
    const raw = window.sessionStorage.getItem(mockPasswordResetEmailsKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as StoredMockPasswordResetEmail[] : [];
  } catch {
    return [];
  }
}

function writeMockPasswordResetEmails(messages: StoredMockPasswordResetEmail[]) {
  try {
    window.sessionStorage.setItem(mockPasswordResetEmailsKey, JSON.stringify(messages));
  } catch {
    // Browser storage can be unavailable in preview contexts.
  }
}

export async function requestPasswordReset(email: string): Promise<PasswordResetRequestResult> {
  const normalized = normalizeEmail(email);
  const emailError = validateEmail(normalized);
  if (emailError) {
    throw new AuthApiError('VALIDATION_FAILED', emailError);
  }

  if (authMode === 'mock') {
    const now = Date.now();
    const hasMockAccount = mockAccounts.some((account) => account.email === normalized)
      || readMockRegisteredAccounts().some((account) => account.email === normalized);
    if (!hasMockAccount) {
      return { message: 'Nếu email tồn tại, mã OTP đặt lại mật khẩu đã được gửi.' };
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(now + 5 * 60 * 1000).toISOString();
    const resendAvailableAt = new Date(now + VERIFICATION_RESEND_COOLDOWN_MS).toISOString();
    const messages = readMockPasswordResetEmails().filter((message) => message.email !== normalized);
    messages.push({
      id: createOpaqueValue('reset-email'),
      email: normalized,
      token: otp,
      sentAt: new Date(now).toISOString(),
      expiresAt,
      otp,
    });
    writeMockPasswordResetEmails(messages);
    writePendingPasswordResetContext(pendingPasswordResetContext(normalized, expiresAt, resendAvailableAt));
    return {
      message: 'Nếu email tồn tại, mã OTP đặt lại mật khẩu đã được gửi.',
      otpExpiresInMinutes: 5,
      otpExpiresAt: expiresAt,
      resendAvailableAt,
    };
  }

  try {
    const response = await apiClient.post<BackendForgotPasswordResponse>('/api/auth/forgot-password', {
      email: normalized,
    });
    writePendingPasswordResetContext(pendingPasswordResetContext(
      normalized,
      response.data.otpExpiresAt,
      response.data.resendAvailableAt,
    ));
    return {
      message: 'Nếu email tồn tại, mã OTP đặt lại mật khẩu đã được gửi.',
      otpExpiresInMinutes: response.data.otpExpiresInMinutes,
      otpExpiresAt: response.data.otpExpiresAt,
      resendAvailableAt: response.data.resendAvailableAt,
    };
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function resetPasswordWithOtp(otp: string, newPassword: string): Promise<ResetPasswordResult> {
  const normalizedOtp = otp.trim();
  if (!normalizedOtp) {
    throw new AuthApiError('INVALID_RESET_TOKEN', 'Mã OTP đặt lại mật khẩu là bắt buộc.');
  }

  const pwdError = validatePassword(newPassword);
  if (pwdError) {
    throw new AuthApiError('VALIDATION_FAILED', pwdError);
  }

  if (authMode === 'mock') {
    const messages = readMockPasswordResetEmails();
    const message = messages.find((candidate) => candidate.token === normalizedOtp);
    if (!message || message.usedAt || Date.parse(message.expiresAt) <= Date.now()) {
      throw new AuthApiError('INVALID_RESET_TOKEN', 'Mã OTP đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.');
    }
    message.usedAt = new Date().toISOString();

    const registeredAccounts = readMockRegisteredAccounts();
    const registeredAccount = registeredAccounts.find((account) => account.email === message.email);
    if (registeredAccount) {
      registeredAccount.passwordSalt = createOpaqueValue('salt');
      registeredAccount.passwordVerifier = await createPasswordVerifier(newPassword, registeredAccount.passwordSalt);
      writeMockRegisteredAccounts(registeredAccounts);
    } else {
      await setMockPasswordOverride(message.email, newPassword);
    }

    writeMockPasswordResetEmails(messages);
    clearPendingPasswordResetContext();
    return {
      message: 'Đặt lại mật khẩu thành công.',
    };
  }

  try {
    await apiClient.post('/api/auth/reset-password', {
      otp: normalizedOtp,
      newPassword,
    });
    clearPendingPasswordResetContext();
    return { message: 'Đặt lại mật khẩu thành công.' };
  } catch (error) {
    if ((error as { response?: { status?: number } }).response?.status === 400) {
      throw new AuthApiError('INVALID_RESET_TOKEN', 'Mã OTP đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.');
    }
    throw toAuthError(error);
  }
}

export const resetPasswordWithToken = resetPasswordWithOtp;

export function getMockPasswordResetEmails(): MockPasswordResetEmail[] {
  if (authMode !== 'mock') return [];
  return readMockPasswordResetEmails()
    .filter((message) => !message.usedAt && Date.parse(message.expiresAt) > Date.now())
    .map((message) => ({
      id: message.id,
      email: message.email,
      sentAt: message.sentAt,
      expiresAt: message.expiresAt,
      otp: message.otp,
    }))
    .sort((left, right) => Date.parse(right.sentAt) - Date.parse(left.sentAt));
}

export async function getCurrentSession(): Promise<SessionUser | null> {
  if (authMode === 'mock') {
    return readMockSession();
  }

  if (!readAuthTokens()) return null;

  try {
    const response = await apiClient.get<{
      userId: string;
      fullName: string;
      email: string;
      roleName: string;
      avatarUrl?: string | null;
    }>('/api/users/me');
    return mapProfileToSessionUser(response.data);
  } catch (error) {
    const status = (error as { response?: { status?: number } })?.response?.status;
    if (status === 401) {
      clearAuthTokens();
      return null;
    }
    throw toAuthError(error);
  }
}

export async function login(input: LoginInput): Promise<SessionUser> {
  const normalizedEmail = normalizeEmail(input.email);
  if (authMode === 'mock') {
    const account = mockAccounts.find((candidate) => candidate.email === normalizedEmail);
    const overrideMatches = account ? await verifyMockPasswordOverride(account.email, input.password) : undefined;
    if (!account || (overrideMatches === undefined ? account.password !== input.password : !overrideMatches)) {
      const registeredAccount = readMockRegisteredAccounts()
        .find((candidate) => candidate.email === normalizedEmail);
      if (!registeredAccount) {
        throw new AuthApiError('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác.');
      }

      const verifier = await createPasswordVerifier(input.password, registeredAccount.passwordSalt);
      if (verifier !== registeredAccount.passwordVerifier) {
        throw new AuthApiError('INVALID_CREDENTIALS', 'Email hoặc mật khẩu không chính xác.');
      }
      if (!registeredAccount.verifiedAt) {
        const context = pendingContext(registeredAccount.email, registeredAccount.resendAvailableAt);
        writePendingVerificationContext(context);
        throw new AuthApiError('ACCOUNT_UNVERIFIED', 'Tài khoản chưa xác minh email.');
      }

      const registeredUser = toRegisteredSessionUser(registeredAccount);
      writeMockSession(registeredUser);
      return registeredUser;
    }

    const user = toSessionUser(account);
    writeMockSession(user);
    return user;
  }

  try {
    const response = await apiClient.post<AuthResponse>('/api/auth/login', {
      ...input,
      email: normalizedEmail,
    });
    return storeAuthResponse(response.data);
  } catch (error) {
    const authError = toAuthError(error);
    if (authError.code === 'ACCOUNT_UNVERIFIED') {
      writePendingVerificationContext(pendingContext(normalizedEmail, new Date().toISOString()));
    }
    throw authError;
  }
}

export async function register(input: RegisterInput): Promise<RegisterResult> {
  const normalizedInput = normalizeRegisterInput(input);
  const validationError = validateRegisterInput(normalizedInput);
  if (validationError) {
    throw new AuthApiError('VALIDATION_FAILED', validationError);
  }

  if (authMode === 'mock') {
    if (mockAccounts.some((account) => account.email === normalizedInput.email)) {
      throw new AuthApiError('EMAIL_ALREADY_REGISTERED', 'Email này đã được đăng ký.');
    }

    const accounts = readMockRegisteredAccounts();
    const existingAccount = accounts.find((account) => account.email === normalizedInput.email);
    if (existingAccount?.verifiedAt) {
      throw new AuthApiError('EMAIL_ALREADY_REGISTERED', 'Email này đã được đăng ký.');
    }
    if (existingAccount) {
      const activeToken = currentActiveToken(existingAccount);
      const result: RegisterResult = {
        status: 'pending_verification',
        email: existingAccount.email,
        resendAvailableAt: existingAccount.resendAvailableAt,
        emailVerificationExpiresAt: activeToken?.expiresAt,
      };
      writePendingVerificationContext(pendingContext(
        result.email,
        result.resendAvailableAt,
        result.emailVerificationExpiresAt,
      ));
      return result;
    }

    const now = Date.now();
    const salt = createOpaqueValue('salt');
    const account: MockRegisteredAccount = {
      id: createOpaqueValue(`mock-${normalizedInput.role}`),
      fullName: normalizedInput.fullName,
      email: normalizedInput.email,
      role: normalizedInput.role,
      passwordSalt: salt,
      passwordVerifier: await createPasswordVerifier(normalizedInput.password, salt),
      registeredAt: new Date(now).toISOString(),
      resendAvailableAt: new Date(now + VERIFICATION_RESEND_COOLDOWN_MS).toISOString(),
      resendAttempts: [],
      tokens: [createMockEmailToken(now)],
    };
    accounts.push(account);
    writeMockRegisteredAccounts(accounts);

    const result: RegisterResult = {
      status: 'pending_verification',
      email: account.email,
      resendAvailableAt: account.resendAvailableAt,
      emailVerificationExpiresAt: account.tokens[0].expiresAt,
    };
    writePendingVerificationContext(pendingContext(result.email, result.resendAvailableAt, result.emailVerificationExpiresAt));
    return result;
  }

  try {
    const response = await apiClient.post<BackendRegisterResponse>('/api/auth/register', {
      fullName: normalizedInput.fullName,
      email: normalizedInput.email,
      password: normalizedInput.password,
      role: normalizedInput.role === 'teacher' ? 'Teacher' : 'Student',
    });
    const email = normalizeEmail(response.data.email);
    const result: RegisterResult = {
      status: 'pending_verification',
      email,
      resendAvailableAt: response.data.resendAvailableAt,
      emailVerificationExpiresAt: response.data.emailVerificationExpiresAt,
    };
    writePendingVerificationContext(pendingContext(email, result.resendAvailableAt, result.emailVerificationExpiresAt));
    return result;
  } catch (error) {
    throw toAuthError(error);
  }
}

export function getPendingVerificationContext(): PendingVerificationContext | null {
  try {
    const value = window.sessionStorage.getItem(pendingVerificationKey);
    if (!value) return null;
    const parsed = JSON.parse(value) as Partial<PendingVerificationContext>;
    if (typeof parsed.email !== 'string' || validateEmail(parsed.email)) return null;
    if (typeof parsed.resendAvailableAt !== 'string' || Number.isNaN(Date.parse(parsed.resendAvailableAt))) {
      return null;
    }
    const emailVerificationExpiresAt = typeof parsed.emailVerificationExpiresAt === 'string'
      && !Number.isNaN(Date.parse(parsed.emailVerificationExpiresAt))
      ? parsed.emailVerificationExpiresAt
      : undefined;
    return pendingContext(
      parsed.email,
      parsed.resendAvailableAt,
      emailVerificationExpiresAt,
      typeof parsed.deliveryWarning === 'string' ? parsed.deliveryWarning : undefined,
    );
  } catch {
    return null;
  }
}

export function clearPendingVerificationContext() {
  writePendingVerificationContext(null);
}

export function getPendingPasswordResetContext(): PendingPasswordResetContext | null {
  try {
    const value = window.sessionStorage.getItem(pendingPasswordResetKey);
    if (!value) return null;
    const parsed = JSON.parse(value) as Partial<PendingPasswordResetContext>;
    if (typeof parsed.email !== 'string' || validateEmail(parsed.email)) return null;
    if (typeof parsed.otpExpiresAt !== 'string' || Number.isNaN(Date.parse(parsed.otpExpiresAt))) return null;
    const resendAvailableAt = typeof parsed.resendAvailableAt === 'string'
      && !Number.isNaN(Date.parse(parsed.resendAvailableAt))
      ? parsed.resendAvailableAt
      : undefined;
    return pendingPasswordResetContext(parsed.email, parsed.otpExpiresAt, resendAvailableAt);
  } catch {
    return null;
  }
}

export function clearPendingPasswordResetContext() {
  writePendingPasswordResetContext(null);
}

export function maskEmail(email: string) {
  const normalized = normalizeEmail(email);
  const [local, domain] = normalized.split('@');
  if (!local || !domain) return normalized;
  const visibleLength = local.length <= 2 ? 1 : 2;
  return `${local.slice(0, visibleLength)}${'*'.repeat(Math.max(3, local.length - visibleLength))}@${domain}`;
}

export async function resendVerificationEmail(
  input: ResendVerificationInput,
): Promise<ResendVerificationResult> {
  const email = normalizeEmail(input.email);
  const emailError = validateEmail(email);
  if (emailError) {
    throw new AuthApiError('VALIDATION_FAILED', emailError);
  }

  if (authMode === 'mock') {
    const now = Date.now();
    const accounts = readMockRegisteredAccounts();
    const account = accounts.find((candidate) => candidate.email === email && !candidate.verifiedAt);

    // Keep this response neutral so the resend form cannot enumerate registered emails.
    if (!account) {
      const result: ResendVerificationResult = {
        status: 'sent',
        email,
        resendAvailableAt: new Date(now + VERIFICATION_RESEND_COOLDOWN_MS).toISOString(),
        tokenExpiresInMinutes: 60,
        tokenExpiresAt: new Date(now + EMAIL_VERIFICATION_TTL_MS).toISOString(),
      };
      writePendingVerificationContext(pendingContext(result.email, result.resendAvailableAt, result.tokenExpiresAt));
      return result;
    }

    if (Date.parse(account.resendAvailableAt) > now) {
      throw new AuthApiError(
        'VERIFICATION_RESEND_COOLDOWN',
        'Vui lòng chờ hết thời gian đếm ngược trước khi gửi lại email.',
      );
    }

    const recentAttempts = account.resendAttempts.filter(
      (attempt) => Date.parse(attempt) > now - verificationResendWindowMs,
    );
    if (recentAttempts.length >= verificationResendLimit) {
      throw new AuthApiError('RATE_LIMITED', 'Bạn đã gửi lại email quá nhiều lần. Vui lòng thử lại sau một giờ.');
    }

    const activeToken = currentActiveToken(account);
    if (activeToken) activeToken.status = 'replaced';
    const newToken = createMockEmailToken(now);
    account.tokens.push(newToken);
    account.resendAttempts = [...recentAttempts, new Date(now).toISOString()];
    account.resendAvailableAt = new Date(now + VERIFICATION_RESEND_COOLDOWN_MS).toISOString();
    writeMockRegisteredAccounts(accounts);

    const result: ResendVerificationResult = {
      status: 'sent',
      email: account.email,
      resendAvailableAt: account.resendAvailableAt,
      tokenExpiresInMinutes: 60,
      tokenExpiresAt: newToken.expiresAt,
    };
    writePendingVerificationContext(pendingContext(result.email, result.resendAvailableAt, result.tokenExpiresAt));
    return result;
  }

  try {
    const response = await apiClient.post<BackendEmailVerificationResponse>('/api/auth/email-verification', { email });
    const result: ResendVerificationResult = {
      status: 'sent',
      email,
      resendAvailableAt: response.data.resendAvailableAt,
      tokenExpiresInMinutes: response.data.tokenExpiresInMinutes,
      tokenExpiresAt: response.data.tokenExpiresAt,
    };
    writePendingVerificationContext(pendingContext(result.email, result.resendAvailableAt, result.tokenExpiresAt));
    return result;
  } catch (error) {
    throw toAuthError(error);
  }
}

export async function verifyEmail(input: VerifyEmailInput): Promise<VerifyEmailResult> {
  if (!input.token) {
    throw new AuthApiError('EMAIL_VERIFICATION_INVALID', 'Link xác minh không hợp lệ hoặc bị thiếu token.');
  }

  if (authMode === 'mock') {
    const accounts = readMockRegisteredAccounts();
    const account = accounts.find((candidate) => candidate.tokens.some((token) => token.value === input.token));
    const token = account?.tokens.find((candidate) => candidate.value === input.token);

    if (!account || !token) {
      throw new AuthApiError('EMAIL_VERIFICATION_INVALID', 'Link xác minh không hợp lệ.');
    }
    if (token.status === 'used') {
      throw new AuthApiError('EMAIL_VERIFICATION_USED', 'Link xác minh này đã được sử dụng.');
    }
    if (token.status === 'replaced') {
      throw new AuthApiError('EMAIL_VERIFICATION_REPLACED', 'Link này đã được thay thế bởi email xác minh mới hơn.');
    }
    if (Date.parse(token.expiresAt) <= Date.now()) {
      throw new AuthApiError('EMAIL_VERIFICATION_EXPIRED', 'Link xác minh đã hết hạn.');
    }

    token.status = 'used';
    account.verifiedAt = new Date().toISOString();
    writeMockRegisteredAccounts(accounts);
    const user = toRegisteredSessionUser(account);
    clearPendingVerificationContext();
    return { status: 'verified', user };
  }

  try {
    await apiClient.post('/api/auth/verify-email', input);
    clearPendingVerificationContext();
    return { status: 'verified' };
  } catch (error) {
    if ((error as { response?: { status?: number } }).response?.status === 400) {
      throw new AuthApiError('EMAIL_VERIFICATION_INVALID', 'Link xác minh không hợp lệ hoặc đã hết hạn.');
    }
    throw toAuthError(error);
  }
}

export function getMockVerificationEmails(): MockVerificationEmail[] {
  if (authMode !== 'mock') return [];
  return readMockRegisteredAccounts()
    .filter((account) => !account.verifiedAt)
    .flatMap((account) => {
      const token = currentActiveToken(account);
      if (!token) return [];
      return [{
        id: `${account.id}-${token.sentAt}`,
        email: account.email,
        fullName: account.fullName,
        sentAt: token.sentAt,
        expiresAt: token.expiresAt,
        verificationUrl: `/verify-email?token=${encodeURIComponent(token.value)}`,
      }];
    })
    .sort((left, right) => Date.parse(right.sentAt) - Date.parse(left.sentAt));
}

export async function logout(): Promise<void> {
  if (authMode === 'mock') {
    writeMockSession(null);
    return;
  }

  const refreshToken = readAuthTokens()?.refreshToken;
  try {
    if (refreshToken) await apiClient.post('/api/auth/logout', { refreshToken });
  } finally {
    clearAuthTokens();
  }
}

function mapGoogleRole(role: RegistrationRole | undefined) {
  return role === 'teacher' ? 'Teacher' : role === 'student' ? 'Student' : undefined;
}

export async function loginWithGoogle(input: GoogleLoginInput): Promise<SessionUser> {
  const idToken = input.idToken.trim();
  if (!idToken) {
    throw new AuthApiError('OAUTH_FAILED', 'Google không trả về ID token hợp lệ.');
  }
  try {
    const response = await apiClient.post<AuthResponse>('/api/auth/google', {
      idToken,
      role: mapGoogleRole(input.role),
    });
    return storeAuthResponse(response.data);
  } catch (error) {
    throw toAuthError(error);
  }
}

export function loginWithGoogleIdToken(idToken: string): Promise<SessionUser> {
  return loginWithGoogle({ idToken });
}

export function startGoogleAuth(input: GoogleOAuthStartInput) {
  if (input.intent === 'register' && (!input.role || input.termsAccepted !== true)) {
    throw new AuthApiError(
      'OAUTH_FAILED',
      'Hãy chọn vai trò và đồng ý Điều khoản sử dụng trước khi đăng ký với Google.',
    );
  }

  const request: GoogleOAuthRequestPayload = {
    intent: input.intent,
    role: input.role,
    termsAccepted: input.intent === 'register' ? true : undefined,
    returnUrl: `${window.location.origin}/auth/callback`,
    returnTo: isSafeReturnTo(input.returnTo) ? input.returnTo : undefined,
  };
  writeOAuthRequest(request);

  if (authMode !== 'mock') {
    throw new AuthApiError('OAUTH_FAILED', 'Google API mode phải được khởi tạo bằng Google Identity Services.');
  }
  window.location.assign('/auth/google/mock');
}

export function getPendingGoogleOAuthRequest(): GoogleOAuthRequestPayload | null {
  try {
    const value = window.sessionStorage.getItem(oauthRequestKey);
    if (!value) return null;
    const parsed = JSON.parse(value) as Partial<GoogleOAuthRequestPayload>;
    if (!isOAuthIntent(parsed.intent) || parsed.returnUrl !== `${window.location.origin}/auth/callback`) return null;
    if (parsed.role !== undefined && parsed.role !== 'teacher' && parsed.role !== 'student') return null;
    if (parsed.returnTo !== undefined && !isSafeReturnTo(parsed.returnTo)) return null;
    if (parsed.intent === 'register' && (!parsed.role || parsed.termsAccepted !== true)) return null;
    return {
      intent: parsed.intent,
      role: parsed.role,
      termsAccepted: parsed.termsAccepted,
      returnUrl: parsed.returnUrl,
      returnTo: parsed.returnTo,
    };
  } catch {
    return null;
  }
}

export function clearPendingGoogleOAuthRequest() {
  writeOAuthRequest(null);
}

export function getMockGoogleAccounts(intent: OAuthIntent): MockGoogleAccount[] {
  const accounts = intent === 'login' ? mockGoogleLoginAccounts : mockGoogleRegisterAccounts;
  return accounts.map((account) => ({ ...account }));
}

export function previewMockGoogleOAuthResult(
  request: GoogleOAuthRequestPayload,
  accountId: string,
): MockGoogleOAuthResult {
  const account = getMockGoogleAccounts(request.intent).find((candidate) => candidate.id === accountId);
  if (!account) {
    throw new AuthApiError('OAUTH_FAILED', 'Tài khoản Google mock không tồn tại.');
  }

  const role = request.intent === 'register' ? request.role : account.existingRole;
  if (!isUserRole(role)) {
    throw new AuthApiError('OAUTH_FAILED', 'Không xác định được vai trò cho tài khoản Google mock.');
  }

  return {
    provider: 'google',
    intent: request.intent,
    isNewAccount: request.intent === 'register',
    account,
    user: {
      id: `mock-google-${account.id}`,
      fullName: account.fullName,
      email: account.email,
      role,
      avatarUrl: account.avatarUrl,
    },
  };
}

export async function completeMockGoogleLogin(
  accountId: string,
  request = getPendingGoogleOAuthRequest(),
): Promise<SessionUser> {
  if (!request) {
    throw new AuthApiError('OAUTH_FAILED', 'Phiên Google OAuth mock không còn hợp lệ.');
  }
  const result = previewMockGoogleOAuthResult(request, accountId);
  writeMockSession(result.user);
  return result.user;
}

export function oauthBackPath(request = getPendingGoogleOAuthRequest()) {
  return request?.intent === 'register' ? '/register' : '/login';
}

export function isMockAuthMode() {
  return authMode === 'mock';
}
