import { Tag } from 'antd'
import type { TuitionInvoice } from '../types/tuition.types'
import { formatTuitionCountdown } from '../utils/tuitionPresentation'

export function TuitionStatus({ invoice, now }: { invoice: TuitionInvoice; now?: number }) {
  if (invoice.status === 'Draft') return <Tag>Tạm tính</Tag>
  if (invoice.status === 'Review') {
    const deadline = invoice.reviewDeadline ? Date.parse(invoice.reviewDeadline) : Number.NaN
    if (now !== undefined && Number.isFinite(deadline) && deadline > now)
      return <Tag color="gold">Hạn sửa còn {formatTuitionCountdown(deadline - now)}</Tag>
    return <Tag color="gold">Hạn sửa</Tag>
  }
  if (invoice.status === 'Paid') return <Tag color="green">Đã nộp</Tag>
  if (invoice.status === 'Pending') return <Tag color="blue">Chờ giáo viên xác nhận</Tag>
  if (invoice.isOverdue) return <Tag color="red">Quá hạn</Tag>
  return <Tag color="orange">Chưa nộp</Tag>
}

