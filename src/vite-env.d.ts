/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_AUTH_MODE?: 'api' | 'mock';
  readonly VITE_NOTIFICATION_MODE?: 'api' | 'mock';
  readonly VITE_CLASS_MODE?: 'api' | 'mock';
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
