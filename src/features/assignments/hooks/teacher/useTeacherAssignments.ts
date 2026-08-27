import { useQuery } from '@tanstack/react-query'
import { assignmentsApi } from '../../api/assignments.api'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

export function useTeacherAssignments(classId?: string | null) {
  return useQuery({
    queryKey: assignmentQueryKeys.teacherList(classId ?? ''),
    queryFn: () => assignmentsApi.getTeacherAssignments(classId!),
    enabled: Boolean(classId),
  })
}
