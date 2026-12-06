import { Badge, Button, Popover } from 'antd'
import { BellOutlined } from '@ant-design/icons'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '@/shared/constants/routes'
import { useNotifications } from '../hooks/useNotifications'
import { NotificationDetail, NotificationItem } from './NotificationItems'
import '../notifications.css'

export function NotificationBell({ triggerIcon }: { triggerIcon?: ReactNode }) {
  const state = useNotifications({ page: 1, pageSize: 5 })
  const [visible, setVisible] = useState(false)
  // Ids that were unread when the bell opened: they stay highlighted for this opening only.
  const [freshIds, setFreshIds] = useState<Set<string>>(() => new Set())
  return <>
    <Popover open={visible} onOpenChange={open => {
      setVisible(open)
      if (open) void state.onBellOpen().then(setFreshIds)
      else setFreshIds(new Set())
    }} trigger="click" placement="bottomRight" content={
      <div className="notification-popover">
        <div className="notification-popover__header"><strong>Thông báo gần đây</strong></div>
        {state.errorMessage && <p>{state.errorMessage}</p>}
        <div className="notification-popover__list">{state.items.map(item =>
          <NotificationItem key={item.id} item={item} unread={!item.readAt || freshIds.has(item.id)} onOpen={id => { setVisible(false); state.open(id) }} />)}
          {!state.ready && <p>Đang tải thông tin tài khoản…</p>}
          {state.ready && !state.items.length && !state.errorMessage && <p>Không có thông báo mới.</p>}</div>
        <div className="notification-popover__header notification-popover__footer">
          <Link onClick={() => setVisible(false)} to={state.role === 'Student' ? ROUTES.studentNotifications : ROUTES.teacherNotifications}>Xem tất cả</Link></div>
      </div>}>
      <Button type="text" className="notification-bell" aria-label={'Mở thông báo, ' + state.unread + ' chưa đọc'}>
        <Badge count={state.unread} size="small">{triggerIcon ?? <BellOutlined />}</Badge>
      </Button>
    </Popover>
    <NotificationDetail item={state.selected} onClose={state.close} />
  </>
}
