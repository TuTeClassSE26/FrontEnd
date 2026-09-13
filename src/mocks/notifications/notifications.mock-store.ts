import type { MockNotification, NotificationRole } from '@/features/notifications/types/notification.types'
import { createMockNotifications } from './notifications.mock-data'

const cache = new Map<string, MockNotification[]>()
const listeners = new Set<() => void>()
const empty: MockNotification[] = []
export function notificationKey(userId: string, role: NotificationRole) {
  return 'tuteclass.notifications.v1.' + encodeURIComponent(userId) + '.' + role
}
export function getNotifications(userId: string | undefined, role: NotificationRole): MockNotification[] {
  if (!userId) return empty
  const key = notificationKey(userId, role)
  const existing = cache.get(key)
  if (existing) return existing
  let items = createMockNotifications(role)
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (Array.isArray(saved) && saved.length === 15 && saved.every(item =>
      item && item.role === role && typeof item.id === 'string' && typeof item.title === 'string'
      && typeof item.createdAt === 'string' && typeof item.content === 'string'
      && (item.readAt === null || typeof item.readAt === 'string'))) items = saved
  } catch { /* Session storage may be unavailable. Keep the in-memory demo. */ }
  cache.set(key, items)
  try { sessionStorage.setItem(key, JSON.stringify(items)) } catch { /* In-memory demo remains usable. */ }
  return items
}
export function subscribeNotifications(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export function updateNotifications(userId: string | undefined, role: NotificationRole, action: 'read' | 'all' | 'reset', id?: string) {
  if (!userId) return
  const items = action === 'reset' ? createMockNotifications(role) : getNotifications(userId, role).map(item =>
    !item.readAt && (action === 'all' || item.id === id) ? { ...item, readAt: new Date().toISOString() } : item)
  const key = notificationKey(userId, role)
  cache.set(key, items)
  try { sessionStorage.setItem(key, JSON.stringify(items)) } catch { /* In-memory demo remains usable. */ }
  listeners.forEach(listener => listener())
}

