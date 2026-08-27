import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type { AssignmentImportJob, AssignmentImportJobStatusResponseDto, TrackedAssignmentImportJob } from '../types/assignmentImport.types'
import type { PublishedExamResponseDto, PublishAssignmentResponse } from '../types/assignmentPublication.types'
import { mapAssignmentImportJobResponse } from '../services/assignmentReviewMapper'

export const assignmentPublicationApi = {
  async verify(jobId: string, metadata?: Partial<TrackedAssignmentImportJob>): Promise<AssignmentImportJob> {
    const response = await apiClient.post<AssignmentImportJobStatusResponseDto>(assignmentEndpoints.verify(jobId))
    return mapAssignmentImportJobResponse(response.data, metadata)
  },

  async publish(jobId: string): Promise<PublishAssignmentResponse> {
    const response = await apiClient.post<PublishedExamResponseDto>(assignmentEndpoints.publish(jobId))
    const { examId, classId, sessionId, status } = response.data
    if (!examId || !classId || !sessionId || status !== 'Published') {
      throw new Error('Phản hồi xuất bản bài kiểm tra không hợp lệ.')
    }
    return { assignmentId: examId, classId, sessionId, status: 'PUBLISHED' }
  },
}
