import { planName } from '../utils/planNames'
import { Alert, App, Button, Card, Popconfirm, Select, Space, Table, Tabs, Tag, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { formatCurrency } from '@/shared/utils/formatCurrency'
import { formatDate } from '@/shared/utils/formatDate'
import '@/features/administration/administration.css'
import { adminApi } from '../api/admin.api'
import { PlansTab } from '../components/AdminAiCredits'
import { AdminPageHeader, AdminSearchInput, StatusTag, toPagination } from '../components/adminShared'
import { useAdminAiRequests, useAdminMutation, useAdminSubscriptions } from '../hooks/useAdmin'
import type { AdminAiRequest, AdminSubscriptionOrder } from '../types/admin.types'

const dateTime = (value: string | null) => (value ? formatDate(value, 'DD/MM/YYYY HH:mm') : '—')
const person = (name: string, email: string) => (
  <div><div>{name}</div><div style={{ color: '#58708e', fontSize: 12 }}>{email}</div></div>
)

const REVIEW_REASONS: Record<string, string> = {
  LATE_PAYMENT: 'Thanh toán sau khi đơn đã hết hạn',
  PAYMENT_AMOUNT_MISMATCH: 'Số tiền thanh toán không khớp',
  PARTIAL_OR_UNSETTLED_PAYMENT: 'Thanh toán thiếu hoặc chưa hoàn tất',
  ADMIN_APPROVED: 'Quản trị viên đã duyệt',
  ADMIN_REJECTED: 'Quản trị viên đã từ chối',
}

const ORDER_FILTERS = [
  { value: 'all', label: 'Tất cả trạng thái' },
  { value: 'Paid', label: 'Đã thanh toán' },
  { value: 'NeedsReview', label: 'Cần xử lý' },
  { value: 'Unsuccessful', label: 'Chưa thành công' },
]

/** "ADMIN_APPROVED:LATE_PAYMENT" → "Quản trị viên đã duyệt · Thanh toán sau khi đơn đã hết hạn" */
const describeReason = (reason: string | null) =>
  reason ? reason.split(':').map((part) => REVIEW_REASONS[part] ?? part).join(' · ') : null

function SubscriptionsTab() {
  const { message } = App.useApp()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const debouncedSearch = useDebounce(search.trim(), 400)
  const { data, isLoading, isFetching, error } = useAdminSubscriptions({ page, pageSize, search: debouncedSearch, status })
  const review = useAdminMutation((v: { id: string; approve: boolean }) =>
    v.approve ? adminApi.approveSubscription(v.id) : adminApi.rejectSubscription(v.id))

  const needsReview = data?.items.some((o) => o.status === 'NeedsReview') ?? false

  const decide = async (order: AdminSubscriptionOrder, approve: boolean) => {
    try {
      await review.mutateAsync({ id: order.subscriptionOrderId, approve })
      message.success(approve ? 'Đã duyệt đơn và kích hoạt gói cho giáo viên.' : 'Đã từ chối đơn.')
    } catch (err) {
      message.error(getApiErrorMessage(err, 'Không thể xử lý đơn.'))
    }
  }

  const columns: ColumnsType<AdminSubscriptionOrder> = [
    { title: 'Mã đơn', dataIndex: 'orderCode' },
    { title: 'Giáo viên', key: 'teacher', render: (_, o) => person(o.teacherFullName, o.teacherEmail) },
    {
      title: 'Gói',
      key: 'plan',
      render: (_, o) => planName(o.planCode, o.planName),
    },
    {
      title: 'Số tiền',
      key: 'amount',
      align: 'right',
      render: (_, o) => (
        <div>
          <div>{formatCurrency(o.amountVnd)}</div>
          {o.paidAmountVnd !== o.amountVnd && (o.paidAmountVnd > 0 || o.status === 'NeedsReview') ? (
            <div style={{ color: '#d4380d', fontSize: 12 }}>Đã nhận {formatCurrency(o.paidAmountVnd)}</div>
          ) : null}
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      render: (_, o) => {
        const reason = describeReason(o.reviewReason)
        return reason ? <Tooltip title={reason}><span><StatusTag status={o.status} /></span></Tooltip> : <StatusTag status={o.status} />
      },
    },
    { title: 'Thanh toán lúc', dataIndex: 'paidAt', render: dateTime },
    { title: 'Hết hạn', dataIndex: 'expiresAt', render: dateTime },
    {
      title: 'Đối soát',
      key: 'review',
      render: (_, o) => (o.status === 'NeedsReview' ? (
        <Space size={4}>
          <Popconfirm
            title="Duyệt đơn này?"
            description="Gói sẽ được kích hoạt cho giáo viên ngay."
            okText="Duyệt"
            cancelText="Huỷ"
            onConfirm={() => decide(o, true)}
          >
            <Button size="small" type="link" disabled={review.isPending}>Duyệt</Button>
          </Popconfirm>
          <Popconfirm
            title="Từ chối đơn này?"
            description="Gói sẽ không được kích hoạt. Hoàn tiền (nếu có) xử lý ngoài hệ thống."
            okText="Từ chối"
            cancelText="Huỷ"
            okButtonProps={{ danger: true }}
            onConfirm={() => decide(o, false)}
          >
            <Button size="small" type="link" danger disabled={review.isPending}>Từ chối</Button>
          </Popconfirm>
        </Space>
      ) : '—'),
    },
  ]

  return (
    <>
      {needsReview ? (
        <Alert
          style={{ margin: '12px 0 0' }}
          type="warning"
          showIcon
          message="Có đơn cần đối soát. Hãy kiểm tra giao dịch trên PayOS trước khi duyệt hoặc từ chối."
        />
      ) : null}
      <div className="admin-page__toolbar">
        <AdminSearchInput value={search} onChange={(v) => { setSearch(v); setPage(1) }} placeholder="Tìm theo giáo viên hoặc mã đơn..." />
        <Select value={status} options={ORDER_FILTERS} onChange={(v) => { setStatus(v); setPage(1) }} style={{ width: 200 }} />
      </div>
      <div className="admin-page__table">
        <Table<AdminSubscriptionOrder>
          rowKey="subscriptionOrderId"
          // The decision column only matters while some order is waiting for an admin.
          columns={needsReview ? columns : columns.filter((column) => column.key !== 'review')}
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
      <AdminPageHeader title="Gói đăng ký & AI" description="Theo dõi đơn đăng ký, lượt sử dụng AI và cấu hình điểm AI của từng gói." />
      <Card className="admin-page__card" styles={{ body: { padding: 0 } }}>
        <Tabs
          style={{ padding: '0 20px' }}
          items={[
            { key: 'subscriptions', label: 'Đơn đăng ký', children: <SubscriptionsTab /> },
            { key: 'ai', label: 'Lượt dùng AI', children: <AiRequestsTab /> },
            { key: 'plans', label: 'Gói & điểm AI', children: <PlansTab /> },
          ]}
        />
      </Card>
    </main>
  )
}
