import type { NotificationFilters, NotificationRecipientRole } from '../types/notification.types';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (role: NotificationRecipientRole, filters: NotificationFilters) => ['notifications', 'list', role, filters] as const,
  unread: (role: NotificationRecipientRole) => ['notifications', 'unread', role] as const,
  preferences: (role: NotificationRecipientRole) => ['notifications', 'preferences', role] as const,
};
