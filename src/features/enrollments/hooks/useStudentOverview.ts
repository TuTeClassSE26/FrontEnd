import { useMutation, useQueryClient } from '@tanstack/react-query'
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

  return {
    ...classSelection,
    overview: classSelection.query.data?.overview ?? null,
    todos,
    leaveClass: leave.mutateAsync,
    isLeaving: leave.isPending,
  }
}
