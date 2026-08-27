import { useMutation, useQueryClient } from '@tanstack/react-query'
import { assignmentPublicationApi } from '../../api/assignmentPublication.api'
import { removeTrackedAssignmentImportJob } from '../../services/assignmentImportJobStorage'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

export function usePublishAssignment(jobId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => assignmentPublicationApi.publish(jobId),
    onSuccess: async (published) => {
      removeTrackedAssignmentImportJob(jobId)
      await queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.teacherList(published.classId) })
    },
  })
}
