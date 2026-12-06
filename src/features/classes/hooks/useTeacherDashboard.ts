import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQueries, type UseQueryResult } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { assignmentQueryKeys, assignmentsApi } from '@/features/assignments'
import { useScheduleCalendar, useTeacherSessionStats } from '@/features/schedules'
import { useTeacherTuitionInvoices } from '@/features/tuition'
import { useTeacherClasses } from './useTeacherClasses'
import {
  buildDashboardTasks,
  buildWeekStrip,
  emptyIssues,
  issuesByClass,
  nextSession,
  nextSessionByClass,
  overdueSummary,
  sortClassRows,
  tuitionByClass,
  tuitionMonthlySeries,
  tuitionPeriodSummary,
  type DashboardClassCount,
  type DashboardClassIssues,
  type DashboardRange,
  type TuitionPeriodFigures,
} from '../utils/teacherDashboard.utils'

/** Lịch được tải 30 ngày để tìm "buổi kế tiếp" cho cả những lớp không có buổi trong 7 ngày tới. */
const CALENDAR_DAYS = 30
type TeacherAssignmentList = Awaited<ReturnType<typeof assignmentsApi.getTeacherAssignments>>

export interface TeacherDashboardFilter {
  range: DashboardRange
  previous: DashboardRange
  classId: string | null
}

export interface TeacherDashboardClassRow {
  classId: string
  className: string
  subjectName: string
  status: string
  studentCount: number | null
  courseTaught: number
  courseTotal: number
  rangeTaught: number
  rangeUpcoming: number
  rangeCancelled: number
  tuition: TuitionPeriodFigures | null
  issues: DashboardClassIssues
  nextSessionStart: string | null
}

