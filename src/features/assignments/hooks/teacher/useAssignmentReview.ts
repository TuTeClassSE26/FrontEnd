import { useQuery } from '@tanstack/react-query'
import { assignmentImportApi } from '../../api/assignmentImport.api'
import { assignmentQueryKeys } from '../assignmentQueryKeys'
import { getTrackedAssignmentImportJobs } from '../../services/assignmentImportJobStorage'

export function useAssignmentReview(jobId?: string, enabled = true) {
  const tracked = getTrackedAssignmentImportJobs().find((item) => item.jobId === jobId)
  return useQuery({
    queryKey: assignmentQueryKeys.importReview(jobId ?? ''),
    queryFn: () => assignmentImportApi.getReview(jobId!, tracked),
    enabled: Boolean(jobId) && enabled,
  })
}
