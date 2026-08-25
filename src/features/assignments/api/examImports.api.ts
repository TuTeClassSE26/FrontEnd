import { apiClient } from '@/services/api/apiClient'
import { assignmentEndpoints } from './assignmentEndpoints'
import type {
  CreateExamImportInput,
  CreateExamImportResponse,
  ExamImportJob,
  ExamImportReview,
  PublishExamImportResponse,
  ReviewQuestion,
  UpdateExamQuestionInput,
} from '../types/examImport.types'

export const examImportsApi = {
  async create(input: CreateExamImportInput): Promise<CreateExamImportResponse> {
    const body = new FormData()
    body.append('file', input.file)
    body.append('examName', input.examName)
    body.append('classId', input.classId)
    body.append('subjectId', input.subjectId)
    body.append('gradeLevel', input.gradeLevel)
    const response = await apiClient.post<CreateExamImportResponse>(assignmentEndpoints.imports, body, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60_000,
    })
    return response.data
  },

  async getJob(jobId: string): Promise<ExamImportJob> {
    const response = await apiClient.get<ExamImportJob>(assignmentEndpoints.importJob(jobId))
    return response.data
  },

  async getReview(jobId: string): Promise<ExamImportReview> {
    const response = await apiClient.get<ExamImportReview>(assignmentEndpoints.review(jobId))
    return response.data
  },

  async updateQuestion(jobId: string, questionId: string, input: UpdateExamQuestionInput): Promise<ReviewQuestion> {
    const response = await apiClient.patch<ReviewQuestion>(assignmentEndpoints.question(jobId, questionId), input)
    return response.data
  },

  async verify(jobId: string): Promise<ExamImportJob> {
    const response = await apiClient.post<ExamImportJob>(assignmentEndpoints.verify(jobId))
    return response.data
  },

  async publish(jobId: string): Promise<PublishExamImportResponse> {
    const response = await apiClient.post<PublishExamImportResponse>(assignmentEndpoints.publish(jobId))
    return response.data
  },
}

