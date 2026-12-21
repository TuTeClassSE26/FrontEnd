import axios from 'axios'
import { env } from '@/config/env.config'
import { getTokens, removeTokens, setTokens, type AuthTokens } from './tokenStorage'
import { accountLockedMessage, endSessionForLockedAccount, isAccountLockedError } from './accountLock'

const REFRESH_BEFORE_MS = 60_000
let refreshInFlight: Promise<AuthTokens> | null = null

export class RefreshRejectedError extends Error {}

export function accessExpiresAt(tokens: AuthTokens): number {
  const serverDate = Date.parse(tokens.accessTokenExpiresAt)
  if (Number.isFinite(serverDate)) return serverDate
  try {
    const payload = tokens.accessToken.split('.')[1]
    const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return typeof claims.exp === 'number' ? claims.exp * 1000 : 0
  } catch { return 0 }
}

export function refreshExpiresAt(tokens: AuthTokens): number {
  const value = Date.parse(tokens.refreshTokenExpiresAt)
  return Number.isFinite(value) ? value : 0
}

export function hasRefreshSession(): boolean {
  const tokens = getTokens()
  return !!tokens?.refreshToken && refreshExpiresAt(tokens) > Date.now()
}

export async function ensureFreshTokens(force = false): Promise<AuthTokens | null> {
  const tokens = getTokens()
  if (!tokens) return null
  if (!force && accessExpiresAt(tokens) > Date.now() + REFRESH_BEFORE_MS) return tokens
  if (refreshExpiresAt(tokens) <= Date.now()) {
    removeTokens()
    throw new RefreshRejectedError('Refresh session expired')
  }
  if (!refreshInFlight) {
    const originalRefreshToken = tokens.refreshToken
    refreshInFlight = (async () => {
      try {
        const { data } = await axios.post<AuthTokens>('/api/auth/refresh', { refreshToken: originalRefreshToken }, { baseURL: env.apiUrl, timeout: 15_000 })
        // Logout may have happened while the request was in flight.
        if (getTokens()?.refreshToken !== originalRefreshToken) {
          const latest = getTokens()
          if (!latest) throw new RefreshRejectedError('Session ended during refresh')
          return latest
        }
        setTokens(data)
        return data
      } catch (error) {
        const latest = getTokens()
        if (latest?.refreshToken && latest.refreshToken !== originalRefreshToken) return latest
        if (isAccountLockedError(error)) {
          endSessionForLockedAccount(accountLockedMessage(error))
          throw new RefreshRejectedError('Account locked')
        }
        if (axios.isAxiosError(error) && [400, 401, 403].includes(error.response?.status ?? 0)) {
          removeTokens()
          throw new RefreshRejectedError('Refresh session rejected')
        }
        throw error
      } finally {
        refreshInFlight = null
      }
    })()
  }
  return refreshInFlight
}
