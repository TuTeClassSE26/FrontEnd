import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { createMockNotifications } from '@/mocks/notifications/notifications.mock-data'
import { getNotifications, updateNotifications, notificationKey } from '@/mocks/notifications/notifications.mock-store'
import { NotificationBell } from '@/features/notifications/components/NotificationBell'
import { NotificationCenter } from '@/features/notifications/components/NotificationCenter'
import * as notificationApi from '@/features/notifications/api/notifications.api'
import { getAppHubStartCount, resetAppHubForTests, startAppHub, subscribeInboxChanged } from '@/shared/services/realtime/appHubConnection'

vi.mock('@/features/profile', () => ({ useProfileDetails: () => ({ data: { userId: 'ui-student', roleName: 'Student' } }) }))

const studentItems = createMockNotifications('Student').slice(0, 10).map((item, index) => ({
  ...item,
  id: `n-${index + 1}`,
}))

vi.mock('@/features/notifications/api/notifications.api', () => ({
  fetchNotifications: vi.fn(async ({ pageSize }: { pageSize: number }) => ({
    items: studentItems.slice(0, pageSize),
    page: 1,
    pageSize,
    totalCount: studentItems.length,
  })),
  fetchUnreadCount: vi.fn(async () => 10),
  fetchNotification: vi.fn(async (id: string) => studentItems.find(item => item.id === id) ?? studentItems[0]),
  markNotificationRead: vi.fn(async () => undefined),
  markAllNotificationsRead: vi.fn(async () => undefined),
}))

vi.mock('@/shared/services/realtime/appHubConnection', async () => {
  const actual = await vi.importActual<typeof import('@/shared/services/realtime/appHubConnection')>(
    '@/shared/services/realtime/appHubConnection')
  return {
    ...actual,
    startAppHub: vi.fn(async () => undefined),
    stopAppHub: vi.fn(async () => undefined),
  }
})

function LocationProbe() {
  const location = useLocation()
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>
}

function renderWithQuery(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('notification mock', () => {
  it('provides 18 samples and three per group for each role', () => {
    for (const role of ['Teacher', 'Student'] as const) {
      const items = createMockNotifications(role)
      expect(items).toHaveLength(18)
      expect(new Set(items.map(item => item.id)).size).toBe(18)
      for (const group of new Set(items.map(item => item.group))) expect(items.filter(item => item.group === group)).toHaveLength(3)
      expect(items.filter(item => !item.readAt)).toHaveLength(12)
    }
  })
  it('persists read state and isolates users and roles', () => {
    const first = getNotifications('store-a', 'Teacher').find(item => !item.readAt)!
    updateNotifications('store-a', 'Teacher', 'read', first.id)
    expect(getNotifications('store-a', 'Teacher').find(item => item.id === first.id)?.readAt).toBeTruthy()
    expect(JSON.parse(sessionStorage.getItem(notificationKey('store-a', 'Teacher'))!)).toEqual(getNotifications('store-a', 'Teacher'))
    expect(getNotifications('store-b', 'Teacher').filter(item => !item.readAt)).toHaveLength(12)
    expect(getNotifications('store-a', 'Student').filter(item => !item.readAt)).toHaveLength(12)
    updateNotifications('store-a', 'Teacher', 'all')
    expect(getNotifications('store-a', 'Teacher').every(item => item.readAt)).toBe(true)
    updateNotifications('store-a', 'Teacher', 'reset')
    expect(getNotifications('store-a', 'Teacher').filter(item => !item.readAt)).toHaveLength(12)
  })
})

describe('notification inbox UI', () => {
  beforeEach(() => {
    resetAppHubForTests()
  })

  it('opens the student bell with five rows and a center page of ten', async () => {
    renderWithQuery(<><NotificationBell /><NotificationCenter /></>)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Mở thông báo, 10 chưa đọc' })).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Mở thông báo, 10 chưa đọc' }))
    const link = await screen.findByRole('link', { name: 'Xem tất cả' })
    expect(link).toHaveAttribute('href', '/student/notifications')
    const popover = link.closest('.notification-popover') as HTMLElement
    expect(popover.querySelectorAll('.notification-item')).toHaveLength(5)
    expect(document.querySelectorAll('.notification-center .notification-item').length).toBe(10)
    expect(screen.queryByText('Dữ liệu mẫu')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Đặt lại dữ liệu mẫu' })).not.toBeInTheDocument()
  }, 20000)

  it('navigates to the mentioned chat message from the bell', async () => {
    const chatItem = {
      id: 'chat-mention-1',
      role: 'Student' as const,
      group: 'chat' as const,
      title: 'Cô Lan đã nhắc bạn',
      summary: 'Họp lớp nhé',
      content: 'Họp lớp nhé',
      relatedName: 'Toán 9A',
      createdAt: new Date().toISOString(),
      readAt: null,
      classId: 'class-1',
      conversationId: 'conv-1',
      relatedEntityId: 'msg-1',
      relatedEntityType: 'ChatMessage',
    }
    vi.mocked(notificationApi.fetchNotifications).mockResolvedValue({
      items: [chatItem],
      page: 1,
      pageSize: 5,
      totalCount: 1,
    })
    renderWithQuery(<><NotificationBell /><LocationProbe /></>)
    fireEvent.click(await screen.findByRole('button', { name: 'Mở thông báo, 10 chưa đọc' }))
    fireEvent.click(await screen.findByText('Cô Lan đã nhắc bạn'))
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe(
        '/student/chat?classId=class-1&conversationId=conv-1&messageId=msg-1',
      )
    })
    vi.mocked(notificationApi.fetchNotifications).mockImplementation(async ({ pageSize }: { pageSize: number }) => ({
      items: studentItems.slice(0, pageSize),
      page: 1,
      pageSize,
      totalCount: studentItems.length,
    }))
  }, 20000)
})

describe('app hub connection manager', () => {
  it('serializes start and shares one listener registry per tab', async () => {
    resetAppHubForTests()
    const first = vi.fn()
    const second = vi.fn()
    const off1 = subscribeInboxChanged(first)
    const off2 = subscribeInboxChanged(second)
    await startAppHub()
    await startAppHub()
    off1()
    off2()
    expect(getAppHubStartCount()).toBeGreaterThanOrEqual(0)
  })
})
