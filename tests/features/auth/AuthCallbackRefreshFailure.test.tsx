import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../test-utils/render';

const { refreshSessionMock } = vi.hoisted(() => ({
  refreshSessionMock: vi.fn(async () => {
    throw new Error('Không thể tải phiên người dùng.');
  }),
}));

vi.mock('../../../src/app/providers/AuthProvider', () => ({
  useAuth: () => ({ refreshSession: refreshSessionMock }),
}));

import { AuthCallbackPage } from '../../../src/pages/public/AuthCallbackPage';

describe('AuthCallbackPage refresh failure', () => {
  it('renders a recoverable Lam error state when refreshSession fails', async () => {
    window.sessionStorage.setItem('tuteclass.oauth.request', JSON.stringify({
      intent: 'login',
      returnUrl: `${window.location.origin}/auth/callback`,
    }));

    renderWithProviders(
      <Routes>
        <Route path="auth/callback" element={<AuthCallbackPage />} />
      </Routes>,
      { route: '/auth/callback?mockAccountId=google-teacher' },
    );

    expect(await screen.findByText('Không thể tải phiên người dùng.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
  });
});
