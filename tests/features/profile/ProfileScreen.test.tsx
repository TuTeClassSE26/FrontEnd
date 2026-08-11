import { http, HttpResponse } from 'msw';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../../src/app/providers/AuthProvider';
import { ProfileScreen } from '../../../src/features/profile/components/ProfileScreen';
import { writeAuthTokens } from '../../../src/shared/services/authTokenStorage';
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
      emailVerified: true, provider: 'Local', phone: '0901234567', teacherBank: null, studentProfile: null,
    })));

    renderWithProviders(<AuthProvider><ProfileScreen /></AuthProvider>);
    expect(await screen.findByRole('heading', { name: /Hồ sơ của tôi/i })).toBeInTheDocument();
    expect(screen.getAllByText('Nguyễn Minh An')).not.toHaveLength(0);
  });
});
