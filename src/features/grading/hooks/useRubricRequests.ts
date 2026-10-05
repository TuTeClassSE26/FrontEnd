import { useMutation, useQueryClient } from '@tanstack/react-query'
import { confirmAndRegradeApi, generateRubricApi, getRubricApi, saveRubricApi } from '../api/essayGrading.api'
import { teacherGradingApi } from '../api/teacherGrading.api'
import { teacherGradingQueryKeys } from './teacherGradingQueryKeys'

export function useRubricRequests() {
  const client=useQueryClient()
  const generate=useMutation({ mutationFn: generateRubricApi })
  const save=useMutation({ mutationFn: saveRubricApi })
  const confirm=useMutation({ mutationFn: (input: { rubricId: string; applyRegrade: boolean }) => confirmAndRegradeApi(input.rubricId, input.applyRegrade) })
  const getRubric=(assignmentId: string, questionId?: string) => client.fetchQuery({
    queryKey: teacherGradingQueryKeys.rubric(assignmentId, questionId),
    queryFn: () => getRubricApi(assignmentId, questionId), staleTime: 0,
  })
  return {
    generateRubric: generate.mutateAsync,
    saveRubric: async (input: Parameters<typeof saveRubricApi>[0]) => {
      const result=await save.mutateAsync(input)
      void client.invalidateQueries({ queryKey: teacherGradingQueryKeys.rubric(input.assignmentId, input.questionId??undefined) })
      return result
    },
    confirmRubric: async (rubricId: string, applyRegrade: boolean) => {
      const result=await confirm.mutateAsync({ rubricId, applyRegrade })
      void client.invalidateQueries({ queryKey: teacherGradingQueryKeys.all })
      return result
    },
    getRubric,
    getGrading: (assignmentId: string) => client.fetchQuery({ queryKey: teacherGradingQueryKeys.assignment(assignmentId), queryFn: () => teacherGradingApi.getGrading(assignmentId), staleTime: 0 }),
  }
}
