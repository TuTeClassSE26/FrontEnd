import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type {
  AssignmentImportJob,
  CreateAssignmentImportInput,
  CreateAssignmentImportResponse,
} from '../types/assignmentImport.types'
import type { AssignmentReview } from '../types/assignmentReview.types'
import { mapAssignmentReviewResponse } from '../services/assignmentReviewMapper'

export const assignmentImportApi = {
  async create(input: CreateAssignmentImportInput): Promise<CreateAssignmentImportResponse> {
    const body = new FormData()
    body.append('file', input.file)
    body.append('examName', input.examName)
    body.append('classId', input.classId)
    body.append('subjectId', input.subjectId)
    body.append('gradeLevel', input.gradeLevel)
    const response = await apiClient.post<CreateAssignmentImportResponse>(assignmentEndpoints.imports, body, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60_000,
    })
    return response.data
  },

  async getJob(jobId: string): Promise<AssignmentImportJob> {
    const response = await apiClient.get<AssignmentImportJob>(assignmentEndpoints.importJob(jobId))
    return response.data
  },

  async getReview(jobId: string): Promise<AssignmentReview> {
    const response = await apiClient.get<AssignmentReview>(assignmentEndpoints.review(jobId))
    return mapAssignmentReviewResponse(response.data)
  },
}
