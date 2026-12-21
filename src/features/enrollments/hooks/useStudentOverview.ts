import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getStudentExams, mapStudentExamList, studentAssignmentKeys } from '@/features/assignments'
import { getUpcomingScheduleRange, selectUpcomingWeekSessions, useScheduleCalendar } from '@/features/schedules'
import { leaveClass } from '../api/studentOverview.api'
import { useStudentClassSelection } from './useStudentClassSelection'
import { useStudentTodos } from './useStudentTodos'
import { gradesMetric, pendingAssignments, toUpcomingAssignmentItems } from '../utils/studentOverviewMetrics'

export function useStudentOverview() {
  const client = useQueryClient()
  const leave = useMutation({
    mutationFn: leaveClass,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ['student', 'overview'] }),
  })
  const classSelection = useStudentClassSelection()
  const todos = useStudentTodos(classSelection.selectedClassId)
  const scheduleRange = useMemo(() => getUpcomingScheduleRange(), [])
  const selectedClassId = classSelection.selectedClassId ?? undefined
  const scheduleQuery = useScheduleCalendar(scheduleRange.start, scheduleRange.end, selectedClassId, Boolean(selectedClassId))
  const upcomingSchedule = useMemo(
    () => selectUpcomingWeekSessions(scheduleQuery.data?.sessions ?? [], selectedClassId ?? ''),
    [scheduleQuery.data?.sessions, selectedClassId],
  )

  const examsQuery = useQuery({
    queryKey: studentAssignmentKeys.list(selectedClassId ?? null),
    meta: { refreshOnAttemptSubmit: true },
    queryFn: () => getStudentExams(selectedClassId),
    enabled: Boolean(selectedClassId),
  })
  const derived = useMemo(() => {
    const exams = mapStudentExamList(examsQuery.data ?? [])
    const pending = pendingAssignments(exams)
    return {
      grades: gradesMetric(exams),
      upcomingAssignments: toUpcomingAssignmentItems(pending),
    }
  }, [examsQuery.data])

  return {
    ...classSelection,
    derived,
    upcomingSchedule,
    isScheduleLoading: scheduleQuery.isLoading,
    isScheduleError: scheduleQuery.isError,
    retrySchedule: () => { void scheduleQuery.refetch() },
    overview: classSelection.query.data?.overview ?? null,
    todos,
    leaveClass: leave.mutateAsync,
    isLeaving: leave.isPending,
  }
}
