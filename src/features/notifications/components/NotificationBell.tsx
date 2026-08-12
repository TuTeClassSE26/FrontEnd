import { Badge, Button, Popover, Spin } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import type { ReactNode } from 'react';
import type { NotificationBellController } from '../types/notification.types';
import { NotificationList } from './NotificationList';

export function NotificationBell({ flow, triggerIcon }: { flow: NotificationBellController; triggerIcon?: ReactNode }) {
  if (!flow.role) return null;

  const content = flow.isLoading ? <div className="notification-popover-loading"><Spin /></div> : (
    <div className="notification-popover">
      <div className="notification-popover__header">
        <strong>Thông báo gần đây</strong>
        <Button type="link" onClick={flow.showAll}>Xem tất cả</Button>
      </div>
      <NotificationList notifications={flow.notifications.slice(0, 5)} onOpen={(item) => void flow.openNotification(item)} compact />
    </div>
  );

  return (
    <>
      {flow.messageContextHolder}
      <Popover content={content} trigger="click" placement="bottomRight">
        <Button type="text" className="notification-bell" aria-label="Mở thông báo">
          <Badge count={flow.unreadCount} size="small" overflowCount={99}>
            {triggerIcon ?? <BellOutlined />}
          </Badge>
        </Button>
      </Popover>
    </>
  );
}
