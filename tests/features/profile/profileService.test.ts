import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { profileDetailsService } from '../../../src/features/profile/services/profileDetailsService';
import { teacherBankService } from '../../../src/features/profile/services/teacherBankService';
import { changePasswordService } from '../../../src/features/profile/services/changePasswordService';
import { sessionsService } from '../../../src/features/profile/services/sessionsService';
import { teachingWindowService } from '../../../src/features/profile/services/teachingWindowService';
import { writeAuthTokens, clearAuthTokens } from '../../../src/services/authTokenStorage';
import { server } from '../../mocks/server';

const profileService = {
  ...profileDetailsService,
  ...teacherBankService,
  ...changePasswordService,
  ...sessionsService,
  ...teachingWindowService,
};

const profile = {
  userId: '11111111-1111-1111-1111-111111111111',
  fullName: 'Nguyễn Minh An',
  email: 'minh.an@example.com',
  phone: '0901234567',
  avatarUrl: '/uploads/avatars/avatar.png',
  roleName: 'Teacher',
  emailVerified: true,
  provider: 'Local',
  teacherBank: null,
  teachingWindow: { start: '07:00', end: '21:00' },
  studentProfile: null,
};

const sessions = [
  {
    sessionId: 'sess-current',
    createdAt: '2026-08-11T01:00:00.000Z',
    expiresAt: '2026-08-18T01:00:00.000Z',
    createdByIp: '127.0.0.1',
    isCurrent: true,
  },
  {
    sessionId: 'sess-other',
    createdAt: '2026-08-10T01:00:00.000Z',
    expiresAt: '2026-08-17T01:00:00.000Z',
    createdByIp: '10.0.0.2',
    isCurrent: false,
  },
];

describe('profileService contract', () => {
  beforeEach(() => {
    clearAuthTokens();
  });

  it('gửi profile chung và ngân hàng Teacher qua hai endpoint riêng', async () => {
    const requests: Array<{ path: string; body: unknown }> = [];
    server.use(
      http.put('http://localhost:8080/api/users/me', async ({ request }) => {
        requests.push({ path: '/api/users/me', body: await request.json() });
        return HttpResponse.json(profile);
      }),
      http.put('http://localhost:8080/api/users/me/bank', async ({ request }) => {
        requests.push({ path: '/api/users/me/bank', body: await request.json() });
        return HttpResponse.json(profile);
      }),
    );

    await profileService.updateProfile({ fullName: profile.fullName, phone: profile.phone });
    await profileService.updateTeacherBank({
      bankAccountNumber: '0123456789',
      bankName: 'Vietcombank',
      bankAccountHolderName: 'NGUYEN MINH AN',
    });

    expect(requests[0]).toEqual({
      path: '/api/users/me',
      body: { fullName: profile.fullName, phone: profile.phone },
    });
    expect(requests[1]?.path).toBe('/api/users/me/bank');
  });

  it('chuẩn hóa avatar URL tương đối từ BE', async () => {
    server.use(http.get('http://localhost:8080/api/users/me', () => HttpResponse.json(profile)));
    await expect(profileService.getProfile()).resolves.toMatchObject({
      avatarUrl: 'http://localhost:8080/uploads/avatars/avatar.png',
    });
  });

  it('gửi khung giờ dạy Teacher theo endpoint riêng', async () => {
    let body: unknown;
    server.use(
      http.put('http://localhost:8080/api/users/me/teaching-window', async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ ...profile, teachingWindow: { start: '08:00', end: '20:00' } });
      }),
    );

    await expect(profileService.updateTeachingWindow({ start: '08:00', end: '20:00' }))
      .resolves.toMatchObject({ teachingWindow: { start: '08:00', end: '20:00' } });
    expect(body).toEqual({ start: '08:00', end: '20:00' });
  });

  it('gửi ngày sinh dưới dạng UTC date-time để Npgsql nhận timestamp with time zone', async () => {
    let requestBody: unknown;
    server.use(http.put('http://localhost:8080/api/users/me', async ({ request }) => {
      requestBody = await request.json();
      return HttpResponse.json(profile);
    }));

    await profileService.updateProfile({ fullName: profile.fullName, dateOfBirth: '2005-01-01' });
    expect(requestBody).toMatchObject({ dateOfBirth: '2005-01-01T00:00:00.000Z' });
  });

  it('GET sessions gửi X-Refresh-Token và trả danh sách phiên', async () => {
    writeAuthTokens({
      accessToken: 'access-token',
      refreshToken: 'refresh-token-xyz',
      accessTokenExpiresAt: '2099-01-01T00:00:00.000Z',
      refreshTokenExpiresAt: '2099-01-08T00:00:00.000Z',
    });

    let refreshHeader: string | null = null;
    server.use(
      http.get('http://localhost:8080/api/users/me/sessions', ({ request }) => {
        refreshHeader = request.headers.get('X-Refresh-Token');
        return HttpResponse.json(sessions);
      }),
    );

    await expect(profileService.getSessions()).resolves.toEqual(sessions);
    expect(refreshHeader).toBe('refresh-token-xyz');
  });

  it('revoke session gọi DELETE theo sessionId', async () => {
    let deletedPath = '';
    server.use(
      http.delete('http://localhost:8080/api/users/me/sessions/:sessionId', ({ request }) => {
        deletedPath = new URL(request.url).pathname;
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await profileService.revokeSession('sess-other');
    expect(deletedPath).toBe('/api/users/me/sessions/sess-other');
  });

  it('revoke-others gửi currentRefreshToken trong body', async () => {
    writeAuthTokens({
      accessToken: 'access-token',
      refreshToken: 'refresh-token-xyz',
      accessTokenExpiresAt: '2099-01-01T00:00:00.000Z',
      refreshTokenExpiresAt: '2099-01-08T00:00:00.000Z',
    });

    let body: unknown;
    server.use(
      http.post('http://localhost:8080/api/users/me/sessions/revoke-others', async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await profileService.revokeOtherSessions();
    expect(body).toEqual({ currentRefreshToken: 'refresh-token-xyz' });
  });

  it('change-password gửi currentRefreshToken để giữ phiên hiện tại', async () => {
    writeAuthTokens({
      accessToken: 'access-token',
      refreshToken: 'refresh-token-xyz',
      accessTokenExpiresAt: '2099-01-01T00:00:00.000Z',
      refreshTokenExpiresAt: '2099-01-08T00:00:00.000Z',
    });

    let body: unknown;
    server.use(
      http.post('http://localhost:8080/api/users/me/change-password', async ({ request }) => {
        body = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await profileService.changePassword({
      currentPassword: 'OldPassword1!',
      newPassword: 'NewPassword1!',
      currentRefreshToken: 'refresh-token-xyz',
    });

    expect(body).toEqual({
      currentPassword: 'OldPassword1!',
      newPassword: 'NewPassword1!',
      currentRefreshToken: 'refresh-token-xyz',
    });
  });
});
