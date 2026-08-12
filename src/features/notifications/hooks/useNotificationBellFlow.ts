import { message } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import type { AppNotification, NotificationRecipientRole } from '../types/notification.types';
import { getNotificationTarget } from '../utils/notificationTarget';
import { useMarkNotificationRead, useNotifications, useUnreadNotificationCount } from './useNotificationList';
import { useNotificationStream } from './useNotificationStream';

export function useNotificationBellFlow() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messageApi, messageContextHolder] = message.useMessage();
  const role = user?.role === 'teacher' || user?.role === 'student' ? user.role : null;
  const effectiveRole = (role ?? 'student') as NotificationRecipientRole;
  const notifications = useNotifications(effectiveRole);
  const unread = useUnreadNotificationCount(effectiveRole);
  const markRead = useMarkNotificationRead(effectiveRole);
  useNotificationStream(effectiveRole);

  const openNotification = async (notification: AppNotification) => {
    if (!role) return;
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

  return {
    role,
    notifications: notifications.data ?? [],
    isLoading: notifications.isLoading,
    unreadCount: unread.data ?? 0,
    messageContextHolder,
    openNotification,
    showAll: () => { if (role) navigate(`/${role}/notifications`); },
  };
}
