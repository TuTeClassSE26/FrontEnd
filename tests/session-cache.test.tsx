import { describe, expect, it } from 'vitest'
import {
  getAccessToken,
  getTokens,
  removeTokens,
  setTokens,
} from '@/services/auth/tokenStorage'

const tokens = {
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  accessTokenExpiresAt: '2026-08-20T00:00:00Z',
  refreshTokenExpiresAt: '2026-09-20T00:00:00Z',
}

describe('session token cache', () => {
  it('stores and restores the complete token pair', () => {
    setTokens(tokens)

    expect(getTokens()).toEqual(tokens)
    expect(getAccessToken()).toBe('access-token')
  })

  it('returns null for invalid cached data', () => {
    localStorage.setItem('tuteclass.auth.tokens', '{"accessToken":1}')

    expect(getTokens()).toBeNull()
  })

  it('clears the cached session', () => {
    setTokens(tokens)
    removeTokens()

    expect(getTokens()).toBeNull()
  })
})
