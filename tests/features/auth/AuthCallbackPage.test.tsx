import { screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../../src/app/providers/AuthProvider';
import { AuthCallbackPage } from '../../../src/pages/public/AuthCallbackPage';
import { renderWithProviders } from '../../test-utils/render';

function storeLoginRequest(returnTo?: string) {
  window.sessionStorage.setItem('tuteclass.oauth.request', JSON.stringify({
    intent: 'login',
    returnUrl: `${window.location.origin}/auth/callback`,
    returnTo,
  }));
}

function renderCallback(route: string) {
  return renderWithProviders(
    <StrictMode>
      <AuthProvider>
        <Routes>
          <Route path="auth/callback" element={<AuthCallbackPage />} />
          <Route path="teacher/profile" element={<div>Teacher workspace</div>} />
          <Route path="return-here" element={<div>Safe return destination</div>} />
          <Route path="login" element={<div>Login destination</div>} />
        </Routes>
      </AuthProvider>
    </StrictMode>,
    { route },
  );
}

describe('AuthCallbackPage', () => {
  it('completes the mock session through callback and honors a safe returnTo', async () => {
    storeLoginRequest('/return-here');
    renderCallback('/auth/callback?mockAccountId=google-teacher');

    expect(screen.getByText('Đang hoàn tất xác thực')).toBeInTheDocument();
    expect(await screen.findByText('Xác thực thành công')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Safe return destination')).toBeInTheDocument(), { timeout: 2000 });
    expect(window.sessionStorage.getItem('tuteclass.oauth.request')).toBeNull();
  });

  it('shows an error when the mock account is missing', async () => {
    storeLoginRequest();
    renderCallback('/auth/callback?mockAccountId=missing');
    expect(await screen.findByText('Xác thực Google thất bại')).toBeInTheDocument();
    expect(screen.getByText('Tài khoản Google mock không tồn tại.')).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tuteclass.oauth.request')).toBeNull();
  });

  it('shows an OAuth provider error and offers retry/back actions', async () => {
    storeLoginRequest();
    renderCallback('/auth/callback?error=access_denied');
    expect(await screen.findByText('Bạn đã hủy quyền truy cập Google.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Quay lại' })).toBeInTheDocument();
  });
});
