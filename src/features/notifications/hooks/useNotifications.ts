import { useState, useSyncExternalStore } from 'react'
import { useProfileDetails } from '@/features/profile'
import { getNotifications, subscribeNotifications, updateNotifications } from '@/mocks/notifications/notifications.mock-store'
import type { NotificationRole } from '../types/notification.types'

export function useNotifications() {
  const profile = useProfileDetails()
  const role: NotificationRole = profile.data?.roleName === 'Student' ? 'Student' : 'Teacher'
  const userId = profile.data?.userId
  const items = useSyncExternalStore(subscribeNotifications, () => getNotifications(userId, role))
  const [selectedId, setSelectedId] = useState<string>()
  return { role, items, ready: Boolean(userId), unread: items.filter(item => !item.readAt).length,
    selected: items.find(item => item.id === selectedId),
    open: (id: string) => { updateNotifications(userId, role, 'read', id); setSelectedId(id) },
    close: () => setSelectedId(undefined),
    readAll: () => updateNotifications(userId, role, 'all'),
    reset: () => { updateNotifications(userId, role, 'reset'); setSelectedId(undefined) },
  }
}

