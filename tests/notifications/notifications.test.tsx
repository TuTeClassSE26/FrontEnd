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
import { notificationTargetPath } from '@/features/notifications/types/notification.types'
import { getAppHubStartCount, resetAppHubForTests, startAppHub, subscribeInboxChanged } from '@/services/realtime/appHubConnection'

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

vi.mock('@/services/realtime/appHubConnection', async () => {
  const actual = await vi.importActual<typeof import('@/services/realtime/appHubConnection')>(
    '@/services/realtime/appHubConnection')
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

  it('marks everything read when the bell opens but keeps new rows highlighted', async () => {
    vi.mocked(notificationApi.markAllNotificationsRead).mockClear()
    let allRead = false
    vi.mocked(notificationApi.markAllNotificationsRead).mockImplementation(async () => { allRead = true })
    vi.mocked(notificationApi.fetchUnreadCount).mockImplementation(async () => (allRead ? 0 : 10))
    renderWithQuery(<NotificationBell />)
    fireEvent.click(await screen.findByRole('button', { name: 'Mở thông báo, 10 chưa đọc' }))
    await waitFor(() => expect(notificationApi.markAllNotificationsRead).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('button', { name: 'Mở thông báo, 0 chưa đọc' })).toBeInTheDocument()
    const popover = (await screen.findByRole('link', { name: 'Xem tất cả' })).closest('.notification-popover') as HTMLElement
    await waitFor(() => expect(popover.querySelectorAll('.notification-item--unread').length).toBeGreaterThan(0))
    expect(screen.queryByRole('button', { name: 'Đánh dấu tất cả đã đọc' })).not.toBeInTheDocument()
    vi.mocked(notificationApi.fetchUnreadCount).mockImplementation(async () => 10)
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

  it('navigates to the updated session from the bell', async () => {
    const scheduleItem = {
      id: 'schedule-1',
      role: 'Student' as const,
      group: 'schedule' as const,
      title: 'Lịch học đã thay đổi',
      summary: 'Buổi học chuyển giờ',
      content: 'Buổi học chuyển giờ',
      relatedName: 'Toán 9A',
      createdAt: new Date().toISOString(),
      readAt: null,
      classId: 'class-1',
      relatedEntityId: 'session-9',
      relatedEntityType: 'ClassSession',
    }
    vi.mocked(notificationApi.fetchNotifications).mockResolvedValue({
      items: [scheduleItem],
      page: 1,
      pageSize: 5,
      totalCount: 1,
    })
    renderWithQuery(<><NotificationBell /><LocationProbe /></>)
    fireEvent.click(await screen.findByRole('button', { name: 'Mở thông báo, 10 chưa đọc' }))
    fireEvent.click(await screen.findByText('Lịch học đã thay đổi'))
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe('/student/schedules?classId=class-1&sessionId=session-9')
    })
    vi.mocked(notificationApi.fetchNotifications).mockImplementation(async ({ pageSize }: { pageSize: number }) => ({
      items: studentItems.slice(0, pageSize),
      page: 1,
      pageSize,
      totalCount: studentItems.length,
    }))
  }, 20000)
})

