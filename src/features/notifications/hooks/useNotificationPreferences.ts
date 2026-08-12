import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getNotificationPreferences, updateNotificationPreferences } from '../services/notificationService';
import type { NotificationPreferences, NotificationRecipientRole } from '../types/notification.types';
import { notificationKeys } from './notificationQueryKeys';

export function useNotificationPreferences(role: NotificationRecipientRole) {
  return useQuery({ queryKey: notificationKeys.preferences(role), queryFn: () => getNotificationPreferences(role) });
}
export function useUpdateNotificationPreferences(role: NotificationRecipientRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (preferences: NotificationPreferences) => updateNotificationPreferences(role, preferences),
    onSuccess: (preferences) => queryClient.setQueryData(notificationKeys.preferences(role), preferences),
  });
}
