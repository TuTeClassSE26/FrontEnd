import { useMemo } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getUpcomingScheduleRange, selectUpcomingWeekSessions, useScheduleCalendar } from '@/features/schedules'
import { leaveClass } from '../api/studentOverview.api'
import { useStudentClassSelection } from './useStudentClassSelection'
import { useStudentTodos } from './useStudentTodos'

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

  return {
    ...classSelection,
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
