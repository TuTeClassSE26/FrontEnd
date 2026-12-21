import { Link } from 'react-router-dom'
import { teacherTuitionPath } from '@/shared/constants/routes'
import { CreditCardOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useScheduleCalendar } from '@/features/schedules'
import { useClassSettingsQuery } from '../../hooks/useClassSettingsQueries'
import { buildTuitionOverviewScope } from '../../utils/tuitionOverviewScope'
import { useTuition, useTuitionClock, money, formatTuitionCountdown, tuitionOverviewFigures, tuitionReleaseChip } from '@/features/tuition'
import '@/features/tuition/tuition.css'

export function TeacherTuitionOverviewCard({ classId, onOpen }: { classId: string; onOpen?: () => void }) {
  const settings = useClassSettingsQuery(classId)
  const { query } = useTuition(classId)
  const data = settings.data
  const invoices = query.data ?? []
  const hasReview = invoices.some(invoice => invoice.status === 'Review' && invoice.reviewDeadline)
  const now = useTuitionClock(hasReview)
  const feeType = data?.feeType
  const periodStart = data?.settings.tuitionStartDate?.slice(0, 10) ?? ''
  const periodEnd = data?.settings.tuitionEndDate?.slice(0, 10) ?? ''
  const cycleSessions = data?.settings.tuitionCycleSessions ?? 8
  const monthlySchedule = useScheduleCalendar(periodStart, periodEnd, classId, feeType === 'Monthly' && Boolean(periodStart && periodEnd))
  const perSessionSchedule = useScheduleCalendar(
    dayjs().subtract(1, 'year').format('YYYY-MM-DD'),
    dayjs().add(1, 'year').format('YYYY-MM-DD'),
    classId,
    feeType === 'PerSession',
  )
  const scope = buildTuitionOverviewScope(feeType, classId, periodStart, periodEnd, cycleSessions, monthlySchedule.data?.sessions, perSessionSchedule.data?.sessions, monthlySchedule.isSuccess, perSessionSchedule.isSuccess)
  const figures = tuitionOverviewFigures(feeType, data?.feeAmount ?? 0, invoices, cycleSessions, now, scope)
  const chip = tuitionReleaseChip(data?.feeType, invoices, now, figures.units, figures.cycle)
  const tuitionLink = teacherTuitionPath(classId)
  const caption = query.isLoading ? 'Đang tải học phí…' : query.isError ? 'Không thể tải học phí' : figures.caption
  const statusChip = chip?.kind === 'provisional'
    ? <Link className="teacher-tuition-review-window is-provisional" to={tuitionLink} title="Khoản học phí tạm tính trong chu kỳ hiện tại">Tạm tính</Link>
    : chip?.kind === 'countdown'
      ? <Link className="teacher-tuition-review-window" to={tuitionLink} title="Hết giờ kiểm tra thì khoản học phí được phát hành">Hạn sửa còn {formatTuitionCountdown(chip.deadline - now)}</Link>
      : chip?.kind === 'published'
        ? <Link className="teacher-tuition-review-window is-published" to={tuitionLink}>Đã phát hành</Link>
        : null
  return <article
    className="teacher-overview-kpi teacher-overview-kpi--tuition"
    role="link"
    tabIndex={0}
    style={{ cursor: onOpen ? 'pointer' : undefined }}
    onClick={event => { if (!(event.target as HTMLElement).closest('a')) onOpen?.() }}
    onKeyDown={event => { if (event.key === 'Enter' && event.target === event.currentTarget) onOpen?.() }}
  >
    <span className="teacher-overview-icon teacher-overview-icon--amber"><CreditCardOutlined /></span>
    <Link className="teacher-overview-kpi-action" to={`/classes/${encodeURIComponent(classId)}/settings#tuition-settings`}>Sửa</Link>
    <span className="teacher-overview-kpi-label">Học phí</span>
    <strong>{settings.isLoading ? 'Đang tải…' : settings.isError ? 'Không thể tải' : money(figures.amount)}</strong>
    <div className="teacher-overview-kpi-detail">
      <div className="teacher-tuition-copy">
        <span>{caption}</span>
        {figures.term && <small className="teacher-tuition-term">{figures.term}</small>}
      </div>
      {statusChip}
    </div>
  </article>
}
