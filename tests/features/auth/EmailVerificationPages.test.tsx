import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../../src/app/providers/AuthProvider';
import {
  getMockVerificationEmails,
  register,
  VERIFICATION_RESEND_COOLDOWN_MS,
} from '../../../src/features/auth/services/authApi';
import { CheckEmailPage } from '../../../src/pages/public/CheckEmailPage';
import { MockEmailInboxPage } from '../../../src/pages/public/MockEmailInboxPage';
import { VerifyEmailPage } from '../../../src/pages/public/VerifyEmailPage';
import { renderWithProviders } from '../../test-utils/render';

const registration = {
  role: 'teacher' as const,
  fullName: 'Nguyễn Minh An',
  email: 'minh.an@example.com',
  password: 'Password1!',
  termsAccepted: true,
};

describe('manual email verification pages', () => {
  afterEach(() => vi.useRealTimers());

  it('shows a masked email, resend countdown and development inbox link', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-10T00:00:00.000Z'));
    await register(registration);
    renderWithProviders(<CheckEmailPage />, { route: '/register/check-email' });

    expect(screen.getByText(/mi\*+@example\.com/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gửi lại sau 60s' })).toBeDisabled();
    expect(screen.getByRole('link', { name: /Mock inbox/ })).toHaveAttribute('href', '/auth/email/mock');

    act(() => vi.advanceTimersByTime(VERIFICATION_RESEND_COOLDOWN_MS + 1));
    const resendButton = screen.getByRole('button', { name: 'Gửi lại email xác minh' });
    fireEvent.click(resendButton);
    await act(async () => Promise.resolve());
    expect(screen.getByText('Email xác minh mới đã được gửi. Link cũ không còn hiệu lực.')).toBeInTheDocument();
  });

  it('offers a neutral resend form when pending registration context is missing', () => {
    renderWithProviders(<CheckEmailPage />, { route: '/register/check-email' });
    expect(screen.getByText('Gửi lại email xác minh')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gửi email xác minh' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Đăng ký tài khoản' })).toHaveAttribute('href', '/register');
  });

  it('renders mock inbox without exposing a password', async () => {
    await register(registration);
    renderWithProviders(<MockEmailInboxPage />, { route: '/auth/email/mock' });

    expect(screen.getByText('Development only')).toBeInTheDocument();
    expect(screen.getByText(`Gửi tới ${registration.email}`)).toBeInTheDocument();
    const verifyLink = screen.getByRole('link', { name: 'Xác minh email này' });
    expect(verifyLink.getAttribute('href')).toMatch(/^\/verify-email\?token=/);
    expect(document.body.textContent).not.toContain(registration.password);
  });

  it('verifies the email under StrictMode and redirects to the role profile', async () => {
    await register(registration);
    const verificationUrl = getMockVerificationEmails()[0].verificationUrl;

    renderWithProviders(
      <StrictMode>
        <AuthProvider>
          <Routes>
            <Route path="verify-email" element={<VerifyEmailPage />} />
            <Route path="teacher/profile" element={<div>Teacher profile destination</div>} />
          </Routes>
        </AuthProvider>
      </StrictMode>,
      { route: verificationUrl },
    );

    expect(await screen.findByText('Email đã được xác minh')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Teacher profile destination')).toBeInTheDocument(), {
      timeout: 2000,
    });
  });

  it('shows a clear error when the verification token is missing', async () => {
    renderWithProviders(
      <AuthProvider>
        <Routes><Route path="verify-email" element={<VerifyEmailPage />} /></Routes>
      </AuthProvider>,
      { route: '/verify-email' },
    );

    expect(await screen.findByText('Link xác minh không hợp lệ hoặc bị thiếu token.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Về đăng nhập' })).toHaveAttribute('href', '/login');
  });
});
