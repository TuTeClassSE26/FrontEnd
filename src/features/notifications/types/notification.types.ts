import { chatConversationPath } from '@/shared/constants/routes'

export type NotificationRole = 'Teacher' | 'Student'
export type NotificationGroup = 'membership' | 'schedule' | 'assignment' | 'submission' | 'result' | 'chat'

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
  relatedEntityType?: string | null
  relatedEntityId?: string | null
  classId?: string | null
  conversationId?: string | null
}

/** @deprecated Use AppNotification. Kept for mock-store tests. */
export type MockNotification = AppNotification

export const notificationGroups: Record<NotificationGroup, string> = {
  membership: 'Tham gia lớp',
  schedule: 'Lịch học',
  assignment: 'Bài tập mới',
  submission: 'Bài nộp',
  result: 'Kết quả',
  chat: 'Nhắc trong chat',
}

export function isNotificationGroup(value: string): value is NotificationGroup {
  return value in notificationGroups
}

export function notificationChatPath(roleName: string, item: AppNotification) {
  if (item.group !== 'chat' || !item.classId || !item.conversationId || !item.relatedEntityId) return null
  return chatConversationPath(roleName, item.classId, item.conversationId, item.relatedEntityId)
}

export const notificationQueryKeys = {
  all: (userId: string) => ['notifications', userId] as const,
  list: (userId: string, page: number, pageSize: number, category: string, readStatus: string) =>
    [...notificationQueryKeys.all(userId), 'list', page, pageSize, category, readStatus] as const,
  unread: (userId: string) => [...notificationQueryKeys.all(userId), 'unread'] as const,
  detail: (userId: string, id: string) => [...notificationQueryKeys.all(userId), 'detail', id] as const,
}
