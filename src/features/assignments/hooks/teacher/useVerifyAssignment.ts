import { useMutation, useQueryClient } from '@tanstack/react-query'
import { assignmentPublicationApi } from '../../api/assignmentPublication.api'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

export function useVerifyAssignment(jobId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => assignmentPublicationApi.verify(jobId),
    onSuccess: (job) => queryClient.setQueryData(assignmentQueryKeys.importJob(jobId), job),
  })
}
