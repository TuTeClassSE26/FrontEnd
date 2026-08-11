import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { clearAuthTokens, readAuthTokens, writeAuthTokens } from './authTokenStorage';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

export interface PingResponse {
  message: string;
  timestampUtc: string;
}

interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
  refreshTokenExpiresAt: string;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _authRetry?: boolean;
}

const authRefreshExcludedPaths = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/refresh',
  '/api/auth/logout',
  '/api/auth/google',
  '/api/auth/email-verification',
  '/api/auth/verify-email',
  '/api/auth/forgot-password',
  '/api/auth/reset-password',
];

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: 'application/json' },
  timeout: 15_000,
});

let refreshPromise: Promise<string> | null = null;

function canRefreshRequest(config: RetryableRequestConfig | undefined) {
  if (!config || config._authRetry) return false;
  const path = config.url ?? '';
  return !authRefreshExcludedPaths.some((excludedPath) => path.startsWith(excludedPath));
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  const tokens = readAuthTokens();
  if (!tokens?.refreshToken) throw new Error('Missing refresh token.');

  refreshPromise = refreshClient
    .post<RefreshResponse>('/api/auth/refresh', { refreshToken: tokens.refreshToken })
    .then(({ data }) => {
      writeAuthTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        accessTokenExpiresAt: data.accessTokenExpiresAt,
        refreshTokenExpiresAt: data.refreshTokenExpiresAt,
      });
      return data.accessToken;
    })
    .catch((error) => {
      clearAuthTokens();
      window.dispatchEvent(new Event('tuteclass:unauthorized'));
      throw error;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
  },
  timeout: 15_000,
});

apiClient.interceptors.request.use((config) => {
  const accessToken = readAuthTokens()?.accessToken;
  if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryableRequestConfig | undefined;
    if (error.response?.status === 401 && readAuthTokens() && canRefreshRequest(config)) {
      config!._authRetry = true;
      try {
        const accessToken = await refreshAccessToken();
        config!.headers.set('Authorization', `Bearer ${accessToken}`);
        return apiClient.request(config!);
      } catch {
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  },
);

export async function getApiHealth(signal?: AbortSignal): Promise<PingResponse> {
  const response = await apiClient.get<PingResponse>('/api/Health/ping', { signal });
  return response.data;
}

export { API_BASE_URL };
