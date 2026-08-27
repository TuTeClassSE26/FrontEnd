import type { StudentExamAttemptStatus } from '@/features/assignments/types/studentExamApi.types'

export interface StudentAttemptStartResponse {
  attemptId: string
  examId: string
  examName: string
  startedAt: string
  expiresAt: string
  durationMinutes: number
  status: StudentExamAttemptStatus
}

export interface StudentChoiceResponse {
  optionId: string
  content: string
  orderIndex: number | null
}

export interface StudentQuestionResponse {
  questionId: string
  orderIndex: number
  questionType: string
  content: string
  score: number
  choices: StudentChoiceResponse[]
}

export interface StudentSavedAnswerResponse {
  questionId: string
  selectedOptionId: string | null
  answerText: string | null
}

export interface StudentAttemptResponse {
  attemptId: string
  examId: string
  examTitle: string
  startedAt: string
  expiresAt: string
  durationMinutes: number
  status: StudentExamAttemptStatus
  questions: StudentQuestionResponse[]
  savedAnswers: StudentSavedAnswerResponse[]
}

export interface SaveStudentAnswerRequest {
  selectedOptionId: string | null
  answerText?: string | null
}

export interface StudentAttemptResultResponse {
  attemptId: string
  examId: string
  examTitle: string
  status: string
  score: number
  totalScore: number
  correctCount: number
  wrongCount: number
  unansweredCount: number
  totalQuestions: number
  startedAt: string
  submittedAt: string | null
  durationSeconds: number
}
