import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from 'antd'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { adminApi } from '@/features/administration/api/admin.api'
import AdminUsersPage from '@/features/administration/pages/AdminUsersPage'
import type { AdminUser, AdminUserDetail } from '@/features/administration/types/admin.types'

vi.mock('@/features/administration/api/admin.api', () => ({
  adminApi: { userStats: vi.fn(), users: vi.fn(), userDetail: vi.fn(), sendPasswordReset: vi.fn(), updateUserStatus: vi.fn() },
}))
vi.mock('@/features/profile', () => ({ useProfileDetails: () => ({ data: { userId: 'admin-1' } }) }))

const student: AdminUser = {
  userId: 'u1', fullName: 'Học Sinh A', email: 'a@x.vn', phone: null, avatarUrl: null, roleName: 'Student',
  status: 'Active', emailVerified: true, createdAt: '2026-10-01T00:00:00Z', lastLoginAt: null,
}
const detail = { ...student, totalClassesTaught: null, totalClassesEnrolled: 0 } as AdminUserDetail

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <App><MemoryRouter><AdminUsersPage /></MemoryRouter></App>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.mocked(adminApi.userStats).mockReset().mockResolvedValue({
    teachers: { count: 24, newThisWeek: 3, trend: [20, 21, 24], recent: ['Hà'] },
    students: { count: 104, newThisWeek: 21, trend: [80, 90, 104], recent: ['Minh'] },
    unverified: 7,
    banned: 2,
  } as never)
  vi.mocked(adminApi.users).mockReset().mockResolvedValue({ items: [student], page: 1, pageSize: 10, totalCount: 1 } as never)
  vi.mocked(adminApi.userDetail).mockReset().mockResolvedValue(detail)
  vi.mocked(adminApi.sendPasswordReset).mockReset().mockResolvedValue({ success: true, expiresInMinutes: 10, message: 'ok' })
  vi.mocked(adminApi.updateUserStatus).mockReset().mockResolvedValue({})
})

describe('AdminUsersPage', () => {
  it('has no per-row action buttons: no "Chi tiết", no "Xoá"', async () => {
    renderPage()
    await screen.findByText('Học Sinh A')
    expect(screen.queryByRole('button', { name: 'Chi tiết' })).not.toBeInTheDocument()
    expect(screen.queryByText('Xoá')).not.toBeInTheDocument()
  })

  it('opens the panel when anywhere on the row is clicked', async () => {
    renderPage()
    await userEvent.click(await screen.findByText('a@x.vn'))
    expect(await screen.findByText('Thông tin người dùng')).toBeInTheDocument()
    expect(adminApi.userDetail).toHaveBeenCalledWith('u1')
  })

  it('has no reset-password button in the panel', async () => {
    renderPage()
    await userEvent.click(await screen.findByText('Học Sinh A'))
    await screen.findByRole('button', { name: 'Khoá tài khoản' })
    expect(screen.queryByRole('button', { name: 'Gửi mã đặt lại mật khẩu' })).not.toBeInTheDocument()
  })

  it('locks the account from the panel', async () => {
    renderPage()
    await userEvent.click(await screen.findByText('Học Sinh A'))
    await userEvent.click(await screen.findByRole('button', { name: 'Khoá tài khoản' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Xác nhận' }))
    await waitFor(() => expect(adminApi.updateUserStatus).toHaveBeenCalledWith('u1', 'Banned'))
  })

  it('filters the table by role when a stats tile is clicked, and clears on second click', async () => {
    renderPage()
    const tile = await screen.findByRole('button', { name: /Giáo viên/ })
    await userEvent.click(tile)
    await waitFor(() => expect(adminApi.users).toHaveBeenLastCalledWith(expect.objectContaining({ role: 'Teacher', page: 1 })))
    await userEvent.click(tile)
    await waitFor(() => expect(adminApi.users).toHaveBeenLastCalledWith(expect.objectContaining({ role: 'all' })))
  })

  it('filters unverified accounts from the chip', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /Chưa xác thực 7/ }))
    await waitFor(() => expect(adminApi.users).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'Unverified' })))
  })
})
