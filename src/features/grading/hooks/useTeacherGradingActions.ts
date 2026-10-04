import { assignmentsApi } from '@/features/assignments'
import { useMutation,useQueryClient } from '@tanstack/react-query'
import { publishGradesApi } from '../api/essayGrading.api'
import { teacherGradingApi } from '../api/teacherGrading.api'
import { teacherGradingQueryKeys } from './teacherGradingQueryKeys'

export function useTeacherGradingActions(assignmentId: string) {
  const client=useQueryClient()
  const refresh=() => { void client.invalidateQueries({ queryKey: teacherGradingQueryKeys.assignment(assignmentId) }) }
  const confirm=useMutation({ mutationFn: (input: Parameters<typeof teacherGradingApi.confirmQuestion>) => teacherGradingApi.confirmQuestion(...input) })
  const finalize=useMutation({ mutationFn: (attemptId: string) => teacherGradingApi.finalizeAttempt(attemptId) })
  const publish=useMutation({ mutationFn: (id: string) => publishGradesApi(id), onSuccess: refresh })
  const unpublish=useMutation({ mutationFn: (id: string) => assignmentsApi.unpublish(id), onSuccess: refresh })
  return {
    confirmQuestion: (...input: Parameters<typeof teacherGradingApi.confirmQuestion>) => confirm.mutateAsync(input),
    finalizeAttempt: finalize.mutateAsync,
    publishGrades: publish.mutateAsync,
    unpublish: unpublish.mutateAsync,
  }
}
