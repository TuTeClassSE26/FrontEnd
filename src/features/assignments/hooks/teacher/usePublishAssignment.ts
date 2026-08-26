import { useMutation, useQueryClient } from '@tanstack/react-query'
import { assignmentPublicationApi } from '../../api/assignmentPublication.api'
import { removeTrackedAssignmentImportJob } from '../../services/assignmentImportJobStorage'
import type { PublishAssignmentInput } from '../../types/assignmentPublication.types'
import { assignmentQueryKeys } from '../assignmentQueryKeys'

export function usePublishAssignment(jobId: string, classId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PublishAssignmentInput) => assignmentPublicationApi.publish(jobId, input),
    onSuccess: async () => {
      removeTrackedAssignmentImportJob(jobId)
      if (classId) await queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.teacherList(classId) })
    },
  })
}
