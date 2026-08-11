import { createLogger } from '../../../shared/services/logger';

export interface GoogleCredentialResponse {
  credential?: string;
  select_by?: string;
}

export interface GoogleButtonOptions {
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  type?: 'standard' | 'icon';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  width?: number;
}

interface GoogleAccountsIdApi {
  initialize: (configuration: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }) => void;
  renderButton: (parent: HTMLElement, options: GoogleButtonOptions) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleAccountsIdApi } };
  }
}

const logger = createLogger('GoogleAuth');
let scriptPromise: Promise<GoogleAccountsIdApi> | null = null;

async function load() {
  if (window.google?.accounts.id) {
    logger.debug('sdk.already_available');
    return window.google.accounts.id;
  }
  if (scriptPromise) {
    logger.debug('sdk.load_in_progress');
    return scriptPromise;
  }

  scriptPromise = new Promise<GoogleAccountsIdApi>((resolve, reject) => {
    const finish = () => {
      if (!window.google?.accounts.id) {
        reject(new Error('Google Identity Services không khả dụng sau khi tải SDK.'));
        return;
      }
      logger.info('sdk.loaded');
      resolve(window.google.accounts.id);
    };
    const fail = () => {
      scriptPromise = null;
      logger.error('sdk.load_failed');
      reject(new Error('Không thể tải Google Identity Services.'));
    };
    const existing = document.querySelector<HTMLScriptElement>('script[data-tuteclass-google-identity]');
    if (existing) {
      existing.addEventListener('load', finish, { once: true });
      existing.addEventListener('error', fail, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset.tuteclassGoogleIdentity = 'true';
    script.addEventListener('load', finish, { once: true });
    script.addEventListener('error', fail, { once: true });
    logger.info('sdk.load_started', { origin: window.location.origin });
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export const googleIdentityService = { load };
