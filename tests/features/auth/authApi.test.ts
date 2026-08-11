import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  completeMockGoogleLogin,
  getCurrentSession,
  getMockVerificationEmails,
  getMockGoogleAccounts,
  getMockPasswordResetEmails,
  getPendingGoogleOAuthRequest,
  getPendingVerificationContext,
  isSafeReturnTo,
  login,
  logout,
  previewMockGoogleOAuthResult,
  requestPasswordReset,
  register,
  resendVerificationEmail,
  resetPasswordWithOtp,
  verifyEmail,
  EMAIL_VERIFICATION_TTL_MS,
  VERIFICATION_RESEND_COOLDOWN_MS,
} from '../../../src/features/auth/services/authApi';
import type { GoogleOAuthRequestPayload } from '../../../src/features/auth/types';

function oauthRequest(overrides: Partial<GoogleOAuthRequestPayload> = {}): GoogleOAuthRequestPayload {
  return {
    intent: 'login',
    returnUrl: `${window.location.origin}/auth/callback`,
    ...overrides,
  };
}

const manualRegistration = {
  role: 'student' as const,
  fullName: 'Học sinh mới',
  email: 'new.student@example.com',
  password: 'Password1!',
  termsAccepted: true,
};

function latestVerificationToken() {
  const message = getMockVerificationEmails()[0];
  return new URL(message.verificationUrl, window.location.origin).searchParams.get('token') ?? '';
}

