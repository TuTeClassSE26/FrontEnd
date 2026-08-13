import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import {
  clearAuthTokens,
  readAuthTokens,
  releaseAuthRefreshLock,
  tryAcquireAuthRefreshLock,
  waitForAuthTokenUpdate,
  writeAuthTokens,
} from './authTokenStorage';
import { createLogger, createOperationId, safeRequestPath } from './logger';
import type { AuthResponseDto } from '../shared/api/generated/auth.schema';
import { AUTH_ENDPOINTS } from '../shared/constants/endpoints';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _authRetry?: boolean;
  _logMeta?: {
    operationId: string;
    startedAt: number;
  };
}

const apiLogger = createLogger('ApiClient');
const sessionLogger = createLogger('AuthSession');

const authRefreshExcludedPaths = Object.values(AUTH_ENDPOINTS);

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: 'application/json' },
  timeout: 15_000,
});

let refreshPromise: Promise<string> | null = null;
const refreshLockOwnerId = typeof crypto !== 'undefined' && 'randomUUID' in crypto
  ? crypto.randomUUID()
  : `tab-${Math.random().toString(36).slice(2)}`;

function canRefreshRequest(config: RetryableRequestConfig | undefined) {
  if (!config || config._authRetry) return false;
  const path = config.url ?? '';
  return !authRefreshExcludedPaths.some((excludedPath) => path.startsWith(excludedPath));
}

async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  const tokens = readAuthTokens();
  if (!tokens?.refreshToken) throw new Error('Missing refresh token.');

  refreshPromise = refreshAcrossTabs(tokens)
    .then((accessToken) => accessToken)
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

async function refreshAcrossTabs(tokens: NonNullable<ReturnType<typeof readAuthTokens>>) {
  if (!tryAcquireAuthRefreshLock(refreshLockOwnerId)) {
    const updatedTokens = await waitForAuthTokenUpdate(tokens.refreshToken);
    if (updatedTokens) return updatedTokens.accessToken;
    if (!tryAcquireAuthRefreshLock(refreshLockOwnerId)) throw new Error('Timed out waiting for another tab to refresh the session.');
  }

  const operationId = createOperationId();
  const startedAt = performance.now();
  sessionLogger.info('refresh.started', undefined, operationId);

  try {
    return await refreshClient
      .post<AuthResponseDto>(AUTH_ENDPOINTS.refresh, { refreshToken: tokens.refreshToken })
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
      sessionLogger.error('refresh.failed', {
        durationMs: Math.round(performance.now() - startedAt),
        status: axios.isAxiosError(error) ? error.response?.status : undefined,
        error,
      }, operationId);
      throw error;
    });
  } finally {
    releaseAuthRefreshLock(refreshLockOwnerId);
  }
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
