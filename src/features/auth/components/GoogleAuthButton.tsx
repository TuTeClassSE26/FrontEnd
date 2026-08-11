import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { dashboardPath } from '../../../app/guards/RouteGuards';
import {
  isMockAuthMode,
  isSafeReturnTo,
  loginWithGoogle,
  startGoogleAuth,
} from '../services/authApi';
import type { GoogleOAuthStartInput } from '../types';

interface GoogleAuthButtonProps extends GoogleOAuthStartInput {
  disabled?: boolean;
  onError?: (message: string) => void;
}

interface GoogleCredentialResponse {
  credential?: string;
  select_by?: string;
}

interface GoogleAccountsIdApi {
  initialize: (configuration: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      type?: 'standard' | 'icon';
      shape?: 'rectangular' | 'pill' | 'circle' | 'square';
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      width?: number;
    },
  ) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsIdApi } };
  }
}

let googleScriptPromise: Promise<void> | null = null;

type GoogleAuthLogLevel = 'info' | 'warn' | 'error';

function googleAuthLog(
  event: string,
  details: Record<string, unknown> = {},
  level: GoogleAuthLogLevel = 'info',
) {
  console[level](`[GoogleAuth] ${event}`, {
    at: new Date().toISOString(),
    ...details,
  });
}

function getSafeErrorDetails(reason: unknown) {
  if (reason instanceof Error) {
    const code = (reason as Error & { code?: unknown }).code;
    return {
      name: reason.name,
      message: reason.message,
      code: typeof code === 'string' ? code : undefined,
    };
  }

  return {
    name: 'UnknownError',
    message: typeof reason === 'string' ? reason : 'Unknown error value.',
    valueType: typeof reason,
  };
}

