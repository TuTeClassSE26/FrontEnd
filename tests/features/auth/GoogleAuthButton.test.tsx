import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { startGoogleAuthMock } = vi.hoisted(() => ({
  startGoogleAuthMock: vi.fn((input: { intent: string; termsAccepted?: boolean }) => {
    if (input.intent === 'register' && input.termsAccepted !== true) {
      throw new Error('Hãy đồng ý Điều khoản sử dụng.');
    }
  }),
}));

vi.mock('../../../src/features/auth/services/authApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/features/auth/services/authApi')>();
  return { ...actual, startGoogleAuth: startGoogleAuthMock };
});

import { GoogleAuthButton } from '../../../src/features/auth/components/GoogleAuthButton';

describe('GoogleAuthButton', () => {
  beforeEach(() => {
    startGoogleAuthMock.mockClear();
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

  it('blocks registration when terms have not been accepted', () => {
    const onError = vi.fn();
    render(<GoogleAuthButton intent="register" role="teacher" termsAccepted={false} onError={onError} />);
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký với Google' }));
    expect(onError).toHaveBeenCalledWith('Hãy đồng ý Điều khoản sử dụng.');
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
});