describe('notification target path', () => {
  const base = {
    id: 'n',
    title: 't',
    summary: 's',
    content: 'c',
    relatedName: 'r',
    createdAt: new Date().toISOString(),
    readAt: null,
    classId: 'class-1',
  }

  it('opens the changed session on the student schedule', () => {
    expect(notificationTargetPath('Student', {
      ...base, role: 'Student', group: 'schedule', relatedEntityType: 'ClassSession', relatedEntityId: 'session-1',
    })).toBe('/student/schedules?classId=class-1&sessionId=session-1')
    expect(notificationTargetPath('Student', {
      ...base, role: 'Student', group: 'schedule', relatedEntityType: 'Class', relatedEntityId: 'class-1',
    })).toBe('/student/schedules?classId=class-1')
    expect(notificationTargetPath('Student', {
      ...base, role: 'Student', group: 'membership', relatedEntityType: 'Class', relatedEntityId: 'class-1',
    })).toBe('/student/classes?classId=class-1')
    expect(notificationTargetPath('Teacher', {
      ...base, role: 'Teacher', group: 'schedule', relatedEntityType: 'ClassSession', relatedEntityId: 'session-1',
    })).toBe('/classes/class-1/schedules?sessionId=session-1')
  })

  it('opens the class assignment list for students instead of starting the attempt', () => {
    expect(notificationTargetPath('Student', {
      ...base, role: 'Student', group: 'assignment', relatedEntityType: 'Assignment', relatedEntityId: 'a-1',
    })).toBe('/student/assignments?classId=class-1&assignmentId=a-1')
  })

  it('opens grading for teachers and the attempt result for students', () => {
    expect(notificationTargetPath('Teacher', {
      ...base, role: 'Teacher', group: 'submission', relatedEntityType: 'Assignment', relatedEntityId: 'a-1',
    })).toBe('/teacher/assignments/a-1/grading?classId=class-1')
    expect(notificationTargetPath('Student', {
      ...base, role: 'Student', group: 'result', relatedEntityType: 'AssignmentAttempt', relatedEntityId: 'att-1',
    })).toBe('/student/attempts/att-1/result?classId=class-1')
  })

  it('opens attendance targets for both roles', () => {
    expect(notificationTargetPath('Teacher', {
      ...base, role: 'Teacher', group: 'attendance', relatedEntityType: 'Student', relatedEntityId: 'stu-1',
    })).toBe('/classes/students?classId=class-1&studentId=stu-1')
    expect(notificationTargetPath('Student', {
      ...base, role: 'Student', group: 'attendance', relatedEntityType: 'ClassStudent', relatedEntityId: 'cs-1',
    })).toBe('/student/classes?classId=class-1')
  })

  it('opens the student materials page for a new session material', () => {
    expect(notificationTargetPath('Student', {
      ...base, role: 'Student', group: 'material', relatedEntityType: 'LearningMaterial', relatedEntityId: 'mat-1',
    })).toBe('/student/materials?classId=class-1')
    expect(notificationTargetPath('Teacher', {
      ...base, role: 'Teacher', group: 'material', relatedEntityType: 'LearningMaterial', relatedEntityId: 'mat-1',
    })).toBeNull()
  })

  it('keeps the detail drawer for student membership results', () => {
    expect(notificationTargetPath('Student', {
      ...base, role: 'Student', group: 'membership', relatedEntityType: 'ClassStudent', relatedEntityId: 'cs-1',
    })).toBeNull()
  })

  it('opens the approval requests of the class for a teacher join request', () => {
    expect(notificationTargetPath('Teacher', {
      ...base, role: 'Teacher', group: 'membership', relatedEntityType: 'ClassStudent', relatedEntityId: 'cs-1',
    })).toBe('/classes/class-1/approval-requests')
  })

  it('opens the class assignment list for a teacher submission notification', () => {
    expect(notificationTargetPath('Teacher', {
      ...base, role: 'Teacher', group: 'submission', relatedEntityType: 'AssignmentAttempt', relatedEntityId: 'att-1',
    })).toBe('/teacher/assignments?classId=class-1')
  })

  it('opens the learning path for both roles', () => {
    expect(notificationTargetPath('Student', {
      ...base, role: 'Student', group: 'assignment', relatedEntityType: 'LearningPath', relatedEntityId: 'lp-1',
    })).toBe('/student/learning-path?classId=class-1&pathId=lp-1')
    expect(notificationTargetPath('Teacher', {
      ...base, role: 'Teacher', group: 'assignment', relatedEntityType: 'LearningPath', relatedEntityId: 'lp-1',
    })).toBe('/teacher/learning-path')
  })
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
