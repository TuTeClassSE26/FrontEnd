import { useQuery } from '@tanstack/react-query'
import { assignmentsApi } from '../../api/assignments.api'
import { assignmentImportApi } from '../../api/assignmentImport.api'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

export function useTeacherAssignments(classId?: string | null) {
  return useQuery({
    queryKey: assignmentQueryKeys.teacherList(classId ?? ''),
    queryFn: () => assignmentsApi.getTeacherAssignments(classId!),
    enabled: Boolean(classId),
    refetchOnMount: 'always',
  })
}

export function useTeacherExamImportDrafts(classId?: string | null) {
  return useQuery({
    queryKey: assignmentQueryKeys.teacherImportDrafts(classId ?? ''),
    queryFn: () => assignmentImportApi.getTeacherDrafts(classId!),
    enabled: Boolean(classId),
    refetchOnMount: 'always',
  })
}