function loadGoogleIdentityServices() {
  if (window.google?.accounts.id) {
    googleAuthLog('sdk.already_available');
    return Promise.resolve();
  }
  if (googleScriptPromise) {
    googleAuthLog('sdk.load_in_progress');
    return googleScriptPromise;
  }

  googleScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-tuteclass-google-identity]');
    if (existing) {
      googleAuthLog('sdk.existing_script_found', { src: existing.src });
      existing.addEventListener('load', () => {
        googleAuthLog('sdk.loaded', { reusedScript: true, apiAvailable: Boolean(window.google?.accounts.id) });
        resolve();
      }, { once: true });
      existing.addEventListener('error', (event) => {
        googleAuthLog('sdk.load_failed', { reusedScript: true, eventType: event.type }, 'error');
        reject(new Error('Không thể tải Google Identity Services.'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.tuteclassGoogleIdentity = 'true';
    script.addEventListener('load', () => {
      googleAuthLog('sdk.loaded', { reusedScript: false, apiAvailable: Boolean(window.google?.accounts.id) });
      resolve();
    }, { once: true });
    script.addEventListener('error', (event) => {
      googleAuthLog('sdk.load_failed', { reusedScript: false, eventType: event.type }, 'error');
      reject(new Error('Không thể tải Google Identity Services.'));
    }, { once: true });
    googleAuthLog('sdk.load_started', { src: script.src });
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
  const initializedRef = useRef(false);
  const renderedButtonRef = useRef(false);
  const officialButtonContainerRef = useRef<HTMLDivElement>(null);
  const googleRoleRef = useRef(role);
  const returnToRef = useRef(returnTo);
  const onErrorRef = useRef(onError);
  const statusId = useId();
  const [isGoogleButtonReady, setIsGoogleButtonReady] = useState(false);
  const mockMode = isMockAuthMode();
  const effectiveDisabled = Boolean(disabled || (intent === 'register' && (!role || termsAccepted !== true)));
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const googleRole = role;

  useEffect(() => {
    googleRoleRef.current = googleRole;
    returnToRef.current = returnTo;
    onErrorRef.current = onError;
  }, [googleRole, onError, returnTo]);

  const handleGoogleCredential = useCallback((response: GoogleCredentialResponse) => {
    googleAuthLog('credential.received', {
      hasCredential: Boolean(response.credential),
      credentialLength: response.credential?.length ?? 0,
      selectBy: response.select_by,
      role: googleRoleRef.current,
    });
    if (!response.credential) {
      googleAuthLog('credential.missing', { selectBy: response.select_by }, 'error');
      onErrorRef.current?.('Google không trả về ID token hợp lệ.');
      return;
    }

    googleAuthLog('backend.login_started', { role: googleRoleRef.current });
    void loginWithGoogle({ idToken: response.credential, role: googleRoleRef.current })
      .then((user) => {
        const target = isSafeReturnTo(returnToRef.current) ? returnToRef.current : dashboardPath(user.role);
        googleAuthLog('backend.login_succeeded', { role: user.role, redirectTarget: target });
        window.location.assign(target);
      })
      .catch((reason: unknown) => {
        googleAuthLog('backend.login_failed', getSafeErrorDetails(reason), 'error');
        onErrorRef.current?.(reason instanceof Error ? reason.message : 'Không thể đăng nhập bằng Google.');
      });
  }, []);

  useEffect(() => {
    googleAuthLog('configuration', {
      origin: window.location.origin,
      pathname: window.location.pathname,
      clientId: clientId || '(missing)',
      authMode: mockMode ? 'mock' : 'api',
      intent,
      effectiveDisabled,
      isSecureContext: window.isSecureContext,
      cookieEnabled: navigator.cookieEnabled,
      online: navigator.onLine,
      referrerPolicy: (document as Document & { referrerPolicy?: string }).referrerPolicy || '(browser default)',
    });

    if (mockMode || effectiveDisabled || !clientId) {
      googleAuthLog('initialization.skipped', {
        reason: mockMode ? 'mock_mode' : effectiveDisabled ? 'button_disabled' : 'missing_client_id',
      }, 'warn');
      return;
    }
    let active = true;

    void loadGoogleIdentityServices()
      .then(() => {
        if (!active) {
          googleAuthLog('initialization.skipped', { reason: 'component_unmounted' }, 'warn');
          return;
        }
        if (!window.google) {
          googleAuthLog('initialization.failed', { reason: 'google_api_unavailable_after_script_load' }, 'error');
          return;
        }
        if (initializedRef.current) {
          googleAuthLog('initialization.skipped', { reason: 'already_initialized' });
          return;
        }

        googleAuthLog('initialization.started', { clientId, origin: window.location.origin });
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleGoogleCredential,
        });
        initializedRef.current = true;
        googleAuthLog('initialization.completed', { clientId });
      })
      .catch((reason: unknown) => {
        googleAuthLog('initialization.failed', getSafeErrorDetails(reason), 'error');
        if (active) onErrorRef.current?.(reason instanceof Error ? reason.message : 'Không thể tải Google Identity Services.');
      });

    return () => {
      active = false;
    };
  }, [clientId, effectiveDisabled, handleGoogleCredential, intent, mockMode]);

  useEffect(() => {
    if (mockMode || effectiveDisabled || !clientId) return;
    let active = true;

    void loadGoogleIdentityServices()
      .then(() => {
        if (!active) {
          googleAuthLog('render_button.skipped', { reason: 'component_unmounted' }, 'warn');
          return;
        }
        if (!window.google) {
          googleAuthLog('render_button.failed', { reason: 'google_api_unavailable_after_script_load' }, 'error');
          return;
        }
        if (!officialButtonContainerRef.current) {
          googleAuthLog('render_button.skipped', { reason: 'container_missing' }, 'warn');
          return;
        }
        if (!initializedRef.current) {
          googleAuthLog('initialization.started_from_render_button', { clientId, origin: window.location.origin });
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: handleGoogleCredential,
          });
          initializedRef.current = true;
          googleAuthLog('initialization.completed_from_render_button', { clientId });
        }
        if (renderedButtonRef.current) {
          googleAuthLog('render_button.skipped', { reason: 'already_rendered' });
          return;
        }

        officialButtonContainerRef.current.replaceChildren();
        googleAuthLog('render_button.started', { intent });
        window.google.accounts.id.renderButton(officialButtonContainerRef.current, {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          shape: 'rectangular',
          text: intent === 'register' ? 'signup_with' : 'signin_with',
          width: officialButtonContainerRef.current.offsetWidth || 360,
        });
        renderedButtonRef.current = true;
        setIsGoogleButtonReady(true);
        googleAuthLog('render_button.completed', { intent });
      })
      .catch((reason: unknown) => {
        googleAuthLog('render_button.failed', getSafeErrorDetails(reason), 'error');
        if (active) onErrorRef.current?.(reason instanceof Error ? reason.message : 'Không thể tải Google Identity Services.');
      });

    return () => {
      active = false;
    };
  }, [clientId, effectiveDisabled, handleGoogleCredential, intent, mockMode]);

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

  return (
    <div
      className={`auth-google-official ${isGoogleButtonReady ? 'auth-google-official--ready' : ''}`}
      aria-busy={!isGoogleButtonReady}
      aria-describedby={statusId}
    >
      <div ref={officialButtonContainerRef} className="auth-google-official__button" />
      {!isGoogleButtonReady && (
        <button type="button" className="auth-btn-google" disabled>
          <GoogleMark />
          {intent === 'register' ? 'Đang tải Google...' : 'Đang tải Google...'}
        </button>
      )}
      <span id={statusId} className="auth-google-official__status">
        {isGoogleButtonReady ? 'Google button ready' : 'Loading Google button'}
      </span>
    </div>
  );
}
