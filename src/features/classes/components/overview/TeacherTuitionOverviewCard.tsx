import { Link } from 'react-router-dom'
import { teacherDashboardPath } from '@/shared/constants/routes'
import { CreditCardOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { useScheduleCalendar } from '@/features/schedules'
import { useClassSettingsQuery } from '../../hooks/useClassSettingsQueries'
import { useTuition, useTuitionClock, money, formatTuitionCountdown, tuitionOverviewFigures, tuitionReleaseChip, type TuitionOverviewScope } from '@/features/tuition'
import '@/features/tuition/tuition.css'

function billableSessions<T extends { classId: string; status?: string | null; startDateTime: string }>(sessions: T[] | undefined, classId: string) {
  return (sessions ?? []).filter(session => session.classId === classId && session.status !== 'Cancelled')
}

function overviewScope(
  feeType: string | undefined,
  classId: string,
  periodStart: string,
  periodEnd: string,
  cycleSessions: number,
  monthlySessions: { classId: string; status?: string | null; startDateTime: string }[] | undefined,
  perSessionSessions: { classId: string; status?: string | null; startDateTime: string }[] | undefined,
  monthlyReady: boolean,
  perSessionReady: boolean,
): TuitionOverviewScope | undefined {
  if (feeType === 'Monthly') {
    return {
      periodStart: periodStart || null,
      periodEnd: periodEnd || null,
      scheduledSessions: monthlyReady ? billableSessions(monthlySessions, classId).length : undefined,
    }
  }
  if (feeType !== 'PerSession' || !periodStart) return undefined
  const start = dayjs(periodStart)
  const ordered = billableSessions(perSessionSessions, classId)
    .filter(session => start.isValid() && !dayjs(session.startDateTime).isBefore(start, 'day'))
    .sort((left, right) => left.startDateTime.localeCompare(right.startDateTime))
  const endSession = perSessionReady ? ordered[Math.max(cycleSessions, 1) - 1] : undefined
  return {
    periodStart,
    periodEnd: endSession ? dayjs(endSession.startDateTime).format('YYYY-MM-DD') : null,
  }
}

export function TeacherTuitionOverviewCard({ classId }: { classId: string }) {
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
  const scope = overviewScope(feeType, classId, periodStart, periodEnd, cycleSessions, monthlySchedule.data?.sessions, perSessionSchedule.data?.sessions, monthlySchedule.isSuccess, perSessionSchedule.isSuccess)
  const figures = tuitionOverviewFigures(feeType, data?.feeAmount ?? 0, invoices, cycleSessions, now, scope)
  const chip = tuitionReleaseChip(data?.feeType, invoices, now, figures.units, figures.cycle)
  const tuitionLink = teacherDashboardPath(classId)
  const caption = query.isLoading ? 'Đang tải học phí…' : query.isError ? 'Không thể tải học phí' : figures.caption
  return <article className={`teacher-overview-kpi teacher-overview-kpi--tuition${chip ? ' has-release-chip' : ''}`}>
    <div className="teacher-overview-kpi-top">
      <span className="teacher-tuition-heading">
        <span className="teacher-overview-icon teacher-overview-icon--amber"><CreditCardOutlined /></span>
        <span>Học phí</span>
      </span>
      <Link to={`/classes/${encodeURIComponent(classId)}/settings#tuition-settings`}>Sửa</Link>
    </div>
    <strong>{settings.isLoading ? 'Đang tải…' : settings.isError ? 'Không thể tải' : money(figures.amount)}</strong>
    <span>{caption}</span>
    {figures.term && <small className="teacher-tuition-term">{figures.term}</small>}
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
