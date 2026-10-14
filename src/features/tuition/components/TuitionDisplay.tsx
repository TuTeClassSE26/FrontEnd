import { Tag } from 'antd'
import type { TuitionInvoice } from '../types/tuition.types'

export function TuitionStatus({ invoice }: { invoice: TuitionInvoice }) {
  if (invoice.status === 'Draft' || invoice.status === 'Review')
    return <Tag color={invoice.status === 'Review' ? 'blue' : 'default'}>{invoice.status === 'Review' ? 'Chờ kiểm tra · Tạm tính' : 'Tạm tính'}</Tag>
  return <><Tag color={invoice.status === 'Paid' ? 'green' : invoice.status === 'Pending' ? 'blue' : 'orange'}>
    {invoice.status === 'Paid' ? 'Đã nộp' : invoice.status === 'Pending' ? 'Chờ giáo viên xác nhận' : 'Chưa nộp'}
  </Tag>{invoice.status === 'Unpaid' && invoice.publishedAt && <Tag color="blue">Đã phát hành</Tag>}{invoice.isOverdue && invoice.status !== 'Pending' && <Tag color="red">Quá hạn</Tag>}</>
}

