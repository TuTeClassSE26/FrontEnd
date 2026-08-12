import { NOTIFICATION_ENDPOINTS } from '../../../shared/constants/endpoints';
import { apiClient } from '../../../services/apiClient';
import type { AppNotification, NotificationFilters, NotificationPreferences } from '../types/notification.types';

/** Provisional adapter: these response shapes are not generated until Backend publishes the tag. */
export const notificationApiService = {
  async getNotifications(filters: NotificationFilters) { return (await apiClient.get<AppNotification[]>(NOTIFICATION_ENDPOINTS.list, { params: filters })).data; },
  async getUnreadCount() { return (await apiClient.get<{ count: number }>(NOTIFICATION_ENDPOINTS.unreadCount)).data.count; },
  async markRead(id: string) { await apiClient.patch(NOTIFICATION_ENDPOINTS.markRead(id)); },
  async markAllRead() { await apiClient.post(NOTIFICATION_ENDPOINTS.markAllRead); },
  async getPreferences() { return (await apiClient.get<NotificationPreferences>(NOTIFICATION_ENDPOINTS.preferences)).data; },
  async updatePreferences(preferences: NotificationPreferences) { return (await apiClient.patch<NotificationPreferences>(NOTIFICATION_ENDPOINTS.preferences, preferences)).data; },
  streamUrl() { return `${apiClient.defaults.baseURL}${NOTIFICATION_ENDPOINTS.stream}`; },
};
