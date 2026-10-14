import { Link } from 'react-router-dom'
import { CreditCardOutlined } from '@ant-design/icons'
import { useClassSettingsQuery } from '../../hooks/useClassSettingsQueries'
import { useTuition, money } from '@/features/tuition'
import '@/features/tuition/tuition.css'

export function TeacherTuitionOverviewCard({ classId }: { classId: string }) {
  const settings = useClassSettingsQuery(classId)
  const { query } = useTuition(classId)
  const data = settings.data
  const invoices = query.data ?? []
  const reviewDeadline = invoices
    .filter(i => i.status === 'Review' && i.reviewDeadline)
    .map(i => new Date(i.reviewDeadline!).getTime())
    .filter(deadline => Number.isFinite(deadline) && deadline > Date.now())
    .sort((a, b) => a - b)[0]
  const canEditCycle = data?.feeType === 'PerSession' && reviewDeadline !== undefined
  const total = data?.feeType === 'PerSession' ? data.settings.tuitionCycleSessions ?? 8 : null
  const periods = invoices.filter(i => i.status === 'Draft' || i.status === 'Review')
  const newestPeriodEnd = Math.max(0, ...invoices.map(i => Date.parse(i.periodEnd ?? '') || 0))
  const latestIssuedInvoices = invoices.filter(i => (Date.parse(i.periodEnd ?? '') || 0) === newestPeriodEnd)
  const progressInvoices = periods.length ? periods : latestIssuedInvoices
  const progress = Math.min(total ?? Number.POSITIVE_INFINITY,
    progressInvoices.length ? Math.max(...progressInvoices.map(i => i.units)) : 0)
  return <article className={`teacher-overview-kpi teacher-overview-kpi--tuition${canEditCycle ? ' has-review-window' : ''}`}>
    <div className="teacher-overview-kpi-top">
      <span className="teacher-overview-icon teacher-overview-icon--amber"><CreditCardOutlined /></span>
      <Link to={`/classes/${encodeURIComponent(classId)}/settings#tuition-settings`}>Sửa</Link>
    </div>
    <span>{data?.feeType === 'PerSession' ? 'Học phí mỗi buổi' : data?.feeType === 'Monthly' ? 'Học phí theo tháng' : 'Học phí'}</span>
    <strong>{settings.isLoading ? 'Đang tải…' : settings.isError ? 'Không thể tải' : money(data?.feeAmount ?? 0)}</strong>
    <span>{query.isLoading ? 'Đang tải số buổi…' : query.isError ? 'Không thể tải số buổi'
      : `${progress}${total ? `/${total}` : ''} buổi${total ? '' : ' · Thu theo tháng'}`}</span>
    {data?.feeType === 'PerSession' && data.settings.tuitionEffectiveFrom && <small>
      Bắt đầu chu kỳ: {new Date(data.settings.tuitionEffectiveFrom).toLocaleDateString('vi-VN')}
    </small>}
    {canEditCycle && <Link
      className="teacher-tuition-review-window"
      to={`/teacher/tuition?classId=${encodeURIComponent(classId)}`}
      title={`Chỉnh sửa khoản học phí trước ${new Date(reviewDeadline).toLocaleString('vi-VN')}`}
    >
      Hạn sửa 2 ngày · {new Date(reviewDeadline).toLocaleDateString('vi-VN')}
    </Link>}
  </article>
}
