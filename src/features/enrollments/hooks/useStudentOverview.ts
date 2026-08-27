import { useStudentTodos } from './useStudentTodos'
import { useStudentClassSelection } from './useStudentClassSelection'

export function useStudentOverview() {
  const classSelection = useStudentClassSelection()
  const todos = useStudentTodos(classSelection.selectedClassId)

  return {
    ...classSelection,
    overview: classSelection.query.data?.overview ?? null,
    todos,
  }
}
