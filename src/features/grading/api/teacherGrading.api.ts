import { apiClient } from '@/services/api/apiClient'
import type {
  SaveTeacherAttemptGradesRequest,
  TeacherAssignmentGradingResponse,
  TeacherAttemptGradeResultResponse,
} from '../types/teacherGrading.types'
import type { DocxStructuredPreviewDto } from '../types/docxPreview.types'
import type { SubmissionAnnotation } from '../types/submissionAnnotation.types'
import { teacherGradingEndpoints } from './teacherGradingEndpoints'

export interface AttemptAnnotationLayerDto {
  layerKey: string
  pageIndex: number
  annotations: SubmissionAnnotation[]
}

export interface AttemptAnnotationSnapshotDto {
  attemptId: string
  questionId: string
  attachmentId: string
  revision: number
  layers: AttemptAnnotationLayerDto[]
}

export interface SaveAttemptAnnotationsRequest {
  expectedRevision: number
  layers: AttemptAnnotationLayerDto[]
}

export const teacherGradingApi = {
  async getGrading(assignmentId: string) {
    return (await apiClient.get<TeacherAssignmentGradingResponse>(teacherGradingEndpoints.grading(assignmentId))).data
  },

  async saveAttemptGrades(assignmentId: string, attemptId: string, body: SaveTeacherAttemptGradesRequest) {
    return (await apiClient.put<TeacherAttemptGradeResultResponse>(
      teacherGradingEndpoints.attemptGrades(assignmentId, attemptId),
      body,
    )).data
  },

  async getAnnotations(assignmentId: string, attemptId: string, questionId: string, attachmentId: string) {
    return (await apiClient.get<AttemptAnnotationSnapshotDto>(
      teacherGradingEndpoints.annotations(assignmentId, attemptId, questionId, attachmentId),
    )).data
  },

  async saveAnnotations(
    assignmentId: string,
    attemptId: string,
    questionId: string,
    attachmentId: string,
    body: SaveAttemptAnnotationsRequest,
  ) {
    return (await apiClient.put<AttemptAnnotationSnapshotDto>(
      teacherGradingEndpoints.annotations(assignmentId, attemptId, questionId, attachmentId),
      body,
    )).data
  },

  async getDocxPreview(assignmentId: string, attemptId: string, questionId: string, attachmentId: string) {
    return (await apiClient.get<DocxStructuredPreviewDto>(
      teacherGradingEndpoints.docxPreview(assignmentId, attemptId, questionId, attachmentId),
    )).data
  },

  async getAttachmentFile(assignmentId: string, attemptId: string, questionId: string, attachmentId: string) {
    return (await apiClient.get<Blob>(
      teacherGradingEndpoints.attachmentFile(assignmentId, attemptId, questionId, attachmentId),
      { responseType: 'blob', timeout: 120_000 },
    )).data
  },
}
