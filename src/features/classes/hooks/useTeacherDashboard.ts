import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { assignmentQueryKeys, assignmentsApi } from '@/features/assignments'
import { useScheduleCalendar } from '@/features/schedules'
import { collectedTuitionPoint, useTeacherTuitionInvoices } from '@/features/tuition'
import { useTeacherClasses } from './useTeacherClasses'
import { getRemainingTeacherWeekRange } from '../utils/teacherOverviewPresentation'

interface TuitionInvoiceSlice {
  classId: string
  status: string
  isOverdue: boolean
  amount: number
  dueDate: string
  payments?: { status: string; reviewedAt: string | null }[]
}

export interface TeacherDashboardClassRow {
  classId: string
  className: string
  studentCount: number
  pendingCount: number
  tuitionCollected: number | null
  tuitionIssueCount: number
  gradingCount: number | null
  gradingLoading: boolean
  gradingError: boolean
}

export interface TeacherDashboardSession {
  sessionId: string
  className: string
  when: string
  place: string
}

function isTuitionIssue(invoice: TuitionInvoiceSlice) {
  if (invoice.status === 'Review') return true
  return invoice.isOverdue && invoice.status !== 'Pending' && invoice.status !== 'Paid' && invoice.status !== 'Draft'
}

function sessionWhen(startDateTime: string, endDateTime: string) {
  const start = new Date(startDateTime)
  const end = new Date(endDateTime)
  const weekday = new Intl.DateTimeFormat('vi-VN', { weekday: 'long' }).format(start)
  const clock = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' })
  const day = new Intl.DateTimeFormat('vi-VN', { day: '2-digit' }).format(start)
  return `${day} ${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} · ${clock.format(start)}–${clock.format(end)}`
}

export function useTeacherDashboard() {
  const classes = useTeacherClasses()
  const tuition = useTeacherTuitionInvoices()
  const owned = classes.data ?? []
  const week = useMemo(() => getRemainingTeacherWeekRange(), [])
  const calendar = useScheduleCalendar(week.start, week.end)
  const assignments = useQueries({
    queries: owned.map(item => ({
      queryKey: assignmentQueryKeys.teacherList(item.classId),
      queryFn: () => assignmentsApi.getTeacherAssignments(item.classId),
    })),
  })

  const tuitionTotals = useMemo(() => {
    const issues = new Map<string, number>()
    const collected = new Map<string, number>()
    let issueCount = 0
    let collectedTotal = 0
    for (const invoice of (tuition.data ?? []) as TuitionInvoiceSlice[]) {
      if (isTuitionIssue(invoice)) {
        issues.set(invoice.classId, (issues.get(invoice.classId) ?? 0) + 1)
        issueCount += 1
      }
      const point = collectedTuitionPoint(invoice)
      if (!point) continue
      collected.set(invoice.classId, (collected.get(invoice.classId) ?? 0) + point.amount)
      collectedTotal += point.amount
    }
    return { issues, collected, issueCount, collectedTotal }
  }, [tuition.data])

  const rows = useMemo<TeacherDashboardClassRow[]>(() => owned.map((item, index) => {
    const query = assignments[index]
    const gradingCount = (query?.data ?? []).reduce(
      (sum, assignment) => assignment.status === 'DRAFT' ? sum : sum + assignment.needsGradingCount,
      0,
    )
    return {
      classId: item.classId,
      className: item.className,
      studentCount: item.studentCount,
      pendingCount: item.pendingApprovalCount ?? 0,
      tuitionCollected: tuition.isSuccess ? (tuitionTotals.collected.get(item.classId) ?? 0) : null,
      tuitionIssueCount: tuition.isSuccess ? (tuitionTotals.issues.get(item.classId) ?? 0) : 0,
      gradingCount: query?.isSuccess ? gradingCount : null,
      gradingLoading: !query || query.isLoading,
      gradingError: Boolean(query?.isError),
    }
  }), [assignments, owned, tuition.isSuccess, tuitionTotals])

  const sessions = useMemo<TeacherDashboardSession[]>(() => {
    const now = Date.now()
    return (calendar.data?.sessions ?? [])
      .filter(session => session.status !== 'Cancelled' && new Date(session.startDateTime).getTime() >= now)
      .sort((left, right) => new Date(left.startDateTime).getTime() - new Date(right.startDateTime).getTime())
      .map(session => ({
        sessionId: session.sessionId,
        className: session.className,
        when: sessionWhen(session.startDateTime, session.endDateTime),
        place: session.isOnline ? 'Trực tuyến' : session.locationDisplay || session.location || '',
      }))
  }, [calendar.data?.sessions])

  const gradingTotal = rows.every(row => row.gradingCount != null)
    ? rows.reduce((sum, row) => sum + (row.gradingCount ?? 0), 0)
    : null

  return {
    classes,
    tuition,
    calendar,
    rows,
    sessions,
    classCount: owned.length,
    studentCount: owned.reduce((sum, item) => sum + item.studentCount, 0),
    pendingCount: owned.reduce((sum, item) => sum + (item.pendingApprovalCount ?? 0), 0),
    collectedTotal: tuition.isSuccess ? tuitionTotals.collectedTotal : null,
    tuitionIssueCount: tuition.isSuccess ? tuitionTotals.issueCount : 0,
    gradingCount: assignments.some(query => query.isError) ? null : gradingTotal,
    assignmentsError: assignments.some(query => query.isError),
    assignmentsLoading: owned.length > 0 && assignments.some(query => query.isLoading),
  }
}
