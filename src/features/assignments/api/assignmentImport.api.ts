import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type {
  AssignmentImportJob,
  AssignmentImportJobStatusResponseDto,
  CreateAssignmentImportInput,
  CreateAssignmentImportResponse,
  TrackedAssignmentImportJob,
} from '../types/assignmentImport.types'
import type { AssignmentReview } from '../types/assignmentReview.types'
import type { ExamImportReviewResponseDto } from '../types/assignmentReview.types'
import { mapAssignmentImportJobResponse, mapAssignmentReviewResponse } from '../services/assignmentReviewMapper'

export const assignmentImportApi = {
  async create(input: CreateAssignmentImportInput): Promise<CreateAssignmentImportResponse> {
    const body = new FormData()
    body.append('file', input.file)
    body.append('examName', input.examName)
    body.append('subjectId', input.subjectId)
    body.append('gradeId', input.gradeId)
    body.append('sessionId', input.sessionId)
    const response = await apiClient.post<CreateAssignmentImportResponse>(assignmentEndpoints.imports, body, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60_000,
    })
    return response.data
  },

  async getJob(jobId: string, metadata?: Partial<TrackedAssignmentImportJob>): Promise<AssignmentImportJob> {
    const response = await apiClient.get<AssignmentImportJobStatusResponseDto>(assignmentEndpoints.importJob(jobId))
    return mapAssignmentImportJobResponse(response.data, metadata)
  },

  async getReview(jobId: string, metadata?: Partial<TrackedAssignmentImportJob>): Promise<AssignmentReview> {
    const response = await apiClient.get<ExamImportReviewResponseDto>(assignmentEndpoints.review(jobId))
    return mapAssignmentReviewResponse(response.data, metadata)
  },
}
