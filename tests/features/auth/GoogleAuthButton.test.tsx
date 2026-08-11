import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GoogleAuthButton } from '../../../src/features/auth/components/GoogleAuthButton';

describe('GoogleAuthButton', () => {
  beforeEach(() => {
    delete window.google;
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '');
  });

  it('disables registration until role and terms are accepted', () => {
    render(<GoogleAuthButton intent="register" role="student" termsAccepted={false} />);
    expect(screen.getByRole('button', { name: 'Đăng ký với Google' })).toBeDisabled();
  });

  it('renders the official Google Identity Services button', async () => {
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
    expect(initialize).toHaveBeenCalledWith(expect.objectContaining({
      client_id: 'google-client-id-for-test',
      callback: expect.any(Function),
    }));
    expect(renderButton).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({
      type: 'standard',
      shape: 'pill',
      text: 'signin_with',
    }));
    expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeInTheDocument();
  });
});
