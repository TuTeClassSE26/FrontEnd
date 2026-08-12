import type { NotificationFilters, NotificationPreferences, NotificationRecipientRole } from '../types/notification.types';
import { mockNotificationService } from './mockNotificationService';
import { notificationApiService } from './notificationApiService';

const notificationMode = import.meta.env.VITE_NOTIFICATION_MODE ?? 'mock';
const isMock = () => notificationMode === 'mock';

export function getNotifications(role: NotificationRecipientRole, filters: NotificationFilters = {}) {
  return isMock() ? mockNotificationService.getNotifications(role, filters) : notificationApiService.getNotifications(filters);
}
export function getUnreadNotificationCount(role: NotificationRecipientRole) {
  return isMock() ? mockNotificationService.getUnreadCount(role) : notificationApiService.getUnreadCount();
}
export function markNotificationRead(role: NotificationRecipientRole, id: string) {
  return isMock() ? mockNotificationService.markRead(role, id) : notificationApiService.markRead(id);
}
export function markAllNotificationsRead(role: NotificationRecipientRole) {
  return isMock() ? mockNotificationService.markAllRead(role) : notificationApiService.markAllRead();
}
export function getNotificationPreferences(role: NotificationRecipientRole) {
  return isMock() ? mockNotificationService.getPreferences(role) : notificationApiService.getPreferences();
}
export function updateNotificationPreferences(role: NotificationRecipientRole, preferences: NotificationPreferences) {
  return isMock() ? mockNotificationService.updatePreferences(role, preferences) : notificationApiService.updatePreferences(preferences);
}
export function notificationStreamUrl() { return isMock() ? null : notificationApiService.streamUrl(); }
