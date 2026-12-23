import { useEffect, useState } from 'react'
import { CreditCardOutlined } from '@ant-design/icons'
import { useTuition } from '../hooks/useTuition'
import { money } from '../utils/tuitionPresentation'
import { StudentTuitionPaymentModal } from './StudentTuitionPaymentModal'
import '../tuition.css'

export function StudentTuitionCard({ classId }: { classId: string }) {
  const { query } = useTuition(classId)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(false)
  }, [classId])

  const invoices = query.data ?? []
  const unpaid = invoices.filter(i => i.status === 'Unpaid' || i.status === 'Pending')
  const overdue = unpaid.filter(i => i.isOverdue && i.status !== 'Pending')
  const estimates = invoices.filter(i => i.status === 'Draft' || i.status === 'Review')
  const latest = overdue[0] ?? unpaid[0] ?? estimates[0] ?? invoices[0]

  const badge = overdue.length > 0
    ? 'Quá hạn'
    : latest?.status === 'Paid'
      ? 'Đã nộp'
      : latest?.status === 'Pending'
        ? 'Chờ xác nhận'
        : latest?.status === 'Unpaid'
          ? 'Chưa nộp'
          : latest?.status === 'Review'
            ? 'Hạn sửa'
            : estimates.length > 0 ? 'Tạm tính' : 'Chưa có'
  const sub = overdue.length > 0
    ? `${overdue.length} khoản quá hạn nộp`
    : unpaid.length > 0
      ? `${unpaid.length} khoản thu chưa nộp`
      : estimates.length > 0
        ? 'Tạm tính · Chưa đến hạn nộp'
        : 'Chưa có học phí cần nộp'

  return (
    <>
      <article
        className="tone-amber"
        role="button"
        tabIndex={0}
        aria-label="Xem học phí"
        onClick={() => setOpen(true)}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') setOpen(true) }}
      >
        <span><CreditCardOutlined /></span>
        <em className={`student-tuition-badge ${overdue.length > 0 ? 'is-overdue' : ''}`}>{badge}</em>
        <small>Học phí</small>
        <strong>{query.isLoading
              ? 'Đang tải...'
              : query.isError
                ? 'Lỗi tải'
                : unpaid.length > 0
                  ? money(unpaid.reduce((sum, i) => sum + i.amount, 0))
                  : estimates.length > 0
                    ? money(estimates.reduce((sum, i) => sum + i.amount, 0))
                    : latest
                    ? money(0)
                    : '0đ'}</strong>
        <p>{sub}</p>
      </article>

      <StudentTuitionPaymentModal
        open={open}
        invoices={invoices}
        isLoading={query.isLoading}
        isError={query.isError}
        onRetry={() => void query.refetch()}
        onClose={() => setOpen(false)}
      />
    </>
  )
}
