import { Badge, Button, Popover, Spin, message } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../app/providers/AuthProvider';
import type { AppNotification, NotificationRecipientRole } from '../types';
import { getNotificationTarget } from '../notificationTarget';
import { NotificationList } from './NotificationList';
import { useMarkNotificationRead, useNotifications, useUnreadNotificationCount } from '../hooks/useNotificationList';
import { useNotificationStream } from '../hooks/useNotificationStream';

export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messageApi, contextHolder] = message.useMessage();
  const role = user?.role === 'teacher' || user?.role === 'student' ? user.role : null;
  const notifications = useNotifications((role ?? 'student') as NotificationRecipientRole);
  const unread = useUnreadNotificationCount((role ?? 'student') as NotificationRecipientRole);
  const markRead = useMarkNotificationRead((role ?? 'student') as NotificationRecipientRole);
  useNotificationStream((role ?? 'student') as NotificationRecipientRole);

  if (!role) return null;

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

  const content = notifications.isLoading ? <div className="notification-popover-loading"><Spin /></div> : (
    <div className="notification-popover">
      <div className="notification-popover__header">
        <strong>Thông báo gần đây</strong>
        <Button type="link" onClick={() => navigate(`/${role}/notifications`)}>Xem tất cả</Button>
      </div>
      <NotificationList notifications={(notifications.data ?? []).slice(0, 5)} onOpen={(item) => void openNotification(item)} compact />
    </div>
  );

  return (
    <>
      {contextHolder}
      <Popover content={content} trigger="click" placement="bottomRight">
        <Button type="text" className="notification-bell" aria-label="Mở thông báo">
          <Badge count={unread.data ?? 0} size="small" overflowCount={99}>
            <BellOutlined />
          </Badge>
        </Button>
      </Popover>
    </>
  );
}
