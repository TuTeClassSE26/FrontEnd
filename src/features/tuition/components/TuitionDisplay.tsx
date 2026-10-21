import { Tag } from 'antd'
import type { TuitionInvoice } from '../types/tuition.types'

export function TuitionStatus({ invoice }: { invoice: TuitionInvoice }) {
  if (invoice.status === 'Draft') return <Tag>Tạm tính</Tag>
  if (invoice.status === 'Review') return <Tag color="blue">Hạn sửa</Tag>
  if (invoice.status === 'Paid') return <Tag color="green">Đã nộp</Tag>
  if (invoice.status === 'Pending') return <Tag color="blue">Chờ giáo viên xác nhận</Tag>
  if (invoice.isOverdue) return <Tag color="red">Quá hạn</Tag>
  return <Tag color="orange">Chưa nộp</Tag>
}

