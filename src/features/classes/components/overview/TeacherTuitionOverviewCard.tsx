import { Link } from 'react-router-dom'
import { CreditCardOutlined } from '@ant-design/icons'
import { useClassSettingsQuery } from '../../hooks/useClassSettingsQueries'
import { useTuition, useTuitionClock, money, formatTuitionCountdown, tuitionOverviewFigures, tuitionReleaseChip } from '@/features/tuition'
import '@/features/tuition/tuition.css'

export function TeacherTuitionOverviewCard({ classId }: { classId: string }) {
  const settings = useClassSettingsQuery(classId)
  const { query } = useTuition(classId)
  const data = settings.data
  const invoices = query.data ?? []
  const hasReview = invoices.some(invoice => invoice.status === 'Review' && invoice.reviewDeadline)
  const now = useTuitionClock(hasReview)
  const figures = tuitionOverviewFigures(data?.feeType, data?.feeAmount ?? 0, invoices, data?.settings.tuitionCycleSessions ?? 8, now)
  const chip = tuitionReleaseChip(data?.feeType, invoices, now, figures.units, figures.cycle)
  const tuitionLink = `/teacher/tuition?classId=${encodeURIComponent(classId)}`
  const title = data?.feeType === 'PerSession' ? 'Học phí theo buổi' : data?.feeType === 'Monthly' ? 'Học phí theo tháng' : 'Học phí'
  const caption = query.isLoading ? 'Đang tải học phí…' : query.isError ? 'Không thể tải học phí' : figures.caption
  return <article className={`teacher-overview-kpi teacher-overview-kpi--tuition${chip ? ' has-release-chip' : ''}`}>
    <div className="teacher-overview-kpi-top">
      <span className="teacher-overview-icon teacher-overview-icon--amber"><CreditCardOutlined /></span>
      <Link to={`/classes/${encodeURIComponent(classId)}/settings#tuition-settings`}>Sửa</Link>
    </div>
    <span>{title}</span>
    <strong>{settings.isLoading ? 'Đang tải…' : settings.isError ? 'Không thể tải' : money(figures.amount)}</strong>
    <span>{caption}</span>
    {figures.term && <small>{figures.term}</small>}
    {chip?.kind === 'provisional' && <Link
      className="teacher-tuition-review-window is-provisional"
      to={tuitionLink}
      title="Khoản học phí tạm tính trong chu kỳ hiện tại"
    >
      Tạm tính
    </Link>}
    {chip?.kind === 'countdown' && <Link
      className="teacher-tuition-review-window"
      to={tuitionLink}
      title="Hết giờ kiểm tra thì khoản học phí được phát hành"
    >
      Hạn sửa còn {formatTuitionCountdown(chip.deadline - now)}
    </Link>}
    {chip?.kind === 'published' && <Link className="teacher-tuition-review-window is-published" to={tuitionLink}>
      Đã phát hành
    </Link>}
  </article>
}
