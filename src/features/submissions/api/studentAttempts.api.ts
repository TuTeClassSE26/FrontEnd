import { apiClient } from '@/services/api/apiClient'
import type {
  SaveStudentAnswerRequest,
  StudentAttemptResponse,
  StudentAttemptResultResponse,
  StudentAttemptStartResponse,
} from '../types/studentAttemptApi.types'

export async function startStudentAttempt(examId: string): Promise<StudentAttemptStartResponse> {
  return (await apiClient.post<StudentAttemptStartResponse>(`/api/student/exams/${examId}/attempts`)).data
}

export async function getStudentAttempt(attemptId: string): Promise<StudentAttemptResponse> {
  return (await apiClient.get<StudentAttemptResponse>(`/api/student/attempts/${attemptId}`)).data
}

export async function saveStudentAnswer(attemptId: string, questionId: string, body: SaveStudentAnswerRequest) {
  return (await apiClient.put<{ message: string }>(
    `/api/student/attempts/${attemptId}/answers/${questionId}`,
    body,
  )).data
}

export async function submitStudentAttempt(attemptId: string): Promise<StudentAttemptResultResponse> {
  return (await apiClient.post<StudentAttemptResultResponse>(`/api/student/attempts/${attemptId}/submit`)).data
}

export async function getStudentAttemptResult(attemptId: string): Promise<StudentAttemptResultResponse> {
  return (await apiClient.get<StudentAttemptResultResponse>(`/api/student/attempts/${attemptId}/result`)).data
}

export const studentAttemptKeys = {
  all: ['student-attempts'] as const,
  detail: (attemptId: string) => [...studentAttemptKeys.all, 'detail', attemptId] as const,
  result: (attemptId: string) => [...studentAttemptKeys.all, 'result', attemptId] as const,
}
