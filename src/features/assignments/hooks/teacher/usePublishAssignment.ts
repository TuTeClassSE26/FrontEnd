import { useMutation, useQueryClient } from '@tanstack/react-query'
import { scheduleQueryKeys } from '@/features/schedules'
import { assignmentPublicationApi } from '../../api/assignmentPublication.api'
import { removeTrackedAssignmentImportJob } from '../../services/assignmentImportJobStorage'
import { removeAssignmentPublicationDraft } from '../../services/assignmentPublicationDraftStorage'
import { assignmentQueryKeys } from '../assignmentQueryKeys'
import type { PublishAssignmentInput } from '../../types/assignmentPublication.types'

export function usePublishAssignment(jobId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PublishAssignmentInput) => assignmentPublicationApi.publish(jobId, input),
    onSuccess: async (published) => {
      removeTrackedAssignmentImportJob(jobId)
      removeAssignmentPublicationDraft(jobId)
      await queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.teacherList(published.classId) })
      await queryClient.invalidateQueries({ queryKey: assignmentQueryKeys.teacherImportDrafts(published.classId) })
      await queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.sessionDetail(published.sessionId) })
    },
  })
}
