import { useQuery } from '@tanstack/react-query'
import { teacherGradingApi } from '../api/teacherGrading.api'
import { teacherGradingQueryKeys } from './teacherGradingQueryKeys'

export function useTeacherGrading(assignmentId: string) {
  return useQuery({
    queryKey: teacherGradingQueryKeys.assignment(assignmentId),
    queryFn: () => teacherGradingApi.getGrading(assignmentId),
    enabled: Boolean(assignmentId),
    refetchOnMount: 'always',
  })
}