/** Đồng hồ cập nhật mỗi phút: trạng thái buổi học và "hôm nay" tự đổi khi trang để mở lâu. */
function useMinuteClock() {
  const [now, setNow] = useState(() => dayjs())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(dayjs()), 60_000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

export function useTeacherDashboard({ range, previous, classId }: TeacherDashboardFilter) {
  const now = useMinuteClock()
  const todayKey = now.format('YYYY-MM-DD')
  const calendarRange = useMemo(() => {
    const start = dayjs(todayKey).startOf('day')
    return { start: start.toISOString(), end: start.add(CALENDAR_DAYS, 'day').toISOString() }
  }, [todayKey])

  const classes = useTeacherClasses()
  const stats = useTeacherSessionStats(range.start, range.end)
  const calendar = useScheduleCalendar(calendarRange.start, calendarRange.end)
  const tuition = useTeacherTuitionInvoices()
  const owned = useMemo(() => classes.data ?? [], [classes.data])
  const combineAssignments = useCallback((results: UseQueryResult<TeacherAssignmentList>[]) => ({
    isLoading: results.some(query => query.isLoading),
    isError: results.some(query => query.isError),
    // Chỉ đếm bài chờ chấm khi mọi lớp đã tải xong, để không hiện tổng thiếu.
    grading: results.every(query => query.isSuccess)
      ? owned.map<DashboardClassCount>((item, index) => ({
        classId: item.classId,
        className: item.className,
        count: (results[index]?.data ?? []).reduce(
          (sum, assignment) => assignment.status === 'DRAFT' ? sum : sum + assignment.needsGradingCount,
          0,
        ),
      }))
      : null,
    refetchFailed: () => { for (const query of results) if (query.isError) void query.refetch() },
  }), [owned])
  const assignments = useQueries({
    queries: owned.map(item => ({
      queryKey: assignmentQueryKeys.teacherList(item.classId),
      queryFn: () => assignmentsApi.getTeacherAssignments(item.classId),
    })),
    combine: combineAssignments,
  })
  const grading = assignments.grading

  const invoices = useMemo(() => tuition.data ?? [], [tuition.data])
  const sessions = useMemo(
    () => (calendar.data?.sessions ?? []).filter(session => !classId || session.classId === classId),
    [calendar.data?.sessions, classId],
  )

  const tasks = useMemo(() => buildDashboardTasks({
    invoices: tuition.isSuccess ? invoices : null,
    grading,
    approvals: owned.map(item => ({ classId: item.classId, className: item.className, count: item.pendingApprovalCount ?? 0 })),
    classId,
  }), [classId, grading, invoices, owned, tuition.isSuccess])

  const tuitionSummary = useMemo(
    () => tuitionPeriodSummary(invoices, range, previous, now, classId),
    [classId, invoices, now, previous, range],
  )
  const overdue = useMemo(() => overdueSummary(invoices, now, classId), [classId, invoices, now])
  const monthly = useMemo(() => {
    const lastMonth = dayjs(range.end).subtract(1, 'millisecond')
    return tuitionMonthlySeries(invoices, lastMonth.isAfter(now) ? now : lastMonth, now, classId)
  }, [classId, invoices, now, range.end])

  const week = useMemo(() => buildWeekStrip(sessions, now), [now, sessions])
  const upcoming = useMemo(() => nextSession(sessions, now), [now, sessions])

  const statsClasses = useMemo(
    () => (stats.data?.classes ?? []).filter(item => !classId || item.classId === classId),
    [classId, stats.data?.classes],
  )

  const rows = useMemo<TeacherDashboardClassRow[]>(() => {
    const issues = issuesByClass(tasks)
    const tuitionPerClass = tuitionByClass(invoices, range, now)
    const nextByClass = nextSessionByClass(calendar.data?.sessions ?? [], now)
    const students = new Map(owned.map(item => [item.classId, item.studentCount]))
    // Lớp nháp chỉ có trong thống kê buổi học; nếu thống kê lỗi thì vẫn hiện các lớp từ danh sách lớp.
    const source = stats.data
      ? statsClasses
      : owned
        .filter(item => !classId || item.classId === classId)
        .map(item => ({
          classId: item.classId,
          className: item.className,
          subjectName: '',
          status: item.status,
          courseTaught: 0,
          courseTotal: 0,
          rangeTaught: 0,
          rangeUpcoming: 0,
          rangeCancelled: 0,
        }))
    return sortClassRows(source.map(item => ({
      classId: item.classId,
      className: item.className,
      subjectName: item.subjectName,
      status: item.status,
      studentCount: students.get(item.classId) ?? (item.status === 'Draft' ? 0 : null),
      courseTaught: item.courseTaught,
      courseTotal: item.courseTotal,
      rangeTaught: item.rangeTaught,
      rangeUpcoming: item.rangeUpcoming,
      rangeCancelled: item.rangeCancelled,
      tuition: tuition.isSuccess ? tuitionPerClass.get(item.classId) ?? null : null,
      issues: issues.get(item.classId) ?? emptyIssues(),
      nextSessionStart: nextByClass.get(item.classId)?.startDateTime ?? null,
    })))
  }, [calendar.data?.sessions, classId, invoices, now, owned, range, stats.data, statsClasses, tasks, tuition.isSuccess])

  const classOptions = useMemo(() => {
    const seen = new Map<string, string>()
    for (const item of stats.data?.classes ?? []) seen.set(item.classId, item.className)
    for (const item of owned) if (!seen.has(item.classId)) seen.set(item.classId, item.className)
    return [...seen].map(([value, label]) => ({ value, label }))
      .sort((left, right) => left.label.localeCompare(right.label, 'vi'))
  }, [owned, stats.data?.classes])

  const selectedOwned = owned.filter(item => !classId || item.classId === classId)

  return {
    now,
    classes,
    stats,
    calendar,
    tuition,
    assignments: {
      isLoading: owned.length > 0 && assignments.isLoading,
      isError: assignments.isError,
      refetch: assignments.refetchFailed,
    },
    classOptions,
    statsClasses,
    activeStudentCount: selectedOwned
      .filter(item => item.status === 'Active')
      .reduce((sum, item) => sum + item.studentCount, 0),
    tuitionSummary,
    overdue,
    monthly,
    tasks,
    week,
    nextSession: upcoming,
    rows,
  }
}

export type TeacherDashboardData = ReturnType<typeof useTeacherDashboard>
