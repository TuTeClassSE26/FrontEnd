import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GuestGuard } from '@/shared/auth/GuestGuard'
import { RoleGuard } from '@/shared/auth/RoleGuard'
import { getCurrentRoles } from '@/shared/auth/authClaims'
import { useSessionStatus } from '@/shared/auth/useSessionStatus'
import { ROLES } from '@/shared/constants/roles'

vi.mock('@/shared/auth/authClaims', () => ({
  getCurrentRoles: vi.fn(),
}))
vi.mock('@/shared/auth/useSessionStatus', () => ({ useSessionStatus: vi.fn() }))

const roles = vi.mocked(getCurrentRoles)
const session = vi.mocked(useSessionStatus)

function renderAt(path: string, element: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path={path} element={element} />
        <Route path="/login" element={<div>login page</div>} />
        <Route path="/forbidden" element={<div>forbidden page</div>} />
        <Route path="/classes" element={<div>teacher classes</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('route guards', () => {
  beforeEach(() => {
    roles.mockReturnValue([])
    session.mockReturnValue({ status: 'unauthenticated', retry: vi.fn() })
  })

  it('redirects an anonymous protected route to login', () => {
    renderAt('/protected', (
      <RoleGuard allowedRoles={[ROLES.teacher]}>
        <div>protected content</div>
      </RoleGuard>
    ))

    expect(screen.getByText('login page')).toBeInTheDocument()
  })

  it('rejects an authenticated user with the wrong role', () => {
    session.mockReturnValue({ status: 'authenticated', retry: vi.fn() })
    roles.mockReturnValue([ROLES.student])

    renderAt('/protected', (
      <RoleGuard allowedRoles={[ROLES.teacher]}>
        <div>protected content</div>
      </RoleGuard>
    ))

    expect(screen.getByText('forbidden page')).toBeInTheDocument()
  })

  it('redirects an authenticated teacher away from guest pages', () => {
    session.mockReturnValue({ status: 'authenticated', retry: vi.fn() })
    roles.mockReturnValue([ROLES.teacher])

    renderAt('/login', (
      <GuestGuard>
        <div>guest content</div>
      </GuestGuard>
    ))

    expect(screen.getByText('teacher classes')).toBeInTheDocument()
  })
})
