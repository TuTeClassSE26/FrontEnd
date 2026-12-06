import { CalendarOutlined, CommentOutlined, FileTextOutlined, ReadOutlined, TeamOutlined, SendOutlined, TrophyOutlined, WarningOutlined } from '@ant-design/icons'
import { Drawer } from 'antd'
import { notificationGroups } from '../types/notification.types'
import type { AppNotification } from '../types/notification.types'
const icons = {
  membership: TeamOutlined,
  schedule: CalendarOutlined,
  assignment: FileTextOutlined,
  submission: SendOutlined,
  result: TrophyOutlined,
  chat: CommentOutlined,
  attendance: WarningOutlined,
  material: ReadOutlined,
}
export function NotificationItem({ item, onOpen, unread = !item.readAt }: { item: AppNotification; onOpen: (id: string) => void; unread?: boolean }) {
  const Icon = icons[item.group]
  return <button type="button" className={'notification-item' + (unread ? ' notification-item--unread' : '')} onClick={() => onOpen(item.id)}>
    <span className="notification-item__icon"><Icon /></span>
    <span className="notification-item__text"><strong>{item.title}</strong><span>{item.summary}</span>
      <small><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('vi-VN')}</time></small></span>
    {unread && <span className="notification-item__dot" aria-label="Chưa đọc" />}
  </button>
}
export function NotificationDetail({ item, onClose }: { item?: AppNotification; onClose: () => void }) {
  return <Drawer open={Boolean(item)} onClose={onClose} title="Chi tiết thông báo" size={480} className="notification-detail">
    {item && <><h2>{item.title}</h2><p>{notificationGroups[item.group]} · {item.relatedName}</p>
      <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('vi-VN')}</time><p className="notification-detail__content">{item.content}</p></>}
  </Drawer>
}
