import axios from 'axios'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ensureFreshTokens, RefreshRejectedError } from '@/services/auth/sessionRefresh'
import { getTokens, setTokens, type AuthTokens } from '@/services/auth/tokenStorage'
import { RoleGuard } from '@/shared/auth/RoleGuard'
import { ROLES } from '@/shared/constants/roles'

function token(expiresAt: number) {
  return `header.${btoa(JSON.stringify({ exp: Math.floor(expiresAt / 1000), role: 'Teacher' }))}.signature`
}

function storedTokens(accessOffsetMs: number, refreshOffsetMs = 86_400_000): AuthTokens {
  return {
    accessToken: token(Date.now() + accessOffsetMs),
    refreshToken: 'refresh-original',
    accessTokenExpiresAt: new Date(Date.now() + accessOffsetMs).toISOString(),
    refreshTokenExpiresAt: new Date(Date.now() + refreshOffsetMs).toISOString(),
  }
}

describe('session refresh', () => {
  beforeEach(() => { localStorage.clear(); vi.restoreAllMocks() })

  it('renews an expired access token once for concurrent callers', async () => {
    setTokens(storedTokens(-1_000))
    const renewed = { ...storedTokens(900_000), refreshToken: 'refresh-rotated' }
    const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: renewed })

    const [first, second] = await Promise.all([ensureFreshTokens(), ensureFreshTokens()])

    expect(post).toHaveBeenCalledTimes(1)
    expect(first?.refreshToken).toBe('refresh-rotated')
    expect(second?.refreshToken).toBe('refresh-rotated')
    expect(getTokens()?.refreshToken).toBe('refresh-rotated')
  })

  it('restores a protected route on reload instead of sending the user to login', async () => {
    setTokens(storedTokens(-1_000))
    vi.spyOn(axios, 'post').mockResolvedValue({ data: storedTokens(900_000) })

    render(<MemoryRouter initialEntries={['/teacher']}><Routes><Route path="/teacher" element={<RoleGuard allowedRoles={[ROLES.teacher]}><div>Teacher workspace</div></RoleGuard>} /><Route path="/login" element={<div>Login screen</div>} /></Routes></MemoryRouter>)

    expect(await screen.findByText('Teacher workspace')).toBeInTheDocument()
    expect(screen.queryByText('Login screen')).not.toBeInTheDocument()
  })

  it('keeps stored credentials after a transient network failure', async () => {
    setTokens(storedTokens(-1_000))
    vi.spyOn(axios, 'post').mockRejectedValue(new Error('network unavailable'))

    await expect(ensureFreshTokens()).rejects.toThrow('network unavailable')
    expect(getTokens()?.refreshToken).toBe('refresh-original')
  })

  it('ends the session when the refresh token is rejected', async () => {
    setTokens(storedTokens(-1_000))
    vi.spyOn(axios, 'post').mockRejectedValue({ isAxiosError: true, response: { status: 401 } })

    await expect(ensureFreshTokens()).rejects.toBeInstanceOf(RefreshRejectedError)
    expect(getTokens()).toBeNull()
  })
})
