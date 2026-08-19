import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/services/api/apiClient'
import {
  forgotPassword,
  login,
  readPendingVerification,
  register,
} from '@/features/auth/api/auth.api'
import { getTokens } from '@/services/auth/tokenStorage'

vi.mock('@/services/api/apiClient', () => ({
  apiClient: {
    post: vi.fn(),
  },
}))

const post = vi.mocked(apiClient.post)

describe('auth API contract', () => {
  beforeEach(() => {
    post.mockReset()
  })

  it('normalizes login credentials and caches returned tokens', async () => {
    const response = {
      accessToken: 'access',
      refreshToken: 'refresh',
      accessTokenExpiresAt: '2026-08-20T00:00:00Z',
      refreshTokenExpiresAt: '2026-09-20T00:00:00Z',
      user: {
        userId: 'user-1',
        fullName: 'Teacher',
        email: 'teacher@example.com',
        roleName: 'Teacher',
        isFirstLogin: false,
      },
    }
    post.mockResolvedValueOnce({ data: response })

    await login({ email: ' Teacher@Example.com ', password: 'Secret123!' })

    expect(post).toHaveBeenCalledWith('/api/auth/login', {
      email: 'teacher@example.com',
      password: 'Secret123!',
    })
    expect(getTokens()).toMatchObject({ accessToken: 'access', refreshToken: 'refresh' })
  })

  it('normalizes registration data and caches verification context', async () => {
    post.mockResolvedValueOnce({
      data: {
        userId: 'user-2',
        fullName: 'Nguyen Van A',
        email: 'student@example.com',
        roleName: 'Student',
        emailVerified: false,
        emailVerificationExpiresAt: '2026-08-20T00:00:00Z',
        resendAvailableAt: '2026-08-19T03:00:00Z',
        createdAt: '2026-08-19T02:00:00Z',
      },
    })

    await register({
      fullName: '  Nguyen   Van A ',
      email: ' Student@Example.com ',
      password: 'Secret123!',
      role: 'student',
      termsAccepted: true,
    })

    expect(post).toHaveBeenCalledWith('/api/auth/register', expect.objectContaining({
      fullName: 'Nguyen Van A',
      email: 'student@example.com',
      role: 'Student',
    }))
    expect(readPendingVerification()?.email).toBe('student@example.com')
  })

  it('stores a normalized password recovery context', async () => {
    post.mockResolvedValueOnce({
      data: {
        otpExpiresInMinutes: 5,
        otpExpiresAt: '2026-08-19T03:00:00Z',
        resendAvailableAt: '2026-08-19T02:01:00Z',
      },
    })

    await forgotPassword(' Student@Example.com ')

    expect(post).toHaveBeenCalledWith('/api/auth/forgot-password', {
      email: 'student@example.com',
    })
    expect(JSON.parse(sessionStorage.getItem('tuteclass.password-reset') ?? 'null'))
      .toMatchObject({ email: 'student@example.com' })
  })
})
