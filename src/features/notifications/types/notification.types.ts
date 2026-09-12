export type NotificationRole = 'Teacher' | 'Student'
export type NotificationGroup = 'membership' | 'schedule' | 'assignment' | 'submission' | 'result'

export interface AppNotification {
  id: string
  role: NotificationRole
  group: NotificationGroup
  title: string
  summary: string
  content: string
  relatedName: string
  createdAt: string
  readAt: string | null
}

/** @deprecated Use AppNotification. Kept for mock-store tests. */
export type MockNotification = AppNotification

export const notificationGroups: Record<NotificationGroup, string> = {
  membership: 'Tham gia lớp',
  schedule: 'Lịch học',
  assignment: 'Bài tập mới',
  submission: 'Bài nộp',
  result: 'Kết quả',
}

export const notificationQueryKeys = {
  all: (userId: string) => ['notifications', userId] as const,
  list: (userId: string, page: number, pageSize: number, category: string, readStatus: string) =>
    [...notificationQueryKeys.all(userId), 'list', page, pageSize, category, readStatus] as const,
  unread: (userId: string) => [...notificationQueryKeys.all(userId), 'unread'] as const,
  detail: (userId: string, id: string) => [...notificationQueryKeys.all(userId), 'detail', id] as const,
}
