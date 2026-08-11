import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { isMockAuthModeMock, startGoogleAuthMock } = vi.hoisted(() => ({
  isMockAuthModeMock: vi.fn(() => true),
  startGoogleAuthMock: vi.fn((input: { intent: string; termsAccepted?: boolean }) => {
    if (input.intent === 'register' && input.termsAccepted !== true) {
      throw new Error('Hãy đồng ý Điều khoản sử dụng.');
    }
  }),
}));

vi.mock('../../../src/features/auth/services/authApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/features/auth/services/authApi')>();
  return {
    ...actual,
    isMockAuthMode: isMockAuthModeMock,
    startGoogleAuth: startGoogleAuthMock,
  };
});

import { GoogleAuthButton } from '../../../src/features/auth/components/GoogleAuthButton';

describe('GoogleAuthButton', () => {
  beforeEach(() => {
    startGoogleAuthMock.mockClear();
    isMockAuthModeMock.mockReset();
    isMockAuthModeMock.mockReturnValue(true);
    delete window.google;
  });

  it('starts login without requiring a registration role', () => {
    render(<GoogleAuthButton intent="login" returnTo="/student/profile" />);
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập với Google' }));
    expect(startGoogleAuthMock).toHaveBeenCalledWith({
      intent: 'login',
      role: undefined,
      termsAccepted: undefined,
      returnTo: '/student/profile',
    });
  });

  it('passes the selected role for first-time Google login', () => {
    render(<GoogleAuthButton intent="login" role="teacher" returnTo="/teacher/profile" />);
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập với Google' }));
    expect(startGoogleAuthMock).toHaveBeenCalledWith({
      intent: 'login',
      role: 'teacher',
      termsAccepted: undefined,
      returnTo: '/teacher/profile',
    });
  });

  it('disables registration when terms have not been accepted', () => {
    const onError = vi.fn();
    render(<GoogleAuthButton intent="register" role="student" termsAccepted={false} onError={onError} />);
    expect(screen.getByRole('button', { name: 'Đăng ký với Google' })).toBeDisabled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('allows Google registration for Teacher when terms are accepted', () => {
    render(<GoogleAuthButton intent="register" role="teacher" termsAccepted />);
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký với Google' }));
    expect(startGoogleAuthMock).toHaveBeenCalledWith(expect.objectContaining({
      intent: 'register',
      role: 'teacher',
      termsAccepted: true,
    }));
  });

  it('sends role and terms for Google registration', () => {
    render(<GoogleAuthButton intent="register" role="student" termsAccepted />);
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký với Google' }));
    expect(startGoogleAuthMock).toHaveBeenCalledWith(expect.objectContaining({
      intent: 'register',
      role: 'student',
      termsAccepted: true,
    }));
  });

  it('renders the official Google Identity Services button in API mode', async () => {
    isMockAuthModeMock.mockReturnValue(false);
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'google-client-id-for-test');

    const initialize = vi.fn();
    const renderButton = vi.fn((parent: HTMLElement) => {
      const button = document.createElement('button');
      button.textContent = 'Sign in with Google';
      parent.appendChild(button);
    });
    window.google = { accounts: { id: { initialize, renderButton } } };

    render(<GoogleAuthButton intent="login" role="student" />);

    await waitFor(() => expect(renderButton).toHaveBeenCalledOnce());
    expect(initialize).toHaveBeenCalledOnce();
    expect(renderButton).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({
      type: 'standard',
      shape: 'pill',
      text: 'signin_with',
    }));
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeInTheDocument();
  });
});
