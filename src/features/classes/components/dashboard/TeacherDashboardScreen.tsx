import { useEffect, useMemo } from 'react'
import dayjs, { type Dayjs } from 'dayjs'
import { useProfileDetails } from '@/features/profile'
import { useDashboardFilter } from '../../hooks/useDashboardFilter'
import { useTeacherDashboard } from '../../hooks/useTeacherDashboard'
import { sessionStatsRange, startOfMondayWeek, type SessionStatsMode } from '../../utils/sessionStatsRange'
import { longDateLabel, previousPeriodLabel, previousRange } from '../../utils/teacherDashboard.utils'
import { DashboardClassTable } from './DashboardClassTable'
import { DashboardFilterBar } from './DashboardFilterBar'
import { DashboardKpiRow } from './DashboardKpiRow'
import { DashboardSessionsChart } from './DashboardSessionsChart'
import { DashboardTaskList } from './DashboardTaskList'
import { DashboardTuitionChart } from './DashboardTuitionChart'
import { DashboardWeekSchedule } from './DashboardWeekSchedule'

/** Nhãn kỳ ngắn dùng trong tiêu đề các khối: "tháng 12", "tuần này", "năm 2026"... */
function shortPeriodLabel(mode: SessionStatsMode, anchor: Dayjs, rangeLabel: string, now: Dayjs) {
  if (mode === 'month') return `tháng ${anchor.format('M')}${anchor.year() !== now.year() ? `/${anchor.year()}` : ''}`
  if (mode === 'year') return `năm ${anchor.year()}`
  if (mode === 'week') return startOfMondayWeek(anchor).isSame(startOfMondayWeek(now), 'day') ? 'tuần này' : rangeLabel.replace('Tuần ', 'tuần ')
  return 'khoảng đã chọn'
}

export function TeacherDashboardScreen() {
  const { mode, anchor, custom, classId, setAnchor, setCustom, setClassId, setMode, setModeWithCustom } = useDashboardFilter()

  const range = useMemo(() => sessionStatsRange(mode, anchor, custom), [anchor, custom, mode])
  const filter = useMemo(() => ({
    range: { start: range.start, end: range.end },
    previous: previousRange(range, mode),
    classId,
  }), [classId, mode, range])
  const dashboard = useTeacherDashboard(filter)
  const profile = useProfileDetails()
  const { now } = dashboard

  // Lớp trong bộ lọc đã lưu không còn thuộc giáo viên (bị xóa, đổi tài khoản): quay về "Tất cả lớp".
  const optionsReady = dashboard.stats.isSuccess || dashboard.classes.isSuccess
  const classKnown = !classId || dashboard.classOptions.some(option => option.value === classId)
  useEffect(() => {
    if (optionsReady && !classKnown) setClassId(null)
  }, [classKnown, optionsReady, setClassId])

  const periodLabel = shortPeriodLabel(mode, anchor, range.label, now)
  const previousLabel = previousPeriodLabel(filter.previous, mode)

  // Đổi sang "Tùy chọn" thì bắt đầu từ kỳ đang xem, để số liệu không nhảy.
  function changeMode(next: SessionStatsMode) {
    if (next === 'custom' && mode !== 'custom') setModeWithCustom(next, [dayjs(range.start), dayjs(range.end).subtract(1, 'day')])
    else setMode(next)
  }

  const today = dashboard.week[0]
  const todayLeft = today?.sessions.filter(item => item.state === 'next' || item.state === 'upcoming') ?? []
  const firstName = profile.data?.fullName?.trim().split(/\s+/).at(-1)

  return (
    <div className="tdash">
      <header className="tdash-head">
        <div>
          <h1>Xin chào{firstName ? `, ${firstName}` : ''} 👋</h1>
          <p>
            {longDateLabel(now)}
            {dashboard.calendar.isSuccess ? (
              todayLeft.length > 0
                ? <> · Hôm nay còn <b>{todayLeft.length} buổi</b> dạy, buổi gần nhất lúc <b>{todayLeft[0].start.format('HH:mm')}</b> ({todayLeft[0].session.className})</>
                : ' · Hôm nay không còn buổi dạy nào'
            ) : null}
          </p>
        </div>
        <DashboardFilterBar
          mode={mode}
          anchor={anchor}
          custom={custom}
          classId={classId}
          classOptions={dashboard.classOptions}
          onMode={changeMode}
          onAnchor={setAnchor}
          onCustom={setCustom}
          onClass={setClassId}
        />
      </header>

      <DashboardKpiRow dashboard={dashboard} periodLabel={periodLabel} previousLabel={previousLabel} classId={classId} />

      <div className="tdash-row tdash-row--schedule">
        <DashboardWeekSchedule dashboard={dashboard} />
        <DashboardTaskList dashboard={dashboard} classId={classId} />
      </div>

      <div className="tdash-row tdash-row--charts">
        <DashboardTuitionChart dashboard={dashboard} />
        <DashboardSessionsChart dashboard={dashboard} periodLabel={periodLabel} />
      </div>

      <DashboardClassTable dashboard={dashboard} periodLabel={periodLabel} range={filter.range} />
    </div>
  )
}
