import { apiClient } from '@/services/api/apiClient'
import type { AppNotification, NotificationGroup, NotificationRole } from '../types/notification.types'
import { isNotificationGroup } from '../types/notification.types'

interface NotificationDto {
  notificationId: string
  category: string
  title: string
  summary: string
  content: string
  relatedName: string | null
  createdAt: string
  readAt: string | null
  relatedEntityType?: string | null
  relatedEntityId?: string | null
  classId?: string | null
  conversationId?: string | null
}

interface NotificationListDto {
  items: NotificationDto[]
  page: number
  pageSize: number
  totalCount: number
}

export interface NotificationListResult {
  items: AppNotification[]
  page: number
  pageSize: number
  totalCount: number
}

function mapItem(dto: NotificationDto, role: NotificationRole): AppNotification {
  const group: NotificationGroup = isNotificationGroup(dto.category) ? dto.category : 'membership'
  return {
    id: dto.notificationId,
    role,
    group,
    title: dto.title,
    summary: dto.summary,
    content: dto.content,
    relatedName: dto.relatedName ?? '',
    createdAt: dto.createdAt,
    readAt: dto.readAt,
    relatedEntityType: dto.relatedEntityType ?? null,
    relatedEntityId: dto.relatedEntityId ?? null,
    classId: dto.classId ?? null,
    conversationId: dto.conversationId ?? null,
  }
}

export async function fetchNotifications(params: {
  page: number
  pageSize: number
  category?: string
  readStatus?: string
  role: NotificationRole
}): Promise<NotificationListResult> {
  const response = await apiClient.get<NotificationListDto>('/api/notifications', {
    params: {
      page: params.page,
      pageSize: params.pageSize,
      category: params.category && params.category !== 'all' ? params.category : undefined,
      readStatus: params.readStatus ?? 'all',
    },
  })
  return {
    items: response.data.items.map(item => mapItem(item, params.role)),
    page: response.data.page,
    pageSize: response.data.pageSize,
    totalCount: response.data.totalCount,
  }
}

export async function fetchUnreadCount(): Promise<number> {
  const response = await apiClient.get<{ unreadCount: number }>('/api/notifications/unread-count')
  return response.data.unreadCount
}

export async function fetchNotification(id: string, role: NotificationRole): Promise<AppNotification> {
  const response = await apiClient.get<NotificationDto>(`/api/notifications/${id}`)
  return mapItem(response.data, role)
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiClient.patch(`/api/notifications/${id}/read`)
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiClient.post('/api/notifications/read-all')
}
