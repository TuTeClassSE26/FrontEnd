import { Search } from 'lucide-react'
import { Input, Tag } from 'antd'
import type { ReactNode } from 'react'
import type { TablePaginationConfig } from 'antd'
import type { AdminPagedResult } from '../types/admin.types'

const STATUS_META: Record<string, { label: string; color: string }> = {
  Active: { label: 'Hoạt động', color: 'success' },
  Inactive: { label: 'Tạm ngưng', color: 'default' },
  Banned: { label: 'Đã khoá', color: 'error' },
  Unverified: { label: 'Chưa xác thực', color: 'orange' },
  Draft: { label: 'Nháp', color: 'default' },
  Completed: { label: 'Hoàn thành', color: 'blue' },
  Archived: { label: 'Lưu trữ', color: 'warning' },
  Pending: { label: 'Chờ xử lý', color: 'processing' },
  Approved: { label: 'Đã duyệt', color: 'success' },
  Rejected: { label: 'Từ chối', color: 'error' },
  Paid: { label: 'Đã thanh toán', color: 'success' },
  Creating: { label: 'Đang tạo', color: 'default' },
  Cancelled: { label: 'Đã huỷ', color: 'default' },
  Expired: { label: 'Hết hạn', color: 'warning' },
  NeedsReview: { label: 'Cần kiểm tra', color: 'orange' },
}

export const ROLE_LABELS: Record<string, string> = {
  Admin: 'Quản trị viên',
  Teacher: 'Giáo viên',
  Student: 'Học sinh',
}

export function StatusTag({ status }: { status: string }) {
  const meta = STATUS_META[status]
  return <Tag color={meta?.color ?? 'default'}>{meta?.label ?? status}</Tag>
}

export function VerifyTag({ verified }: { verified: boolean }) {
  return verified ? null : <Tag color="orange">Chưa xác thực</Tag>
}

export const statusOptions = (keys: string[]) => [
  { value: 'all', label: 'Tất cả trạng thái' },
  ...keys.map((key) => ({ value: key, label: STATUS_META[key]?.label ?? key })),
]

export function AdminPageHeader({ title, description, extra }: { title: string; description: string; extra?: ReactNode }) {
  return (
    <header className="admin-page__header">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {extra}
    </header>
  )
}

export function AdminSearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <Input
      allowClear
      className="admin-page__search"
      prefix={<Search />}
      placeholder={placeholder}
      aria-label={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

/** Maps the backend paged envelope onto antd Table pagination props. */
export function toPagination(
  data: AdminPagedResult<unknown> | undefined,
  onChange: (page: number, pageSize: number) => void,
): TablePaginationConfig {
  return {
    current: data?.page ?? 1,
    pageSize: data?.pageSize ?? 10,
    total: data?.totalCount ?? 0,
    showSizeChanger: true,
    pageSizeOptions: [10, 20, 50],
    showTotal: (total) => `${total} bản ghi`,
    onChange,
  }
}
