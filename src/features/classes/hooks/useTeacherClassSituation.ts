import { useMemo } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import dayjs from 'dayjs'
import { assignmentsApi } from '@/features/assignments'
import { teacherGradingApi } from '@/features/grading'
import { useScheduleCalendar } from '@/features/schedules'
import { money, tuitionOverviewFigures, useTuition, useTuitionClock } from '@/features/tuition'
import { usePendingJoinRequestsCountQuery } from './useClassApprovalsQueries'
import { useClassSettingsQuery } from './useClassSettingsQueries'
import type { TeacherOwnedClass } from '../types/class.types'
import { averageScoreOn10, scoreOn10 } from '../utils/teacherDashboardScores'
import { formatOverviewGradeLevel, getRemainingTeacherWeekRange, mapUpcomingOverviewSchedules } from '../utils/teacherOverviewPresentation'
import { buildTuitionOverviewScope } from '../utils/tuitionOverviewScope'

export interface DashboardAttentionItem {
  id: string
  classId: string
  className: string
  label: string
  detail: string
}

export interface ExamScorePoint {
  assignmentId: string
  title: string
  deadline: string
  average: number
  scoresOn10: number[]
}

export function useTeacherClassSituation(classItem: TeacherOwnedClass, loadExams = false) {
  const classId = classItem.classId
  const settings = useClassSettingsQuery(classId)
  const tuition = useTuition(classId)
  const invoices = tuition.query.data ?? []
  const hasReview = invoices.some(invoice => invoice.status === 'Review' && invoice.reviewDeadline)
  const now = useTuitionClock(hasReview)
  const assignments = useQuery({
    queryKey: ['teacher-dashboard', 'assignments', classId],
    queryFn: () => assignmentsApi.getTeacherAssignments(classId),
  })
  const approvals = usePendingJoinRequestsCountQuery(classId)
  const week = useMemo(() => getRemainingTeacherWeekRange(), [])
  const schedule = useScheduleCalendar(week.start, week.end, classId, true)
  const detail = settings.data
  const feeType = detail?.feeType
  const periodStart = detail?.settings.tuitionStartDate?.slice(0, 10) ?? ''
  const periodEnd = detail?.settings.tuitionEndDate?.slice(0, 10) ?? ''
  const cycleSessions = detail?.settings.tuitionCycleSessions ?? 8
  const monthlySchedule = useScheduleCalendar(periodStart, periodEnd, classId, feeType === 'Monthly' && Boolean(periodStart && periodEnd))
  const perSessionSchedule = useScheduleCalendar(
    dayjs().subtract(1, 'year').format('YYYY-MM-DD'),
    dayjs().add(1, 'year').format('YYYY-MM-DD'),
    classId,
    feeType === 'PerSession',
  )
  const exams = useMemo(
    () => loadExams ? (assignments.data ?? []).filter(item => item.isExam && item.status !== 'DRAFT' && item.deadline) : [],
    [assignments.data, loadExams],
  )
  const grades = useQueries({
    queries: exams.map(exam => ({
      queryKey: ['teacher-dashboard', 'exam-grades', exam.assignmentId],
      queryFn: () => teacherGradingApi.getGrading(exam.assignmentId),
      staleTime: 60_000,
    })),
  })

  const figures = useMemo(() => {
    const scope = buildTuitionOverviewScope(
      feeType,
      classId,
      periodStart,
      periodEnd,
      cycleSessions,
      monthlySchedule.data?.sessions,
      perSessionSchedule.data?.sessions,
      monthlySchedule.isSuccess,
      perSessionSchedule.isSuccess,
    )
    return tuitionOverviewFigures(feeType, detail?.feeAmount ?? 0, invoices, cycleSessions, now, scope)
  }, [classId, cycleSessions, detail?.feeAmount, feeType, invoices, monthlySchedule.data?.sessions, monthlySchedule.isSuccess, now, periodEnd, periodStart, perSessionSchedule.data?.sessions, perSessionSchedule.isSuccess])

  const points = useMemo(() => exams.flatMap((exam, index) => {
    const query = grades[index]
    if (!query?.isSuccess || !exam.deadline) return []
    const finalScores = query.data.students.map(student => student.finalScore)
    const average = averageScoreOn10(query.data.totalScore, finalScores)
    if (average == null) return []
    const scoresOn10 = finalScores
      .map(score => (score == null ? null : scoreOn10(score, query.data.totalScore)))
      .filter((score): score is number => score != null)
    return [{
      assignmentId: exam.assignmentId,
      title: exam.title,
      deadline: exam.deadline,
      average,
      scoresOn10,
    }]
  }).sort((left, right) => left.deadline.localeCompare(right.deadline)), [exams, grades])

  const gradingCount = (assignments.data ?? []).reduce(
    (sum, item) => item.status === 'DRAFT' ? sum : sum + item.needsGradingCount,
    0,
  )
  const attention = useMemo<DashboardAttentionItem[]>(() => {
    const items: DashboardAttentionItem[] = []
    for (const invoice of invoices) {
      if (invoice.status === 'Review') {
        items.push({
          id: `review-${invoice.invoiceId}`,
          classId,
          className: classItem.className,
          label: 'Học phí chờ duyệt',
          detail: invoice.studentName,
        })
      } else if (invoice.isOverdue && invoice.status !== 'Pending' && invoice.status !== 'Paid' && invoice.status !== 'Draft') {
        items.push({
          id: `overdue-${invoice.invoiceId}`,
          classId,
          className: classItem.className,
          label: 'Học phí quá hạn',
          detail: invoice.studentName,
        })
      }
    }
    for (const assignment of assignments.data ?? []) {
      if (assignment.status === 'DRAFT' || assignment.needsGradingCount <= 0) continue
      items.push({
        id: `grade-${assignment.assignmentId}`,
        classId,
        className: classItem.className,
        label: 'Bài chờ chấm',
        detail: `${assignment.title} · ${assignment.needsGradingCount} bài`,
      })
    }
    return items
  }, [assignments.data, classId, classItem.className, invoices])

  const gradeLevel = formatOverviewGradeLevel(detail?.gradeLevel)
  const subject = detail?.subject.subjectName?.trim()
  const upcoming = mapUpcomingOverviewSchedules(schedule.data?.sessions ?? [], classId)
  const examsLoading = exams.length > 0 && grades.some(query => query.isLoading)
  const examsError = grades.some(query => query.isError)

  return {
    classId,
    className: classItem.className,
    studentCount: classItem.studentCount,
    metaLabel: settings.isLoading
      ? 'Đang tải khối và môn học…'
      : settings.isError
        ? null
        : [gradeLevel, subject].filter(Boolean).join(' · ') || 'Chưa có thông tin khối và môn học',
    metaError: settings.isError,
    tuition: {
      loading: settings.isLoading || tuition.query.isLoading,
      error: settings.isError || tuition.query.isError,
      amount: money(figures.amount),
      caption: figures.caption,
      term: figures.term,
    },
    gradingCount,
    gradingLoading: assignments.isLoading,
    gradingError: assignments.isError,
    pendingCount: approvals.data?.totalCount ?? null,
    pendingLoading: approvals.isLoading,
    pendingError: approvals.isError,
    schedule: {
      loading: schedule.isLoading,
      error: schedule.isError,
      items: upcoming,
    },
    exams: {
      loading: assignments.isLoading || examsLoading,
      error: assignments.isError || examsError,
      points,
    },
    attention,
    ready: !settings.isLoading && !tuition.query.isLoading && !assignments.isLoading && !approvals.isLoading && !schedule.isLoading,
    retry: () => {
      void settings.refetch()
      void tuition.query.refetch()
      void assignments.refetch()
      void approvals.refetch()
      void schedule.refetch()
      for (const query of grades) void query.refetch()
    },
  }
}
