import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { notificationStreamUrl } from '../services/notificationService';
import type { NotificationRecipientRole } from '../types/notification.types';
import { notificationKeys } from './notificationQueryKeys';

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
    const startPolling = () => { if (!pollTimer) pollTimer = window.setInterval(invalidate, 30_000); };
    const stopPolling = () => { if (pollTimer) window.clearInterval(pollTimer); pollTimer = undefined; };
    const connect = () => {
      source = new EventSource(url, { withCredentials: true });
      source.addEventListener('notification.created', invalidate);
      source.onopen = stopPolling;
      source.onerror = () => { source?.close(); startPolling(); if (!cancelled) reconnectTimer = window.setTimeout(connect, 5_000); };
    };
    connect();
    return () => { cancelled = true; source?.close(); stopPolling(); if (reconnectTimer) window.clearTimeout(reconnectTimer); };
  }, [queryClient, role]);
}
