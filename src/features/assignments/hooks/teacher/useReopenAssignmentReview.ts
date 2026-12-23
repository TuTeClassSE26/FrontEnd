import { useMutation, useQueryClient } from '@tanstack/react-query'
import { assignmentImportApi } from '../../api/assignmentImport.api'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

export function useReopenAssignmentReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ jobId }: { jobId: string; classId: string }) => assignmentImportApi.reopenReview(jobId),
    onSuccess: async (job, variables) => {
      queryClient.setQueryData(assignmentQueryKeys.importJob(variables.jobId), job)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.importReview(variables.jobId) }),
        queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.teacherImportDrafts(variables.classId) }),
      ])
    },
  })
}
