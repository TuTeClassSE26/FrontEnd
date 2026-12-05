import axios from 'axios'
import { env } from '@/config/env.config'
import { getTokens, removeTokens } from '@/services/auth/tokenStorage'
import { accessExpiresAt, ensureFreshTokens, RefreshRejectedError } from '@/services/auth/sessionRefresh'

interface RetryableRequest { _authRetry?: boolean }

export const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
})

apiClient.interceptors.request.use(async config => {
  const isAuthRequest = config.url?.startsWith('/api/auth/')
  if (!isAuthRequest && getTokens()) {
    try {
      const tokens = await ensureFreshTokens()
      if (tokens) config.headers.Authorization = `Bearer ${tokens.accessToken}`
    } catch (error) {
      if (error instanceof RefreshRejectedError) throw error
      // A transient refresh failure must not discard an access token that still works.
      const tokens = getTokens()
      if (tokens && accessExpiresAt(tokens) > Date.now()) config.headers.Authorization = `Bearer ${tokens.accessToken}`
      else throw error
    }
  }

  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers.delete === 'function') config.headers.delete('Content-Type')
    else delete config.headers['Content-Type']
  }
  return config
})

apiClient.interceptors.response.use(
  response => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) return Promise.reject(error)
    const request = error.config as (typeof error.config & RetryableRequest) | undefined
    if (!request || request._authRetry || request.url?.startsWith('/api/auth/')) return Promise.reject(error)
    // A guest has no session to refresh or to end: let the caller handle the 401 where it is.
    if (!getTokens()) return Promise.reject(error)
    request._authRetry = true
    try {
      const latest = getTokens()
      const sentToken = String(request.headers?.Authorization ?? '').replace(/^Bearer\s+/i, '')
      const tokens = latest?.accessToken && latest.accessToken !== sentToken ? latest : await ensureFreshTokens(true)
      if (!tokens) throw new RefreshRejectedError('No refresh session')
      request.headers.Authorization = `Bearer ${tokens.accessToken}`
      return apiClient.request(request)
    } catch (refreshError) {
      if (refreshError instanceof RefreshRejectedError) {
        removeTokens()
        if (window.location.pathname !== '/login') window.location.assign('/login')
      }
      return Promise.reject(refreshError)
    }
  },
)
