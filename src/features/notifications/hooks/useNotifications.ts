import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import {
  getNotificationPreferences,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  notificationStreamUrl,
  updateNotificationPreferences,
} from '../services/notificationsApi';
import type { NotificationFilters, NotificationPreferences, NotificationRecipientRole } from '../types';

const notificationKeys = {
  all: ['notifications'] as const,
  list: (role: NotificationRecipientRole, filters: NotificationFilters) => ['notifications', 'list', role, filters] as const,
  unread: (role: NotificationRecipientRole) => ['notifications', 'unread', role] as const,
  preferences: (role: NotificationRecipientRole) => ['notifications', 'preferences', role] as const,
};

export function useNotifications(role: NotificationRecipientRole, filters: NotificationFilters = {}) {
  return useQuery({
    queryKey: notificationKeys.list(role, filters),
    queryFn: () => getNotifications(role, filters),
  });
}

export function useUnreadNotificationCount(role: NotificationRecipientRole) {
  return useQuery({
    queryKey: notificationKeys.unread(role),
    queryFn: () => getUnreadNotificationCount(role),
    refetchInterval: false,
  });
}

function useInvalidateNotifications() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: notificationKeys.all });
}

export function useMarkNotificationRead(role: NotificationRecipientRole) {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: (notificationId: string) => markNotificationRead(role, notificationId),
    onSuccess: invalidate,
  });
}

export function useMarkAllNotificationsRead(role: NotificationRecipientRole) {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: () => markAllNotificationsRead(role),
    onSuccess: invalidate,
  });
}

export function useNotificationPreferences(role: NotificationRecipientRole) {
  return useQuery({
    queryKey: notificationKeys.preferences(role),
    queryFn: () => getNotificationPreferences(role),
  });
}

export function useUpdateNotificationPreferences(role: NotificationRecipientRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (preferences: NotificationPreferences) => updateNotificationPreferences(role, preferences),
    onSuccess: (preferences) => queryClient.setQueryData(notificationKeys.preferences(role), preferences),
  });
}

export function useNotificationStream(role: NotificationRecipientRole) {
  const queryClient = useQueryClient();
  useEffect(() => {
    const url = notificationStreamUrl();
    if (!url) return undefined;

    let source: EventSource | undefined;
    let pollTimer: number | undefined;
    let reconnectTimer: number | undefined;
    let cancelled = false;
    const invalidate = () => void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    const startFallbackPolling = () => {
      if (!pollTimer) pollTimer = window.setInterval(invalidate, 30_000);
    };
    const stopFallbackPolling = () => {
      if (pollTimer) window.clearInterval(pollTimer);
      pollTimer = undefined;
    };
    const connect = () => {
      source = new EventSource(url, { withCredentials: true });
      source.addEventListener('notification.created', invalidate);
      source.onopen = () => stopFallbackPolling();
      source.onerror = () => {
        source?.close();
        startFallbackPolling();
        if (!cancelled) reconnectTimer = window.setTimeout(connect, 5_000);
      };
    };
    connect();

    return () => {
      cancelled = true;
      source?.close();
      stopFallbackPolling();
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
    };
  }, [queryClient, role]);
}
