import { http, HttpResponse } from 'msw';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../../src/contexts/AuthContext';
import { ProfilePage } from '../../../src/pages/shared/ProfilePage';
import { writeAuthTokens } from '../../../src/services/authTokenStorage';
import { server } from '../../mocks/server';
import { renderWithProviders } from '../../test-utils/render';

describe('ProfileScreen', () => {
  it('renders a generated-contract profile through the profile hook', async () => {
    writeAuthTokens({
      accessToken: 'access-token', refreshToken: 'refresh-token',
      accessTokenExpiresAt: '2099-01-01T00:00:00.000Z', refreshTokenExpiresAt: '2099-01-08T00:00:00.000Z',
    });
    server.use(http.get('http://localhost:8080/api/users/me', () => HttpResponse.json({
      userId: 'user-1', fullName: 'Nguyễn Minh An', email: 'minh.an@example.com', roleName: 'Teacher',
      emailVerified: true, provider: 'Local', phone: '0901234567', teacherBank: null,
      teachingWindow: { start: '07:00', end: '21:00' }, studentProfile: null,
    })));

    renderWithProviders(<AuthProvider><ProfilePage /></AuthProvider>);
    expect(await screen.findByRole('heading', { name: /Hồ sơ của tôi/i })).toBeInTheDocument();
    expect(await screen.findAllByText('Nguyễn Minh An')).not.toHaveLength(0);
    expect(await screen.findByText('Khung giờ dạy')).toBeInTheDocument();
    expect(screen.getByText('07:00')).toBeInTheDocument();
    expect(screen.getByText('21:00')).toBeInTheDocument();
  });

  it('không hiển thị cấu hình khung giờ dạy cho Student', async () => {
    writeAuthTokens({
      accessToken: 'access-token', refreshToken: 'refresh-token',
      accessTokenExpiresAt: '2099-01-01T00:00:00.000Z', refreshTokenExpiresAt: '2099-01-08T00:00:00.000Z',
    });
    server.use(http.get('http://localhost:8080/api/users/me', () => HttpResponse.json({
      userId: 'student-1', fullName: 'Nguyễn Minh An', email: 'minh.an@example.com', roleName: 'Student',
      emailVerified: true, provider: 'Local', phone: '0901234567', teacherBank: null, studentProfile: null,
    })));

    renderWithProviders(<AuthProvider><ProfilePage /></AuthProvider>);
    await screen.findByRole('heading', { name: /Hồ sơ của tôi/i });
    expect(screen.queryByText('Khung giờ dạy')).not.toBeInTheDocument();
  });
});
