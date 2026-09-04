import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type { AssignmentImportJob, AssignmentImportJobStatusResponseDto, TrackedAssignmentImportJob } from '../types/assignmentImport.types'
import type { PublishedExamResponseDto, PublishAssignmentInput, PublishAssignmentResponse } from '../types/assignmentPublication.types'
import { mapAssignmentImportJobResponse } from '../services/assignmentReviewMapper'

export const assignmentPublicationApi = {
  async verify(jobId: string, metadata?: Partial<TrackedAssignmentImportJob>): Promise<AssignmentImportJob> {
    const response = await apiClient.post<AssignmentImportJobStatusResponseDto>(assignmentEndpoints.verify(jobId))
    return mapAssignmentImportJobResponse(response.data, metadata)
  },

  async publish(jobId: string, input: PublishAssignmentInput): Promise<PublishAssignmentResponse> {
    const response = await apiClient.post<PublishedExamResponseDto>(assignmentEndpoints.publish(jobId), input)
    const { examId, classId, sessionId, deadline, durationMinutes, status } = response.data
    if (!examId || !classId || !sessionId || !deadline || status !== 'Published'
      || (durationMinutes !== null && (!Number.isInteger(durationMinutes) || durationMinutes <= 0))) {
      throw new Error('Phản hồi xuất bản bài kiểm tra không hợp lệ.')
    }
    return { assignmentId: examId, classId, sessionId, deadline, durationMinutes, status: 'PUBLISHED' }
  },
}
