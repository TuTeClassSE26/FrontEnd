import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { clearAuthTokens, readAuthTokens, writeAuthTokens } from './authTokenStorage';
import { createLogger, createOperationId, safeRequestPath } from './logger';
import type { PingResponse } from '../api/generated/health.schema';
import type { AuthResponseDto } from '../api/generated/auth.schema';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

export interface ApiHealth {
  message: string;
  timestampUtc: string;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _authRetry?: boolean;
  _logMeta?: {
    operationId: string;
    startedAt: number;
  };
}

const apiLogger = createLogger('ApiClient');
const sessionLogger = createLogger('AuthSession');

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

  const operationId = createOperationId();
  const startedAt = performance.now();
  sessionLogger.info('refresh.started', undefined, operationId);

  refreshPromise = refreshClient
    .post<AuthResponseDto>('/api/auth/refresh', { refreshToken: tokens.refreshToken })
    .then(({ data }) => {
      const accessToken = requireRefreshString(data.accessToken, 'accessToken');
      const refreshToken = requireRefreshString(data.refreshToken, 'refreshToken');
      const accessTokenExpiresAt = requireRefreshDate(data.accessTokenExpiresAt, 'accessTokenExpiresAt');
      const refreshTokenExpiresAt = requireRefreshDate(data.refreshTokenExpiresAt, 'refreshTokenExpiresAt');
      writeAuthTokens({
        accessToken,
        refreshToken,
        accessTokenExpiresAt,
        refreshTokenExpiresAt,
      });
      sessionLogger.info('refresh.succeeded', { durationMs: Math.round(performance.now() - startedAt) }, operationId);
      return accessToken;
    })
    .catch((error) => {
      clearAuthTokens();
      window.dispatchEvent(new Event('tuteclass:unauthorized'));
      sessionLogger.error('refresh.failed', {
        durationMs: Math.round(performance.now() - startedAt),
        status: axios.isAxiosError(error) ? error.response?.status : undefined,
        error,
      }, operationId);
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
  const requestConfig = config as RetryableRequestConfig;
  if (!requestConfig._logMeta) {
    requestConfig._logMeta = {
      operationId: createOperationId(),
      startedAt: performance.now(),
    };
    apiLogger.info('request.started', {
      method: config.method?.toUpperCase(),
      path: safeRequestPath(config.url),
    }, requestConfig._logMeta.operationId);
  }
  const accessToken = readAuthTokens()?.accessToken;
  if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    const config = response.config as RetryableRequestConfig;
    const meta = config._logMeta;
    apiLogger.info('request.succeeded', {
      method: config.method?.toUpperCase(),
      path: safeRequestPath(config.url),
      status: response.status,
      durationMs: meta ? Math.round(performance.now() - meta.startedAt) : undefined,
    }, meta?.operationId);
    return response;
  },
  async (error: AxiosError) => {
    const config = error.config as RetryableRequestConfig | undefined;
    if (error.response?.status === 401 && readAuthTokens() && canRefreshRequest(config)) {
      config!._authRetry = true;
      apiLogger.warn('request.retrying_after_401', {
        method: config?.method?.toUpperCase(),
        path: safeRequestPath(config?.url),
      }, config?._logMeta?.operationId);
      try {
        const accessToken = await refreshAccessToken();
        config!.headers.set('Authorization', `Bearer ${accessToken}`);
        return apiClient.request(config!);
      } catch {
        return Promise.reject(error);
      }
    }

    const meta = config?._logMeta;
    apiLogger.error('request.failed', {
      method: config?.method?.toUpperCase(),
      path: safeRequestPath(config?.url),
      status: error.response?.status,
      durationMs: meta ? Math.round(performance.now() - meta.startedAt) : undefined,
      error: {
        name: error.name,
        message: error.message,
      },
    }, meta?.operationId);

    return Promise.reject(error);
  },
);

export async function getApiHealth(signal?: AbortSignal): Promise<ApiHealth> {
  const response = await apiClient.get<PingResponse>('/api/Health/ping', { signal });
  if (typeof response.data.message !== 'string' || typeof response.data.timestampUtc !== 'string') {
    throw new Error('Phản hồi health check không hợp lệ.');
  }
  return {
    message: response.data.message,
    timestampUtc: response.data.timestampUtc,
  };
}

function requireRefreshString(value: string | null | undefined, field: string) {
  if (typeof value !== 'string' || !value) throw new Error(`Invalid refresh response field: ${field}.`);
  return value;
}

function requireRefreshDate(value: string | null | undefined, field: string) {
  const result = requireRefreshString(value, field);
  if (Number.isNaN(Date.parse(result))) throw new Error(`Invalid refresh response field: ${field}.`);
  return result;
}

export { API_BASE_URL };
