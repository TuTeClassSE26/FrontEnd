import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../../src/contexts/AuthContext';
import { RequireGuest } from '../../src/routes/RouteGuards';
import { clearAuthTokens, writeAuthTokens } from '../../src/services/authTokenStorage';
import { server } from '../mocks/server';
import { renderWithProviders } from '../test-utils/render';

function renderHome() {
  return renderWithProviders(
    <AuthProvider>
      <Routes>
        <Route index element={<RequireGuest><div>Landing page</div></RequireGuest>} />
        <Route path="teacher/overview" element={<div>Teacher overview</div>} />
        <Route path="student/overview" element={<div>Student overview</div>} />
        <Route path="admin" element={<div>Admin dashboard</div>} />
      </Routes>
    </AuthProvider>,
  );
}

function setSessionToken() {
  writeAuthTokens({
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    accessTokenExpiresAt: '2026-12-31T00:00:00.000Z',
    refreshTokenExpiresAt: '2027-01-31T00:00:00.000Z',
  });
}

afterEach(() => clearAuthTokens());

describe('public home route', () => {
  it.each([
    ['Teacher', 'Teacher overview'],
    ['Student', 'Student overview'],
    ['Admin', 'Admin dashboard'],
  ])('restores the %s session and redirects home to its workspace', async (roleName, destination) => {
    setSessionToken();
    server.use(http.get('http://localhost:8080/api/users/me', () => HttpResponse.json({
      userId: '11111111-1111-1111-1111-111111111111',
      fullName: 'Test User',
      email: 'test@example.com',
      roleName,
      avatarUrl: null,
    })));

    renderHome();

    expect(document.querySelector('.route-loader')).toBeInTheDocument();
    expect(await screen.findByText(destination)).toBeInTheDocument();
    expect(screen.queryByText('Landing page')).not.toBeInTheDocument();
  });

  it('keeps the landing page for a guest', async () => {
    renderHome();

    expect(await screen.findByText('Landing page')).toBeInTheDocument();
  });
});
