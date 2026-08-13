import { useCallback, useEffect, useRef, useState } from 'react';
import { postLoginNavigation } from '../../../shared/constants/routes';
import { createLogger, createOperationId } from '../../../services/logger';
import { googleIdentityService } from '../services/googleIdentityService';
import { loginWithGoogle } from '../services/authGoogleService';
import type { GoogleOAuthStartInput } from '../types/models/google-auth.models';
import type { GoogleCredentialResponse } from '../types/sdk/google-identity.types';

interface UseGoogleAuthOptions extends GoogleOAuthStartInput {
  disabled?: boolean;
  onError?: (message: string) => void;
}

const logger = createLogger('GoogleAuth');

export function useGoogleAuth({ intent, role, termsAccepted, returnTo, disabled, onError }: UseGoogleAuthOptions) {
  const containerRef = useRef<HTMLDivElement>(null);
  const roleRef = useRef(role);
  const returnToRef = useRef(returnTo);
  const onErrorRef = useRef(onError);
  const [isReady, setIsReady] = useState(false);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const effectiveDisabled = Boolean(disabled || (intent === 'register' && (!role || termsAccepted !== true)));

  useEffect(() => {
    roleRef.current = role;
    returnToRef.current = returnTo;
    onErrorRef.current = onError;
  }, [onError, returnTo, role]);

  const handleCredential = useCallback((response: GoogleCredentialResponse) => {
    const operationId = createOperationId();
    logger.info('credential.received', {
      hasCredential: Boolean(response.credential),
      selectBy: response.select_by,
      role: roleRef.current,
    }, operationId);
    if (!response.credential) {
      logger.error('credential.missing', undefined, operationId);
      onErrorRef.current?.('Google không trả về ID token hợp lệ.');
      return;
    }

    logger.info('backend.login_started', { role: roleRef.current }, operationId);
    void loginWithGoogle({ idToken: response.credential, role: roleRef.current })
      .then((result) => {
        const navigation = postLoginNavigation(result.user.role, returnToRef.current, result.isFirstLogin);
        logger.info('backend.login_succeeded', {
          role: result.user.role,
          isFirstLogin: result.isFirstLogin,
          destination: navigation.kind,
        }, operationId);
        window.location.assign(navigation.path);
      })
      .catch((reason: unknown) => {
        logger.error('backend.login_failed', { error: reason }, operationId);
        onErrorRef.current?.(reason instanceof Error ? reason.message : 'Không thể đăng nhập bằng Google.');
      });
  }, []);

  useEffect(() => {
    if (effectiveDisabled || !clientId) {
      setIsReady(false);
      logger.warn('initialization.skipped', {
        reason: effectiveDisabled ? 'button_disabled' : 'missing_client_id',
        intent,
      });
      return;
    }

    let active = true;
    void googleIdentityService.load()
      .then((googleApi) => {
        if (!active || !containerRef.current) return;
        logger.info('initialization.started', { origin: window.location.origin, intent });
        googleApi.initialize({ client_id: clientId, callback: handleCredential });
        containerRef.current.replaceChildren();
        logger.info('render_button.started', { intent });
        googleApi.renderButton(containerRef.current, {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          shape: 'pill',
          text: intent === 'register' ? 'signup_with' : 'signin_with',
          width: containerRef.current.offsetWidth || 360,
        });
        setIsReady(true);
        logger.info('render_button.completed', { intent });
      })
      .catch((reason: unknown) => {
        logger.error('initialization.failed', { error: reason, intent });
        if (active) onErrorRef.current?.(reason instanceof Error ? reason.message : 'Không thể tải Google Identity Services.');
      });

    return () => {
      active = false;
    };
  }, [clientId, effectiveDisabled, handleCredential, intent]);

  return {
    clientIdMissing: !clientId,
    containerRef,
    effectiveDisabled,
    isReady,
  };
}
