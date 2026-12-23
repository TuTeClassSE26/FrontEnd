import type { DocxStructuredPreviewDto } from '@/features/grading'
import { apiClient } from '@/services/api/apiClient'
import type { ViolationReportBody,ViolationResponse } from '../types/antiCheat.types'
import type { SaveStudentAnswerRequest,StudentAnswerAttachmentResponse,StudentAttachmentOcrResult,StudentAttemptResponse,StudentAttemptResultResponse,StudentAttemptStartResponse } from '../types/studentAttemptApi.types'

export async function startStudentAttempt(examId: string): Promise<StudentAttemptStartResponse> {
  return (await apiClient.post<StudentAttemptStartResponse>(`/api/student/exams/${examId}/attempts`)).data
}
export async function getStudentAttempt(attemptId: string): Promise<StudentAttemptResponse> {
  return (await apiClient.get<StudentAttemptResponse>(`/api/student/attempts/${attemptId}`)).data
}
export async function saveStudentAnswer(attemptId: string, questionId: string, body: SaveStudentAnswerRequest) {
  return (await apiClient.put<{ message: string }>(`/api/student/attempts/${attemptId}/answers/${questionId}`, body)).data
}
export async function uploadEssayAnswerFile(attemptId: string, questionId: string, file: File) {
  const data = new FormData()
  data.append('file', file)
  return (await apiClient.post<StudentAnswerAttachmentResponse>(
    `/api/student/attempts/${attemptId}/answers/${questionId}/files`,
    data,
    { timeout: 60_000 },
  )).data
}
export async function deleteEssayAnswerFile(attemptId: string, questionId: string, attachmentId: string) {
  await apiClient.delete(`/api/student/attempts/${attemptId}/answers/${questionId}/files/${attachmentId}`)
}
export async function ocrEssayAnswerFile(attemptId: string, questionId: string, attachmentId: string): Promise<StudentAttachmentOcrResult> {
  const { data } = await apiClient.post<StudentAttachmentOcrResult>(
    `/api/student/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/files/${encodeURIComponent(attachmentId)}/ocr`,
    undefined,
    { timeout: 60_000 },
  )
  if (!data || typeof data.extractedText !== 'string' || !data.extractedText.trim()) {
    throw new Error('OCR không nhận diện được nội dung. Vui lòng thử lại với ảnh rõ hơn.')
  }
  return data
}
export async function reportStudentViolation(attemptId: string, body: ViolationReportBody, idempotencyKey: string): Promise<ViolationResponse> {
  return (await apiClient.post<ViolationResponse>(`/api/student/attempts/${attemptId}/violations`, body,
    { headers: { 'Idempotency-Key': idempotencyKey } })).data
}
export async function submitStudentAttempt(attemptId: string): Promise<StudentAttemptResultResponse> {
  return (await apiClient.post<StudentAttemptResultResponse>(`/api/student/attempts/${attemptId}/submit`)).data
}
export async function getStudentAttemptResult(attemptId: string): Promise<StudentAttemptResultResponse> {
  return (await apiClient.get<StudentAttemptResultResponse>(`/api/student/attempts/${attemptId}/result`)).data
}
export async function getStudentReviewFile(attemptId: string, questionId: string, attachmentId: string): Promise<Blob> {
  const { data } = await apiClient.get<Blob>(
    `/api/student/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/files/${encodeURIComponent(attachmentId)}/content`,
    { responseType: 'blob', timeout: 120_000 },
  )
  return data
}
export async function getStudentReviewDocx(attemptId: string, questionId: string, attachmentId: string): Promise<DocxStructuredPreviewDto> {
  const { data } = await apiClient.get<DocxStructuredPreviewDto>(
    `/api/student/attempts/${encodeURIComponent(attemptId)}/questions/${encodeURIComponent(questionId)}/files/${encodeURIComponent(attachmentId)}/docx-preview`,
    { timeout: 120_000 },
  )
  return data
}
