import { Badge, Button, List, Tag, Typography } from 'antd';
import type { AppNotification } from '../types/notification.types';
import { notificationCategoryLabel } from '../utils/notificationTarget';

interface NotificationListProps {
  notifications: AppNotification[];
  onOpen: (notification: AppNotification) => void;
  compact?: boolean;
}

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(value));
}

export function NotificationList({ notifications, onOpen, compact = false }: NotificationListProps) {
  if (!notifications.length) {
    return <div className="notification-empty">Không có thông báo phù hợp.</div>;
  }

  return (
    <List
      className={compact ? 'notification-list notification-list--compact' : 'notification-list'}
      dataSource={notifications}
      renderItem={(notification) => (
        <List.Item className={notification.isRead ? '' : 'notification-list__item--unread'}>
          <Button
            type="text"
            className="notification-list__button"
            onClick={() => onOpen(notification)}
            aria-label={`Mở thông báo: ${notification.title}`}
          >
            <Badge dot={!notification.isRead} offset={[-2, 4]}>
              <span className={`notification-list__icon notification-list__icon--${notification.category}`} aria-hidden="true">●</span>
            </Badge>
            <span className="notification-list__content">
              <span className="notification-list__meta">
                <Tag color={notification.priority === 'high' ? 'red' : 'blue'}>{notificationCategoryLabel(notification.category)}</Tag>
                <Typography.Text type="secondary">{formatTimestamp(notification.createdAt)}</Typography.Text>
              </span>
              <strong>{notification.title}</strong>
              <span>{notification.content}</span>
            </span>
          </Button>
        </List.Item>
      )}
    />
  );
}
