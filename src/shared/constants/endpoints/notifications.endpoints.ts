/** Provisional paths until Notifications is published in the Backend OpenAPI contract. */
export const NOTIFICATION_ENDPOINTS = {
  list: '/api/notifications',
  unreadCount: '/api/notifications/unread-count',
  markRead: (notificationId: string) => `/api/notifications/${encodeURIComponent(notificationId)}/read`,
  markAllRead: '/api/notifications/mark-all-read',
  preferences: '/api/notifications/preferences',
  stream: '/api/notifications/stream',
} as const;
