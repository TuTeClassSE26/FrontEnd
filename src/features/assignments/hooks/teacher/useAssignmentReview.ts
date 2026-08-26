import { useQuery } from '@tanstack/react-query'
import { assignmentImportApi } from '../../api/assignmentImport.api'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

export function useAssignmentReview(jobId?: string, enabled = true) {
  return useQuery({
    queryKey: assignmentQueryKeys.importReview(jobId ?? ''),
    queryFn: () => assignmentImportApi.getReview(jobId!),
    enabled: Boolean(jobId) && enabled,
  })
}
