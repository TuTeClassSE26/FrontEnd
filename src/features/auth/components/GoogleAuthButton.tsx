import { useEffect, useRef } from 'react';
import { dashboardPath } from '../../../app/guards/RouteGuards';
import {
  isMockAuthMode,
  isSafeReturnTo,
  loginWithGoogleIdToken,
  startGoogleAuth,
} from '../services/authApi';
import type { GoogleOAuthStartInput } from '../types';

interface GoogleAuthButtonProps extends GoogleOAuthStartInput {
  disabled?: boolean;
  onError?: (message: string) => void;
}

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsIdApi {
  initialize: (configuration: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type: 'standard';
      theme: 'outline';
      size: 'large';
      shape: 'rectangular';
      text: 'signin_with' | 'signup_with';
      width: number;
      locale: string;
    },
  ) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsIdApi } };
  }
}

let googleScriptPromise: Promise<void> | null = null;

function loadGoogleIdentityServices() {
  if (window.google?.accounts.id) return Promise.resolve();
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-tuteclass-google-identity]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Không thể tải Google Identity Services.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.tuteclassGoogleIdentity = 'true';
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener('error', () => reject(new Error('Không thể tải Google Identity Services.')), { once: true });
    document.head.appendChild(script);
  });

  return googleScriptPromise;
}

export function GoogleMark() {
  return (
    <svg className="google-icon-svg" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
    </svg>
  );
}

export function GoogleAuthButton({
  intent,
  role,
  termsAccepted,
  returnTo,
  disabled,
  onError,
}: GoogleAuthButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mockMode = isMockAuthMode();
  const registrationBlocked = intent === 'register' && role !== 'student';
  const effectiveDisabled = Boolean(disabled || registrationBlocked || (intent === 'register' && termsAccepted !== true));
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();

  useEffect(() => {
    if (mockMode || effectiveDisabled || !clientId || !containerRef.current) return;
    let active = true;

    void loadGoogleIdentityServices()
      .then(() => {
        if (!active || !containerRef.current || !window.google) return;
        containerRef.current.replaceChildren();
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (!response.credential) {
              onError?.('Google không trả về ID token hợp lệ.');
              return;
            }
            void loginWithGoogleIdToken(response.credential)
              .then((user) => {
                const target = isSafeReturnTo(returnTo) ? returnTo : dashboardPath(user.role);
                window.location.assign(target);
              })
              .catch((reason: unknown) => {
                onError?.(reason instanceof Error ? reason.message : 'Không thể đăng nhập bằng Google.');
              });
          },
        });
        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'rectangular',
          text: intent === 'register' ? 'signup_with' : 'signin_with',
          width: Math.max(240, Math.floor(containerRef.current.getBoundingClientRect().width || 360)),
          locale: 'vi',
        });
      })
      .catch((reason: unknown) => {
        if (active) onError?.(reason instanceof Error ? reason.message : 'Không thể tải Google Identity Services.');
      });

    return () => {
      active = false;
    };
  }, [clientId, effectiveDisabled, intent, mockMode, onError, returnTo]);

  if (mockMode) {
    return (
      <button
        type="button"
        className="auth-btn-google"
        disabled={effectiveDisabled}
        onClick={() => {
          try {
            startGoogleAuth({ intent, role, termsAccepted, returnTo });
          } catch (reason) {
            onError?.(reason instanceof Error ? reason.message : 'Không thể bắt đầu Google OAuth mock.');
          }
        }}
      >
        <GoogleMark />
        {intent === 'register' ? 'Đăng ký với Google' : 'Đăng nhập với Google'}
      </button>
    );
  }

  if (effectiveDisabled || !clientId) {
    return (
      <button
        type="button"
        className="auth-btn-google"
        disabled
        title={!clientId ? 'Thiếu VITE_GOOGLE_CLIENT_ID.' : undefined}
      >
        <GoogleMark />
        {intent === 'register' ? 'Đăng ký với Google' : 'Đăng nhập với Google'}
      </button>
    );
  }

  return <div ref={containerRef} className="google-identity-button" aria-label="Google Identity Services" />;
}
