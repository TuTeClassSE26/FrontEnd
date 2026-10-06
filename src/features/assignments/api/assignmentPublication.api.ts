import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type { AssignmentImportJob, AssignmentImportJobStatusResponseDto, TrackedAssignmentImportJob } from '../types/assignmentImport.types'
import type { PublishedExamResponseDto, PublishAssignmentInput, PublishAssignmentResponse } from '../types/assignmentPublication.types'
import { mapAssignmentImportJobResponse } from '../services/assignmentReviewMapper'
import { mapPublishedExamResponse } from '../services/assignmentPublicationMapper'

export const assignmentPublicationApi = {
  async verify(jobId: string, metadata?: Partial<TrackedAssignmentImportJob>): Promise<AssignmentImportJob> {
    const response = await apiClient.post<AssignmentImportJobStatusResponseDto>(assignmentEndpoints.verify(jobId))
    return mapAssignmentImportJobResponse(response.data, metadata)
  },

  async publish(jobId: string, input: PublishAssignmentInput): Promise<PublishAssignmentResponse> {
    const response = await apiClient.post<PublishedExamResponseDto>(
      assignmentEndpoints.publish(jobId),
      input,
      { timeout: 60_000 },
    )
    return mapPublishedExamResponse(response.data)
  },
}
