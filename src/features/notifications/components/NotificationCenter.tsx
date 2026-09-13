import { Button, Empty, Pagination, Select } from 'antd'
import { useState } from 'react'
import { useNotifications } from '../hooks/useNotifications'
import { notificationGroups } from '../types/notification.types'
import { NotificationDetail, NotificationItem } from './NotificationItems'

export function NotificationCenter() {
  const [group, setGroup] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const state = useNotifications({ page, pageSize: 10, group, status })
  return <section className="notification-center">
    <div className="notification-center__toolbar">
      <Select aria-label="Lọc theo loại thông báo" value={group} onChange={value => { setGroup(value); setPage(1) }}
        options={[{ value: 'all', label: 'Tất cả loại' }, ...Object.entries(notificationGroups).map(([value, label]) => ({ value, label }))]} />
      <Select aria-label="Lọc theo trạng thái đọc" value={status} onChange={value => { setStatus(value); setPage(1) }}
        options={[{ value: 'all', label: 'Tất cả trạng thái' }, { value: 'unread', label: 'Chưa đọc' }, { value: 'read', label: 'Đã đọc' }]} />
      <Button disabled={!state.unread} onClick={state.readAll}>Đánh dấu tất cả đã đọc</Button>
    </div>
    {state.hasNewer && page > 1 && <p><Button type="link" onClick={() => { setPage(1); state.refresh() }}>Có thông báo mới — xem trang đầu</Button></p>}
    {state.errorMessage && <p>{state.errorMessage}</p>}
    {state.items.map(item => <NotificationItem key={item.id} item={item} onOpen={state.open} />)}
    {!state.items.length && <Empty description={state.ready ? 'Không có thông báo phù hợp.' : 'Đang tải thông tin tài khoản…'} />}
    <Pagination current={page} pageSize={10} total={state.totalCount} onChange={setPage} showSizeChanger={false} hideOnSinglePage />
    <NotificationDetail item={state.selected} onClose={state.close} />
  </section>
}
