import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getNotifications, getUnreadNotificationCount, markAllNotificationsRead, markNotificationRead } from '../services/notificationService';
import type { NotificationFilters, NotificationRecipientRole } from '../types/notification.types';
import { notificationKeys } from './notificationQueryKeys';

export function useNotifications(role: NotificationRecipientRole, filters: NotificationFilters = {}) {
  return useQuery({ queryKey: notificationKeys.list(role, filters), queryFn: () => getNotifications(role, filters) });
}
export function useUnreadNotificationCount(role: NotificationRecipientRole) {
  return useQuery({ queryKey: notificationKeys.unread(role), queryFn: () => getUnreadNotificationCount(role), refetchInterval: false });
}
function useInvalidateNotifications() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });
}
export function useMarkNotificationRead(role: NotificationRecipientRole) {
  const invalidate = useInvalidateNotifications();
  return useMutation({ mutationFn: (id: string) => markNotificationRead(role, id), onSuccess: invalidate });
}
export function useMarkAllNotificationsRead(role: NotificationRecipientRole) {
  const invalidate = useInvalidateNotifications();
  return useMutation({ mutationFn: () => markAllNotificationsRead(role), onSuccess: invalidate });
}
