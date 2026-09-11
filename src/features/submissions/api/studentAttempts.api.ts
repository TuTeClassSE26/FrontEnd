import { apiClient } from '@/services/api/apiClient'
import { getMockStudentAttemptResponse } from '@/mocks/submissions/studentAttempts.mock-data'
import type { ViolationReportBody, ViolationResponse } from '../types/antiCheat.types'
import type {
  SaveStudentAnswerRequest,
  StudentAttemptResponse,
  StudentAttemptResultResponse,
  StudentAttemptStartResponse,
} from '../types/studentAttemptApi.types'

export async function startStudentAttempt(examId: string): Promise<StudentAttemptStartResponse> {
  try {
    return (await apiClient.post<StudentAttemptStartResponse>(`/api/student/exams/${examId}/attempts`)).data
  } catch (error) {
    if (examId.includes('mock')) {
      const mockResp = getMockStudentAttemptResponse('mock-attempt-1', examId)
      return {
        attemptId: mockResp.attemptId,
        examId: mockResp.examId,
        examName: mockResp.examTitle,
        startedAt: mockResp.startedAt,
        expiresAt: mockResp.expiresAt,
        durationMinutes: mockResp.durationMinutes,
        status: 'InProgress',
        sessionStatus: 'ACTIVE',
        violationCount: 0,
      }
    }
    throw error
  }
}

export async function getStudentAttempt(attemptId: string): Promise<StudentAttemptResponse> {
  if (attemptId.includes('mock')) {
    return getMockStudentAttemptResponse(attemptId)
  }
  try {
    return (await apiClient.get<StudentAttemptResponse>(`/api/student/attempts/${attemptId}`)).data
  } catch (error) {
    if (attemptId.includes('mock')) {
      return getMockStudentAttemptResponse(attemptId)
    }
    throw error
  }
}

export async function saveStudentAnswer(attemptId: string, questionId: string, body: SaveStudentAnswerRequest) {
  try {
    return (await apiClient.put<{ message: string }>(
      `/api/student/attempts/${attemptId}/answers/${questionId}`,
      body,
    )).data
  } catch (error) {
    if (attemptId.includes('mock')) {
      return { message: 'Answer saved (mock mode)' }
    }
    throw error
  }
}

const mockViolationCounts = new Map<string, number>()

export async function reportStudentViolation(
  attemptId: string,
  body: ViolationReportBody,
  idempotencyKey: string,
): Promise<ViolationResponse> {
  try {
    return (
      await apiClient.post<ViolationResponse>(`/api/student/attempts/${attemptId}/violations`, body, {
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
      })
    ).data
  } catch (error) {
    if (attemptId.includes('mock') || process.env.NODE_ENV === 'development') {
      const current = (mockViolationCounts.get(attemptId) ?? 0) + 1
      mockViolationCounts.set(attemptId, current)
      if (current >= 2) {
        return {
          violationCount: current,
          limit: 2,
          action: 'AUTO_SUBMITTED',
          sessionStatus: 'AUTO_SUBMITTED',
          submitReason: 'ANTI_CHEAT_VIOLATION',
        }
      }
      return {
        violationCount: current,
        limit: 2,
        action: 'WARNING',
        sessionStatus: 'ACTIVE',
        submitReason: null,
      }
    }
    throw error
  }
}

export async function submitStudentAttempt(attemptId: string): Promise<StudentAttemptResultResponse> {
  try {
    return (await apiClient.post<StudentAttemptResultResponse>(`/api/student/attempts/${attemptId}/submit`)).data
  } catch (error) {
    if (attemptId.includes('mock') || process.env.NODE_ENV === 'development') {
      const mockResp = getMockStudentAttemptResponse(attemptId)
      const count = mockViolationCounts.get(attemptId) ?? 0
      const isAuto = count >= 2
      return {
        attemptId,
        examId: mockResp.examId,
        examTitle: mockResp.examTitle,
        status: 'Submitted',
        score: null,
        totalScore: 12,
        correctCount: null,
        wrongCount: null,
        unansweredCount: null,
        totalQuestions: 11,
        startedAt: mockResp.startedAt,
        submittedAt: new Date().toISOString(),
        durationSeconds: 300,
        sessionStatus: isAuto ? 'AUTO_SUBMITTED' : 'SUBMITTED',
        submitReason: isAuto ? 'ANTI_CHEAT_VIOLATION' : 'STUDENT_SUBMIT',
        violationCount: count,
      }
    }
    throw error
  }
}

export async function getStudentAttemptResult(attemptId: string): Promise<StudentAttemptResultResponse> {
  try {
    return (await apiClient.get<StudentAttemptResultResponse>(`/api/student/attempts/${attemptId}/result`)).data
  } catch (error) {
    if (attemptId.includes('mock') || process.env.NODE_ENV === 'development') {
      const mockResp = getMockStudentAttemptResponse(attemptId)
      const count = mockViolationCounts.get(attemptId) ?? 0
      const isAuto = count >= 2
      return {
        attemptId,
        examId: mockResp.examId,
        examTitle: mockResp.examTitle,
        status: 'Submitted',
        score: null,
        totalScore: 12,
        correctCount: null,
        wrongCount: null,
        unansweredCount: null,
        totalQuestions: 11,
        startedAt: mockResp.startedAt,
        submittedAt: new Date().toISOString(),
        durationSeconds: 300,
        sessionStatus: isAuto ? 'AUTO_SUBMITTED' : 'SUBMITTED',
        submitReason: isAuto ? 'ANTI_CHEAT_VIOLATION' : 'STUDENT_SUBMIT',
        violationCount: count,
      }
    }
    throw error
  }
}


