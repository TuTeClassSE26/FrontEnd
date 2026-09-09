import { Button, Empty, Pagination, Select, Tag } from 'antd'
import { useState } from 'react'
import { useNotifications } from '../hooks/useNotifications'
import { notificationGroups } from '../types/notification.types'
import { NotificationDetail, NotificationItem } from './NotificationItems'

export function NotificationCenter() {
  const state = useNotifications()
  const [group, setGroup] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const filtered = state.items.filter(item => (group === 'all' || item.group === group) &&
    (status === 'all' || (status === 'read' ? Boolean(item.readAt) : !item.readAt)))
  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / 10)))
  return <section className="notification-center">
    <div className="notification-center__toolbar">
      <Tag color="orange">Dữ liệu mẫu</Tag>
      <Select aria-label="Lọc theo loại thông báo" value={group} onChange={value => { setGroup(value); setPage(1) }}
        options={[{ value: 'all', label: 'Tất cả loại' }, ...Object.entries(notificationGroups).map(([value, label]) => ({ value, label }))]} />
      <Select aria-label="Lọc theo trạng thái đọc" value={status} onChange={value => { setStatus(value); setPage(1) }}
        options={[{ value: 'all', label: 'Tất cả trạng thái' }, { value: 'unread', label: 'Chưa đọc' }, { value: 'read', label: 'Đã đọc' }]} />
      <Button disabled={!state.unread} onClick={state.readAll}>Đánh dấu tất cả đã đọc</Button>
      <Button disabled={!state.ready} onClick={() => { state.reset(); setPage(1); setGroup('all'); setStatus('all') }}>Đặt lại dữ liệu mẫu</Button>
    </div>
    {filtered.slice((current - 1) * 10, current * 10).map(item => <NotificationItem key={item.id} item={item} onOpen={state.open} />)}
    {!filtered.length && <Empty description={state.ready ? 'Không có thông báo phù hợp.' : 'Đang tải thông tin tài khoản…'} />}
    <Pagination current={current} pageSize={10} total={filtered.length} onChange={setPage} showSizeChanger={false} hideOnSinglePage />
    <NotificationDetail item={state.selected} onClose={state.close} />
  </section>
}

