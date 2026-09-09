import { CalendarOutlined, FileTextOutlined, TeamOutlined, SendOutlined, TrophyOutlined } from '@ant-design/icons'
import { Drawer, Tag } from 'antd'
import { notificationGroups } from '../types/notification.types'
import type { MockNotification } from '../types/notification.types'
const icons = { membership: TeamOutlined, schedule: CalendarOutlined, assignment: FileTextOutlined, submission: SendOutlined, result: TrophyOutlined }
export function NotificationItem({ item, onOpen }: { item: MockNotification; onOpen: (id: string) => void }) {
  const Icon = icons[item.group]
  return <button type="button" className={'notification-item' + (!item.readAt ? ' notification-item--unread' : '')} onClick={() => onOpen(item.id)}>
    <span className="notification-item__icon"><Icon /></span>
    <span className="notification-item__text"><strong>{item.title}</strong><span>{item.summary}</span>
      <small>{notificationGroups[item.group]} · <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('vi-VN')}</time></small></span>
    {!item.readAt && <span className="notification-item__dot" aria-label="Chưa đọc" />}
  </button>
}
export function NotificationDetail({ item, onClose }: { item?: MockNotification; onClose: () => void }) {
  return <Drawer open={Boolean(item)} onClose={onClose} title="Chi tiết thông báo" size={480} className="notification-detail">
    {item && <><Tag color="orange">Dữ liệu mẫu</Tag><h2>{item.title}</h2><p>{notificationGroups[item.group]} · {item.relatedName}</p>
      <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('vi-VN')}</time><p className="notification-detail__content">{item.content}</p></>}
  </Drawer>
}

