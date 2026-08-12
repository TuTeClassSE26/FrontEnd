import { Form, message } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppNotification, NotificationFilters, NotificationPreferences, NotificationRecipientRole } from '../types/notification.types';
import { getNotificationTarget } from '../utils/notificationTarget';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from './useNotificationList';
import { useNotificationPreferences, useUpdateNotificationPreferences } from './useNotificationPreferences';

export function useNotificationCenterFlow(role: NotificationRecipientRole) {
  const [filters, setFilters] = useState<NotificationFilters>({ readState: 'all' });
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [form] = Form.useForm<NotificationPreferences>();
  const navigate = useNavigate();
  const [messageApi, messageContextHolder] = message.useMessage();
  const notifications = useNotifications(role, filters);
  const preferences = useNotificationPreferences(role);
  const markRead = useMarkNotificationRead(role);
  const markAllReadMutation = useMarkAllNotificationsRead(role);
  const updatePreferences = useUpdateNotificationPreferences(role);

  const openNotification = async (notification: AppNotification) => {
    try {
      if (!notification.isRead) await markRead.mutateAsync(notification.id);
    } catch {
      messageApi.error('Không thể cập nhật trạng thái thông báo.');
      return;
    }
    const target = getNotificationTarget(notification, role);
    if (!target) {
      messageApi.warning('Nội dung liên quan không còn khả dụng hoặc bạn không có quyền truy cập.');
      return;
    }
    navigate(target);
  };

  const openPreferences = () => {
    if (preferences.data) form.setFieldsValue(preferences.data);
    setPreferencesOpen(true);
  };

  const savePreferences = async (values: NotificationPreferences) => {
    try {
      await updatePreferences.mutateAsync(values);
      messageApi.success('Đã lưu tùy chọn thông báo.');
      setPreferencesOpen(false);
    } catch {
      messageApi.error('Không thể lưu tùy chọn. Vui lòng thử lại.');
      if (preferences.data) form.setFieldsValue(preferences.data);
    }
  };

  const markAllRead = async () => {
    try {
      await markAllReadMutation.mutateAsync();
      messageApi.success('Đã đánh dấu tất cả thông báo là đã đọc.');
    } catch {
      messageApi.error('Không thể cập nhật thông báo. Vui lòng thử lại.');
    }
  };

  return {
    role, filters, preferencesOpen, form, messageContextHolder, notifications,
    preferences: preferences.data, markAllPending: markAllReadMutation.isPending,
    updatePreferencesPending: updatePreferences.isPending,
    setCategory: (category: NotificationFilters['category']) => setFilters((current) => ({ ...current, category })),
    setReadState: (readState: NonNullable<NotificationFilters['readState']>) => setFilters((current) => ({ ...current, readState })),
    openNotification, openPreferences, closePreferences: () => setPreferencesOpen(false), savePreferences, markAllRead,
  };
}
