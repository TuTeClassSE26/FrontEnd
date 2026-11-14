import { Card, Select, Table, Tabs, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { formatCurrency } from '@/shared/utils/formatCurrency'
import { formatDate } from '@/shared/utils/formatDate'
import '@/features/administration/administration.css'
import { AdminPageHeader, AdminSearchInput, StatusTag, statusOptions, toPagination } from '../components/adminShared'
import { useAdminAiRequests, useAdminSubscriptions } from '../hooks/useAdmin'
import type { AdminAiRequest, AdminSubscriptionOrder } from '../types/admin.types'

const dateTime = (value: string | null) => (value ? formatDate(value, 'DD/MM/YYYY HH:mm') : '—')
const person = (name: string, email: string) => (
  <div><div>{name}</div><div style={{ color: '#58708e', fontSize: 12 }}>{email}</div></div>
)

function SubscriptionsTab() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const debouncedSearch = useDebounce(search.trim(), 400)
  const { data, isLoading, isFetching, error } = useAdminSubscriptions({ page, pageSize, search: debouncedSearch, status })

  const columns: ColumnsType<AdminSubscriptionOrder> = [
    { title: 'Mã đơn', dataIndex: 'orderCode' },
    { title: 'Giáo viên', key: 'teacher', render: (_, o) => person(o.teacherFullName, o.teacherEmail) },
    {
      title: 'Gói',
      key: 'plan',
      render: (_, o) => <div>{o.planName} <Tag color={o.allowsAi ? 'purple' : 'default'}>{o.allowsAi ? 'Có AI' : 'Không AI'}</Tag><div style={{ color: '#58708e', fontSize: 12 }}>{o.durationMonths} tháng</div></div>,
    },
    { title: 'Số tiền', dataIndex: 'amountVnd', align: 'right', render: (v: number) => formatCurrency(v) },
    { title: 'Trạng thái', dataIndex: 'status', render: (s: string) => <StatusTag status={s} /> },
    { title: 'Thanh toán lúc', dataIndex: 'paidAt', render: dateTime },
    { title: 'Hết hạn', dataIndex: 'expiresAt', render: dateTime },
  ]

  return (
    <>
      <div className="admin-page__toolbar">
        <AdminSearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Tìm theo giáo viên hoặc mã đơn..." />
        <Select value={status} options={statusOptions(['Pending', 'Paid', 'Cancelled', 'Expired', 'NeedsReview'])} onChange={(v) => { setStatus(v); setPage(1) }} style={{ width: 200 }} />
      </div>
      <div className="admin-page__table">
        <Table<AdminSubscriptionOrder>
          rowKey="subscriptionOrderId"
          columns={columns}
          dataSource={data?.items}
          loading={isLoading || isFetching}
          locale={{ emptyText: error ? getApiErrorMessage(error, 'Không tải được danh sách đơn đăng ký.') : 'Chưa có đơn đăng ký nào' }}
          pagination={toPagination(data, (p, s) => { setPage(p); setPageSize(s) })}
          scroll={{ x: 'max-content' }}
        />
      </div>
    </>
  )
}

function AiRequestsTab() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const debouncedSearch = useDebounce(search.trim(), 400)
  const { data, isLoading, isFetching, error } = useAdminAiRequests({ page, pageSize, search: debouncedSearch })

  const columns: ColumnsType<AdminAiRequest> = [
    { title: 'Người dùng', key: 'user', render: (_, r) => person(r.userFullName, r.userEmail) },
    { title: 'Tính năng', dataIndex: 'featureType', render: (v: string) => <Tag>{v}</Tag> },
    { title: 'Token', dataIndex: 'tokenUsed', align: 'right', render: (v: number) => v.toLocaleString('vi-VN') },
    { title: 'Chi phí', dataIndex: 'cost', align: 'right', render: (v: number | null) => (v === null ? '—' : `$${v.toFixed(4)}`) },
    { title: 'Thời gian', dataIndex: 'createdAt', render: dateTime },
  ]

  return (
    <>
      <div className="admin-page__toolbar">
        <AdminSearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Tìm theo tên hoặc email..." />
      </div>
      <div className="admin-page__table">
        <Table<AdminAiRequest>
          rowKey="aiRequestId"
          columns={columns}
          dataSource={data?.items}
          loading={isLoading || isFetching}
          locale={{ emptyText: error ? getApiErrorMessage(error, 'Không tải được lượt dùng AI.') : 'Chưa có lượt dùng AI nào' }}
          pagination={toPagination(data, (p, s) => { setPage(p); setPageSize(s) })}
          scroll={{ x: 'max-content' }}
        />
      </div>
    </>
  )
}

export default function AdminBillingPage() {
  return (
    <main className="admin-page">
      <AdminPageHeader title="Gói đăng ký & AI" description="Theo dõi đơn đăng ký của giáo viên và lượt sử dụng AI." />
      <Card className="admin-page__card" styles={{ body: { padding: 0 } }}>
        <Tabs
          style={{ padding: '0 20px' }}
          items={[
            { key: 'subscriptions', label: 'Đơn đăng ký', children: <SubscriptionsTab /> },
            { key: 'ai', label: 'Lượt dùng AI', children: <AiRequestsTab /> },
          ]}
        />
      </Card>
    </main>
  )
}
