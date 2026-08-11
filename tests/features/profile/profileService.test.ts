import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { profileService } from '../../../src/features/profile/services/profileService';
import { server } from '../../mocks/server';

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
  studentProfile: null,
};

describe('profileService contract', () => {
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

  it('gửi ngày sinh dưới dạng UTC date-time để Npgsql nhận timestamp with time zone', async () => {
    let requestBody: unknown;
    server.use(http.put('http://localhost:8080/api/users/me', async ({ request }) => {
      requestBody = await request.json();
      return HttpResponse.json(profile);
    }));

    await profileService.updateProfile({ fullName: profile.fullName, dateOfBirth: '2005-01-01' });
    expect(requestBody).toMatchObject({ dateOfBirth: '2005-01-01T00:00:00.000Z' });
  });
});
