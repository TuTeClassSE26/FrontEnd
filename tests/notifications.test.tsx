import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { createMockNotifications } from '@/mocks/notifications/notifications.mock-data'
import { getNotifications, updateNotifications, notificationKey } from '@/mocks/notifications/notifications.mock-store'
import { NotificationBell } from '@/features/notifications/components/NotificationBell'
import { NotificationCenter } from '@/features/notifications/components/NotificationCenter'
vi.mock('@/features/profile', () => ({ useProfileDetails: () => ({ data: { userId: 'ui-student', roleName: 'Student' } }) }))

describe('notification mock', () => {
  it('provides 15 samples and three per group for each role', () => {
    for (const role of ['Teacher', 'Student'] as const) {
      const items = createMockNotifications(role)
      expect(items).toHaveLength(15)
      expect(new Set(items.map(item => item.id)).size).toBe(15)
      for (const group of new Set(items.map(item => item.group))) expect(items.filter(item => item.group === group)).toHaveLength(3)
      expect(items.filter(item => !item.readAt)).toHaveLength(10)
    }
  })
  it('persists read state and isolates users and roles', () => {
    const first = getNotifications('store-a', 'Teacher').find(item => !item.readAt)!
    updateNotifications('store-a', 'Teacher', 'read', first.id)
    expect(getNotifications('store-a', 'Teacher').find(item => item.id === first.id)?.readAt).toBeTruthy()
    expect(JSON.parse(sessionStorage.getItem(notificationKey('store-a', 'Teacher'))!)).toEqual(getNotifications('store-a', 'Teacher'))
    expect(getNotifications('store-b', 'Teacher').filter(item => !item.readAt)).toHaveLength(10)
    expect(getNotifications('store-a', 'Student').filter(item => !item.readAt)).toHaveLength(10)
    updateNotifications('store-a', 'Teacher', 'all')
    expect(getNotifications('store-a', 'Teacher').every(item => item.readAt)).toBe(true)
    updateNotifications('store-a', 'Teacher', 'reset')
    expect(getNotifications('store-a', 'Teacher').filter(item => !item.readAt)).toHaveLength(10)
  })
  it('opens the student bell without reading and synchronizes mark-all with the center', async () => {
    updateNotifications('ui-student', 'Student', 'reset')
    render(<MemoryRouter><NotificationBell /><NotificationCenter /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Mở thông báo, 10 chưa đọc' }))
    const link = await screen.findByRole('link', { name: 'Xem tất cả' })
    expect(link).toHaveAttribute('href', '/student/notifications')
    expect(screen.getByRole('button', { name: 'Mở thông báo, 10 chưa đọc' })).toBeInTheDocument()
    const popover = link.closest('.notification-popover') as HTMLElement
    expect(popover.querySelectorAll('.notification-item')).toHaveLength(5)
    fireEvent.click(within(popover).getByRole('button', { name: 'Đánh dấu tất cả đã đọc' }))
    expect(screen.getByRole('button', { name: 'Mở thông báo, 0 chưa đọc' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Đặt lại dữ liệu mẫu' }))
    expect(screen.getByRole('button', { name: 'Mở thông báo, 10 chưa đọc' })).toBeInTheDocument()
  }, 20000)
})
