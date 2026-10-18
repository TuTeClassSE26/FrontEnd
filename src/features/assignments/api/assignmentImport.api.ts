import { stemVisualApi } from './stemVisual.api'
import { apiClient } from '@/services/api/apiClient'
import { mapTeacherExamImportDraftsResponse } from '../services/assignmentImportDraftMapper'
import { mapAssignmentImportJobResponse, mapAssignmentReviewResponse } from '../services/assignmentReviewMapper'
import type {
  AssignmentImportJob,
  AssignmentImportJobStatusResponseDto,
  CreateAssignmentAiGenerateInput,
  CreateAssignmentAiGenerateResponse,
  CreateAssignmentImportInput,
  CreateAssignmentImportResponse,
  SavedImportReferenceDraft,
  TeacherExamImportDraft,
  TeacherExamImportDraftResponseDto,
  TrackedAssignmentImportJob,
  UpdateExamImportQuestionScoresInput,
  UpdateExamImportQuestionScoresResponse,
} from '../types/assignmentImport.types'
import type {
  AssignmentReview,
  ExamImportReviewResponseDto,
  QuestionAiEdit,
  QuestionAiEditAccepted,
  RequestQuestionAiEditInput,
} from '../types/assignmentReview.types'
import { assignmentEndpoints } from './assignmentEndpoints'

export const assignmentImportApi = {
  async saveReferenceDraft(jobId: string): Promise<SavedImportReferenceDraft> {
    const { data } = await apiClient.put<SavedImportReferenceDraft>(`${assignmentEndpoints.importJob(jobId)}/draft`)
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    const validId = (id: string) => uuid.test(id) && id !== '00000000-0000-0000-0000-000000000000'
    if (!data || data.jobId?.toLowerCase() !== jobId.toLowerCase() || !validId(data.assignmentId) ||
      !Array.isArray(data.questions) || data.questions.some(q => !q || !validId(q.sourceQuestionId) || !validId(q.questionId)) ||
      new Set(data.questions.map(q => q.sourceQuestionId.toLowerCase())).size !== data.questions.length ||
      new Set(data.questions.map(q => q.questionId.toLowerCase())).size !== data.questions.length) {
      throw new Error('Phản hồi lưu draft thiếu assignment hoặc mapping câu hỏi chuẩn.')
    }
    return data
  },
  async getTeacherDrafts(classId: string): Promise<TeacherExamImportDraft[]> {
    const response = await apiClient.get<TeacherExamImportDraftResponseDto[]>(assignmentEndpoints.teacherImportDrafts, {
      params: { classId },
    })
    return mapTeacherExamImportDraftsResponse(response.data)
  },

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

  async createAiGenerate(input: CreateAssignmentAiGenerateInput): Promise<CreateAssignmentAiGenerateResponse> {
    const response = await apiClient.post<CreateAssignmentAiGenerateResponse>(assignmentEndpoints.aiGenerate, {
      examName: input.examName,
      subjectId: input.subjectId,
      gradeId: input.gradeId,
      sessionId: input.sessionId,
      textbookSeriesId: input.textbookSeriesId,
      knowledgeNodeIds: input.knowledgeNodeIds,
      mcqCount: input.mcqCount,
      trueFalseCount: input.trueFalseCount,
      essayCount: input.essayCount,
      totalScore: input.totalScore,
      difficultyDistribution: input.difficultyDistribution,
    })
    return response.data
  },

  async getJob(jobId: string, metadata?: Partial<TrackedAssignmentImportJob>): Promise<AssignmentImportJob> {
    const response = await apiClient.get<AssignmentImportJobStatusResponseDto>(assignmentEndpoints.importJob(jobId))
    return mapAssignmentImportJobResponse(response.data, metadata)
  },

  async getReview(jobId: string, metadata?: Partial<TrackedAssignmentImportJob>): Promise<AssignmentReview> {
    const response = await apiClient.get<ExamImportReviewResponseDto>(assignmentEndpoints.review(jobId))
    const review = mapAssignmentReviewResponse(response.data, metadata)
    const questions = [] as typeof review.questions
    for (let index = 0; index < review.questions.length; index += 4) {
      const batch = review.questions.slice(index, index + 4)
      questions.push(...await Promise.all(batch.map(async question => {
        const visual = await stemVisualApi.review(jobId, question.questionId)
        return { ...question, questionVersion: visual.questionVersion, snapshotHash: visual.snapshotHash }
      })))
    }
    review.questions = questions
    return review
  },

  async updateQuestionScores(jobId: string, input: UpdateExamImportQuestionScoresInput): Promise<UpdateExamImportQuestionScoresResponse> {
    const response = await apiClient.put<UpdateExamImportQuestionScoresResponse>(assignmentEndpoints.questionScores(jobId), input)
    return response.data
  },

  async reopenReview(jobId: string): Promise<AssignmentImportJob> {
    const response = await apiClient.post<AssignmentImportJobStatusResponseDto>(assignmentEndpoints.reopenReview(jobId))
    return mapAssignmentImportJobResponse(response.data)
  },

  async requestQuestionAiEdit(
    jobId: string,
    questionId: string,
    input: RequestQuestionAiEditInput,
  ): Promise<QuestionAiEditAccepted> {
    const response = await apiClient.post<QuestionAiEditAccepted>(
      assignmentEndpoints.questionAiEdits(jobId, questionId),
      input,
    )
    return response.data
  },

  async getQuestionAiEdit(jobId: string, editId: string): Promise<QuestionAiEdit> {
    const response = await apiClient.get<QuestionAiEdit>(assignmentEndpoints.questionAiEdit(jobId, editId))
    return response.data
  },

  async uploadFigure(jobId: string, file: File): Promise<{ filename: string; imageUrl: string }> {
    const body = new FormData()
    body.append('file', file)
    const response = await apiClient.post<{ filename: string; imageUrl: string }>(assignmentEndpoints.figures(jobId), body, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60_000,
    })
    return response.data
  },
}
