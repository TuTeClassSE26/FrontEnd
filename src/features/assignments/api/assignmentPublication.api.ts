import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type { AssignmentImportJob, AssignmentImportJobStatusResponseDto, TrackedAssignmentImportJob } from '../types/assignmentImport.types'
import type { PublishedExamResponseDto, PublishAssignmentInput, PublishAssignmentResponse, PublishVisualBinding } from '../types/assignmentPublication.types'
import { stemVisualApi } from './stemVisual.api'
import { mapAssignmentImportJobResponse } from '../services/assignmentReviewMapper'
import { mapPublishedExamResponse } from '../services/assignmentPublicationMapper'

export const assignmentPublicationApi = {
  async verify(jobId: string, metadata?: Partial<TrackedAssignmentImportJob>): Promise<AssignmentImportJob> {
    const response = await apiClient.post<AssignmentImportJobStatusResponseDto>(assignmentEndpoints.verify(jobId))
    return mapAssignmentImportJobResponse(response.data, metadata)
  },

  async publish(jobId: string, input: PublishAssignmentInput): Promise<PublishAssignmentResponse> {
    // Backend yêu cầu reviewVersion + binding từng câu khi STEM visual có dữ liệu; lấy mới nhất ngay lúc publish.
    const review = (await apiClient.get<{ reviewVersion?: string | null; questions?: Array<{ questionId: string }> }>(
      assignmentEndpoints.review(jobId),
    )).data
    const payload: PublishAssignmentInput = { ...input }
    if (review.reviewVersion) {
      payload.expectedReviewVersion = review.reviewVersion
      const bindings: PublishVisualBinding[] = []
      for (const question of review.questions ?? []) {
        const visual = await stemVisualApi.review(jobId, question.questionId)
        const approved = visual.visual.approvedCandidate
        bindings.push({
          questionId: visual.questionId,
          questionVersion: visual.questionVersion,
          questionSnapshotHash: visual.snapshotHash,
          ...(approved ? {
            visualId: approved.visualId,
            visualVersion: approved.visualVersion,
            outputHash: approved.outputHash ?? undefined,
          } : {}),
        })
      }
      payload.expectedQuestions = bindings
    }
    const response = await apiClient.post<PublishedExamResponseDto>(
      assignmentEndpoints.publish(jobId),
      payload,
      { timeout: 60_000 },
    )
    return mapPublishedExamResponse(response.data)
  },
}
