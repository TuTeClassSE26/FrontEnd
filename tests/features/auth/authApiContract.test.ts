import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '../../mocks/server';

const authResponse = {
  accessToken: 'access-token-test',
  refreshToken: 'refresh-token-test',
  accessTokenExpiresAt: '2026-08-11T12:00:00.000Z',
  refreshTokenExpiresAt: '2026-08-18T12:00:00.000Z',
  user: {
    userId: '11111111-1111-1111-1111-111111111111',
    fullName: 'Nguyễn Minh An',
    email: 'minh.an@example.com',
    roleName: 'Teacher',
  },
};

async function loadApiMode() {
  vi.resetModules();
  vi.stubEnv('VITE_AUTH_MODE', 'api');
  const authApi = await import('../../../src/features/auth/services/authApi');
  const tokenStorage = await import('../../../src/shared/services/authTokenStorage');
  return { authApi, tokenStorage };
}

describe('Auth API contract với Backend thật', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('đăng nhập, ánh xạ role và lưu cặp JWT trong sessionStorage', async () => {
    let requestBody: unknown;
    server.use(http.post('http://localhost:8080/api/auth/login', async ({ request }) => {
      requestBody = await request.json();
      return HttpResponse.json(authResponse);
    }));
    const { authApi, tokenStorage } = await loadApiMode();

    await expect(authApi.login({ email: ' MINH.AN@EXAMPLE.COM ', password: 'Password1!' }))
      .resolves.toMatchObject({ id: authResponse.user.userId, role: 'teacher' });
    expect(requestBody).toEqual({ email: 'minh.an@example.com', password: 'Password1!' });
    expect(tokenStorage.readAuthTokens()).toMatchObject({
      accessToken: authResponse.accessToken,
      refreshToken: authResponse.refreshToken,
    });
  });

  it('đăng ký chỉ gửi DTO của BE rồi yêu cầu email xác minh', async () => {
    const requests: Array<{ path: string; body: unknown }> = [];
    server.use(
      http.post('http://localhost:8080/api/auth/register', async ({ request }) => {
        requests.push({ path: '/api/auth/register', body: await request.json() });
        return HttpResponse.json({
          userId: authResponse.user.userId,
          fullName: authResponse.user.fullName,
          email: authResponse.user.email,
          roleName: 'Teacher',
          createdAt: '2026-08-11T10:00:00.000Z',
        }, { status: 201 });
      }),
      http.post('http://localhost:8080/api/auth/email-verification', async ({ request }) => {
        requests.push({ path: '/api/auth/email-verification', body: await request.json() });
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { authApi, tokenStorage } = await loadApiMode();

    await expect(authApi.register({
      role: 'teacher',
      fullName: 'Nguyễn Minh An',
      email: 'minh.an@example.com',
      password: 'Password1!',
      termsAccepted: true,
    })).resolves.toMatchObject({ status: 'pending_verification', email: authResponse.user.email });

    expect(requests).toEqual([
      {
        path: '/api/auth/register',
        body: {
          fullName: 'Nguyễn Minh An',
          email: 'minh.an@example.com',
          password: 'Password1!',
          role: 'Teacher',
        },
      },
      { path: '/api/auth/email-verification', body: { email: 'minh.an@example.com' } },
    ]);
    expect(tokenStorage.readAuthTokens()).toBeNull();
  });

  it('vẫn giữ trạng thái pending nếu tài khoản đã tạo nhưng gửi email thất bại', async () => {
    server.use(
      http.post('http://localhost:8080/api/auth/register', () => HttpResponse.json({
        userId: authResponse.user.userId,
        fullName: authResponse.user.fullName,
        email: authResponse.user.email,
        roleName: 'Student',
        createdAt: '2026-08-11T10:00:00.000Z',
      }, { status: 201 })),
      http.post('http://localhost:8080/api/auth/email-verification', () => HttpResponse.json({
        status: 503,
        title: 'Email service unavailable',
      }, { status: 503 })),
    );
    const { authApi } = await loadApiMode();

    await expect(authApi.register({
      role: 'student',
      fullName: authResponse.user.fullName,
      email: authResponse.user.email,
      password: 'Password1!',
      termsAccepted: true,
    })).resolves.toMatchObject({
      status: 'pending_verification',
      deliveryWarning: expect.stringContaining('Tài khoản đã được tạo'),
    });
  });

  it('verify nhận 204 và không tạo session', async () => {
    let requestBody: unknown;
    server.use(http.post('http://localhost:8080/api/auth/verify-email', async ({ request }) => {
      requestBody = await request.json();
      return new HttpResponse(null, { status: 204 });
    }));
    const { authApi, tokenStorage } = await loadApiMode();

    await expect(authApi.verifyEmail({ token: 'opaque-test-token' })).resolves.toEqual({ status: 'verified' });
    expect(requestBody).toEqual({ token: 'opaque-test-token' });
    expect(tokenStorage.readAuthTokens()).toBeNull();
  });

  it('gửi lại email dùng đúng endpoint email-verification và countdown cục bộ', async () => {
    let requestBody: unknown;
    server.use(http.post('http://localhost:8080/api/auth/email-verification', async ({ request }) => {
      requestBody = await request.json();
      return new HttpResponse(null, { status: 204 });
    }));
    const { authApi } = await loadApiMode();

    await expect(authApi.resendVerificationEmail({ email: ' MINH.AN@EXAMPLE.COM ' }))
      .resolves.toMatchObject({ status: 'sent', email: 'minh.an@example.com' });
    expect(requestBody).toEqual({ email: 'minh.an@example.com' });
  });

  it('quên và đặt lại mật khẩu dùng link token, không dùng OTP', async () => {
    const requests: Array<{ path: string; body: unknown }> = [];
    server.use(
      http.post('http://localhost:8080/api/auth/forgot-password', async ({ request }) => {
        requests.push({ path: '/api/auth/forgot-password', body: await request.json() });
        return new HttpResponse(null, { status: 204 });
      }),
      http.post('http://localhost:8080/api/auth/reset-password', async ({ request }) => {
        requests.push({ path: '/api/auth/reset-password', body: await request.json() });
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { authApi } = await loadApiMode();

    await authApi.requestPasswordReset('minh.an@example.com');
    await authApi.resetPasswordWithToken('opaque-reset-token', 'NewPassword1!');
    expect(requests).toEqual([
      { path: '/api/auth/forgot-password', body: { email: 'minh.an@example.com' } },
      { path: '/api/auth/reset-password', body: { token: 'opaque-reset-token', newPassword: 'NewPassword1!' } },
    ]);
  });

  it('đọc lỗi validation theo errors trước title và ánh xạ email trùng', async () => {
    server.use(http.post('http://localhost:8080/api/auth/register', () => HttpResponse.json({
      status: 409,
      title: 'An account with this email address already exists.',
      errors: null,
    }, { status: 409 })));
    const { authApi } = await loadApiMode();

    await expect(authApi.register({
      role: 'student',
      fullName: 'Nguyễn Minh An',
      email: 'minh.an@example.com',
      password: 'Password1!',
      termsAccepted: true,
    })).rejects.toMatchObject({
      code: 'EMAIL_ALREADY_REGISTERED',
      message: 'An account with this email address already exists.',
    });
  });

  it('khôi phục profile bằng Bearer và refresh token theo cơ chế rotation', async () => {
    let profileAttempts = 0;
    server.use(
      http.get('http://localhost:8080/api/users/me', ({ request }) => {
        profileAttempts += 1;
        if (profileAttempts === 1) return new HttpResponse(null, { status: 401 });
        expect(request.headers.get('Authorization')).toBe('Bearer rotated-access-token');
        return HttpResponse.json({
          userId: authResponse.user.userId,
          fullName: authResponse.user.fullName,
          email: authResponse.user.email,
          roleName: 'Teacher',
          avatarUrl: null,
        });
      }),
      http.post('http://localhost:8080/api/auth/refresh', async ({ request }) => {
        expect(await request.json()).toEqual({ refreshToken: authResponse.refreshToken });
        return HttpResponse.json({
          ...authResponse,
          accessToken: 'rotated-access-token',
          refreshToken: 'rotated-refresh-token',
        });
      }),
    );
    const { authApi, tokenStorage } = await loadApiMode();
    tokenStorage.writeAuthTokens(authResponse);

    await expect(authApi.getCurrentSession()).resolves.toMatchObject({ role: 'teacher' });
    expect(profileAttempts).toBe(2);
    expect(tokenStorage.readAuthTokens()).toMatchObject({
      accessToken: 'rotated-access-token',
      refreshToken: 'rotated-refresh-token',
    });
  });

  it('nhiều request 401 đồng thời chỉ tạo một refresh request', async () => {
    let refreshed = false;
    let refreshCalls = 0;
    server.use(
      http.get('http://localhost:8080/api/users/me', () => (
        refreshed
          ? HttpResponse.json({
            userId: authResponse.user.userId,
            fullName: authResponse.user.fullName,
            email: authResponse.user.email,
            roleName: 'Teacher',
          })
          : new HttpResponse(null, { status: 401 })
      )),
      http.post('http://localhost:8080/api/auth/refresh', async () => {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        refreshed = true;
        return HttpResponse.json({
          ...authResponse,
          accessToken: 'shared-rotated-access',
          refreshToken: 'shared-rotated-refresh',
        });
      }),
    );
    const { tokenStorage } = await loadApiMode();
    const { apiClient } = await import('../../../src/shared/services/apiClient');
    tokenStorage.writeAuthTokens(authResponse);

    await Promise.all([apiClient.get('/api/users/me'), apiClient.get('/api/users/me')]);
    expect(refreshCalls).toBe(1);
  });

  it('refresh thất bại xóa token và phát sự kiện unauthorized', async () => {
    server.use(
      http.get('http://localhost:8080/api/users/me', () => new HttpResponse(null, { status: 401 })),
      http.post('http://localhost:8080/api/auth/refresh', () => new HttpResponse(null, { status: 401 })),
    );
    const unauthorized = vi.fn();
    window.addEventListener('tuteclass:unauthorized', unauthorized);
    const { authApi, tokenStorage } = await loadApiMode();
    tokenStorage.writeAuthTokens(authResponse);

    await expect(authApi.getCurrentSession()).resolves.toBeNull();
    expect(tokenStorage.readAuthTokens()).toBeNull();
    expect(unauthorized).toHaveBeenCalledOnce();
    window.removeEventListener('tuteclass:unauthorized', unauthorized);
  });

  it('logout gửi refresh token và luôn xóa session local', async () => {
    let requestBody: unknown;
    server.use(http.post('http://localhost:8080/api/auth/logout', async ({ request }) => {
      requestBody = await request.json();
      return new HttpResponse(null, { status: 204 });
    }));
    const { authApi, tokenStorage } = await loadApiMode();
    tokenStorage.writeAuthTokens(authResponse);

    await authApi.logout();
    expect(requestBody).toEqual({ refreshToken: authResponse.refreshToken });
    expect(tokenStorage.readAuthTokens()).toBeNull();
  });

  it('Google chỉ gửi idToken và ánh xạ AuthResponse', async () => {
    let requestBody: unknown;
    server.use(http.post('http://localhost:8080/api/auth/google', async ({ request }) => {
      requestBody = await request.json();
      return HttpResponse.json({ ...authResponse, user: { ...authResponse.user, roleName: 'Student' } });
    }));
    const { authApi } = await loadApiMode();

    await expect(authApi.loginWithGoogleIdToken('google-id-token-test'))
      .resolves.toMatchObject({ role: 'student' });
    expect(requestBody).toEqual({ idToken: 'google-id-token-test' });
  });
});
