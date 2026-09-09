import { Badge, Button, Popover, Tag } from 'antd'
import { BellOutlined } from '@ant-design/icons'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/shared/constants/routes'
import { useNotifications } from '../hooks/useNotifications'
import { NotificationDetail, NotificationItem } from './NotificationItems'
import '../notifications.css'

export function NotificationBell({ triggerIcon }: { triggerIcon?: ReactNode }) {
  const state = useNotifications()
  const [visible, setVisible] = useState(false)
  return <>
    <Popover open={visible} onOpenChange={setVisible} trigger="click" placement="bottomRight" content={
      <div className="notification-popover">
        <div className="notification-popover__header"><strong>Thông báo gần đây</strong><Tag color="orange">Dữ liệu mẫu</Tag></div>
        <div className="notification-popover__list">{state.items.slice(0, 5).map(item =>
          <NotificationItem key={item.id} item={item} onOpen={id => { setVisible(false); state.open(id) }} />)}
          {!state.ready && <p>Đang tải thông tin tài khoản…</p>}</div>
        <div className="notification-popover__header"><Button type="text" disabled={!state.unread} onClick={state.readAll}>Đánh dấu tất cả đã đọc</Button>
          <Link onClick={() => setVisible(false)} to={state.role === 'Student' ? ROUTES.studentNotifications : ROUTES.teacherNotifications}>Xem tất cả</Link></div>
      </div>}>
      <Button type="text" className="notification-bell" aria-label={'Mở thông báo, ' + state.unread + ' chưa đọc'}>
        <Badge count={state.unread} size="small">{triggerIcon ?? <BellOutlined />}</Badge>
      </Button>
    </Popover>
    <NotificationDetail item={state.selected} onClose={state.close} />
  </>
}

