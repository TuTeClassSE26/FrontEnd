import { fireEvent, screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { MockGoogleOAuthPage } from '../../../src/pages/public/MockGoogleOAuthPage';
import { renderWithProviders } from '../../test-utils/render';

function storeRequest(intent: 'login' | 'register' = 'login') {
  window.sessionStorage.setItem('tuteclass.oauth.request', JSON.stringify({
    intent,
    role: intent === 'register' ? 'teacher' : undefined,
    termsAccepted: intent === 'register' ? true : undefined,
    returnUrl: `${window.location.origin}/auth/callback`,
    returnTo: intent === 'login' ? '/student/profile' : undefined,
  }));
}

function renderPage() {
  return renderWithProviders(
    <Routes>
      <Route path="auth/google/mock" element={<MockGoogleOAuthPage />} />
      <Route path="login" element={<div>Login destination</div>} />
      <Route path="register" element={<div>Register destination</div>} />
    </Routes>,
    { route: '/auth/google/mock' },
  );
}

describe('MockGoogleOAuthPage', () => {
  it('shows all login roles and an expandable payload without secrets', () => {
    storeRequest('login');
    renderPage();

    expect(screen.getByText('Development only')).toBeInTheDocument();
    expect(screen.getByText('Teacher')).toBeInTheDocument();
    expect(screen.getByText('Student')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Xem payload kiểm thử/i }));
    expect(screen.getByText('Request JSON')).toBeInTheDocument();
    expect(screen.getByText('Session response JSON')).toBeInTheDocument();
    expect(screen.getByText(/"provider": "google"/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/password|accessToken|refreshToken/i);

    fireEvent.click(screen.getByRole('button', { name: /Xem payload kiểm thử/i }));
    expect(screen.queryByText('Request JSON')).not.toBeInTheDocument();
  });

  it('returns to Register and clears temporary state when cancelled', () => {
    storeRequest('register');
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    expect(screen.getByText('Register destination')).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tuteclass.oauth.request')).toBeNull();
  });

  it('shows a recoverable error for missing or invalid state', () => {
    renderPage();
    expect(screen.getByText('Phiên OAuth không hợp lệ hoặc đã hết hạn.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Về trang đăng nhập' }));
    expect(screen.getByText('Login destination')).toBeInTheDocument();
  });
});