describe('mock auth adapter', () => {
  afterEach(() => vi.useRealTimers());
  it('creates and clears a mock session for valid credentials', async () => {
    const user = await login({ email: 'teacher@example.com', password: 'Password1!' });
    expect(user.role).toBe('teacher');
    expect((await getCurrentSession())?.email).toBe('teacher@example.com');

    await logout();
    await expect(getCurrentSession()).resolves.toBeNull();
  });

  it('rejects invalid credentials without creating a session', async () => {
    await expect(login({ email: 'teacher@example.com', password: 'wrong' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    await expect(getCurrentSession()).resolves.toBeNull();
  });

  it('keeps email/password registration pending verification and rejects duplicate email', async () => {
    await expect(register(manualRegistration)).resolves.toMatchObject({
      status: 'pending_verification',
      email: 'new.student@example.com',
      resendAvailableAt: expect.any(String),
    });

    await expect(register({
      role: 'teacher',
      fullName: 'Giáo viên Demo',
      email: 'teacher@example.com',
      password: 'Password1!',
      termsAccepted: true,
    })).rejects.toMatchObject({ code: 'EMAIL_ALREADY_REGISTERED' });
  });

  it('previews Teacher, Student and Admin sessions for Google login', () => {
    const accounts = getMockGoogleAccounts('login');
    expect(accounts.map((account) => account.existingRole)).toEqual(['teacher', 'student', 'admin']);

    for (const account of accounts) {
      const result = previewMockGoogleOAuthResult(oauthRequest(), account.id);
      expect(result.provider).toBe('google');
      expect(result.user.role).toBe(account.existingRole);
      expect(JSON.stringify(result)).not.toMatch(/password|token/i);
    }
  });

  it('uses the role selected on Register for a new Google account', async () => {
    const request = oauthRequest({ intent: 'register', role: 'teacher', termsAccepted: true });
    const account = getMockGoogleAccounts('register')[0];
    const preview = previewMockGoogleOAuthResult(request, account.id);
    expect(preview.isNewAccount).toBe(true);
    expect(preview.user.role).toBe('teacher');

    await expect(completeMockGoogleLogin(account.id, request)).resolves.toMatchObject({ role: 'teacher' });
    await expect(getCurrentSession()).resolves.toMatchObject({ role: 'teacher', email: account.email });
  });

  it('rejects a missing mock account and malformed OAuth state', () => {
    expect(() => previewMockGoogleOAuthResult(oauthRequest(), 'missing-account')).toThrow(
      'Tài khoản Google mock không tồn tại.',
    );

    window.sessionStorage.setItem('tuteclass.oauth.request', JSON.stringify({
      intent: 'register',
      role: 'teacher',
      termsAccepted: false,
      returnUrl: `${window.location.origin}/auth/callback`,
    }));
    expect(getPendingGoogleOAuthRequest()).toBeNull();
  });

  it('accepts only local return paths', () => {
    expect(isSafeReturnTo('/teacher/profile?tab=security')).toBe(true);
    expect(isSafeReturnTo('//evil.example/path')).toBe(false);
    expect(isSafeReturnTo('https://evil.example/path')).toBe(false);

  });

  it('keeps manual registration pending without a session and blocks login until verification', async () => {
    await register(manualRegistration);

    await expect(getCurrentSession()).resolves.toBeNull();
    expect(getPendingVerificationContext()).toMatchObject({ email: manualRegistration.email });
    expect(getMockVerificationEmails()).toHaveLength(1);
    await expect(login({ email: manualRegistration.email, password: 'wrong' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    await expect(login({ email: manualRegistration.email, password: manualRegistration.password }))
      .rejects.toMatchObject({ code: 'ACCOUNT_UNVERIFIED' });

    const storedValues = Array.from({ length: window.sessionStorage.length }, (_, index) => {
      const key = window.sessionStorage.key(index);
      return key ? window.sessionStorage.getItem(key) : '';
    }).join('');
    expect(storedValues).not.toContain(manualRegistration.password);
  });

  it('verifies a one-time token without creating a session and rejects token reuse', async () => {
    await register(manualRegistration);
    const token = latestVerificationToken();

    await expect(verifyEmail({ token })).resolves.toMatchObject({
      status: 'verified',
      user: { role: 'student', email: manualRegistration.email },
    });
    await expect(getCurrentSession()).resolves.toBeNull();
    expect(getPendingVerificationContext()).toBeNull();
    await expect(verifyEmail({ token })).rejects.toMatchObject({ code: 'EMAIL_VERIFICATION_USED' });

    await expect(login({ email: 'NEW.STUDENT@EXAMPLE.COM', password: manualRegistration.password }))
      .resolves.toMatchObject({ role: 'student', email: manualRegistration.email });
  });

  it('returns the same pending account for duplicate case-insensitive registration', async () => {
    const first = await register(manualRegistration);
    const second = await register({ ...manualRegistration, email: 'NEW.STUDENT@EXAMPLE.COM' });
    expect(second).toEqual(first);
    expect(getMockVerificationEmails()).toHaveLength(1);
  });

  it('replaces the old token after cooldown and keeps only the newest mock email active', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-10T00:00:00.000Z'));
    await register(manualRegistration);
    const oldToken = latestVerificationToken();

    vi.advanceTimersByTime(VERIFICATION_RESEND_COOLDOWN_MS + 1);
    await resendVerificationEmail({ email: manualRegistration.email });
    const newToken = latestVerificationToken();
    expect(newToken).not.toBe(oldToken);
    expect(getMockVerificationEmails()).toHaveLength(1);
    await expect(verifyEmail({ token: oldToken })).rejects.toMatchObject({
      code: 'EMAIL_VERIFICATION_REPLACED',
    });
    await expect(verifyEmail({ token: newToken })).resolves.toMatchObject({ status: 'verified' });
  });

  it('rejects expired verification tokens', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-10T00:00:00.000Z'));
    await register(manualRegistration);
    const token = latestVerificationToken();
    vi.advanceTimersByTime(EMAIL_VERIFICATION_TTL_MS + 1);
    await expect(verifyEmail({ token })).rejects.toMatchObject({ code: 'EMAIL_VERIFICATION_EXPIRED' });
  });

  it('enforces resend cooldown and a maximum of five resends per hour', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-10T00:00:00.000Z'));
    await register(manualRegistration);

    await expect(resendVerificationEmail({ email: manualRegistration.email })).rejects.toMatchObject({
      code: 'VERIFICATION_RESEND_COOLDOWN',
    });
    for (let attempt = 0; attempt < 5; attempt += 1) {
      vi.advanceTimersByTime(VERIFICATION_RESEND_COOLDOWN_MS + 1);
      await resendVerificationEmail({ email: manualRegistration.email });
    }
    vi.advanceTimersByTime(VERIFICATION_RESEND_COOLDOWN_MS + 1);
    await expect(resendVerificationEmail({ email: manualRegistration.email })).rejects.toMatchObject({
      code: 'RATE_LIMITED',
    });
  });

  it('rejects runtime-tampered role and terms before calling any adapter', async () => {
    await expect(register({ ...manualRegistration, role: 'admin' as 'student' })).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
    });
    await expect(register({ ...manualRegistration, termsAccepted: false })).rejects.toMatchObject({
      code: 'VALIDATION_FAILED',
    });
  });

  it('mô phỏng quên mật khẩu bằng OTP', async () => {
    await requestPasswordReset('student@example.com');
    const message = getMockPasswordResetEmails()[0];
    expect(message.otp).toMatch(/^\d{6}$/);
    expect(message).not.toHaveProperty('password');
    expect(message).not.toHaveProperty('resetUrl');

    await expect(resetPasswordWithOtp(message.otp, 'NewPassword1!')).resolves.toMatchObject({
      message: 'Đặt lại mật khẩu thành công.',
    });
    await expect(login({ email: 'student@example.com', password: 'Password1!' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    await expect(login({ email: 'student@example.com', password: 'NewPassword1!' })).resolves.toMatchObject({
      email: 'student@example.com',
    });
    await expect(resetPasswordWithOtp(message.otp, 'NewPassword1!')).rejects.toMatchObject({
      code: 'INVALID_RESET_TOKEN',
    });
  });

  it('mô phỏng reset mật khẩu cho tài khoản đã đăng ký', async () => {
    await register(manualRegistration);
    const verificationToken = new URL(
      getMockVerificationEmails()[0].verificationUrl,
      window.location.origin,
    ).searchParams.get('token') ?? '';
    await verifyEmail({ token: verificationToken });

    await requestPasswordReset(manualRegistration.email);
    await resetPasswordWithOtp(getMockPasswordResetEmails()[0].otp, 'NewPassword1!');

    await expect(login({ email: manualRegistration.email, password: manualRegistration.password }))
      .rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    await expect(login({ email: manualRegistration.email, password: 'NewPassword1!' }))
      .resolves.toMatchObject({ email: manualRegistration.email });
  });
});
