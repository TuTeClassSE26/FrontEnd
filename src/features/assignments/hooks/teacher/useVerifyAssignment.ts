import { useMutation, useQueryClient } from '@tanstack/react-query'
import { assignmentPublicationApi } from '../../api/assignmentPublication.api'
import { assignmentQueryKeys } from '../assignmentQueryKeys'
import { getTrackedAssignmentImportJobs } from '../../services/assignmentImportJobStorage'

export function useVerifyAssignment(jobId: string) {
  const queryClient = useQueryClient()
  const tracked = getTrackedAssignmentImportJobs().find((item) => item.jobId === jobId)
  return useMutation({
    mutationFn: () => assignmentPublicationApi.verify(jobId, tracked),
    onSuccess: (job) => queryClient.setQueryData(assignmentQueryKeys.importJob(jobId), job),
  })
}
