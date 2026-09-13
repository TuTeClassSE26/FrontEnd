import type { AttemptAssignment as Assignment, AttemptQuestion as AssignmentQuestion } from '../types/attemptView.types'
import type { StudentAttempt } from '../types/attempt.types'
import type { StudentAttemptResponse } from '../types/studentAttemptApi.types'

const labels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export function mapAttemptQuestions(response: StudentAttemptResponse): AssignmentQuestion[] {
  return response.questions.map((question) => ({
    questionId: question.questionId,
    assignmentId: response.examId,
    type: question.questionType.trim().toUpperCase() === 'ESSAY' ? 'ESSAY' : 'MULTIPLE_CHOICE',
    order: question.orderIndex,
    score: question.score,
    content: question.content,
    options: question.choices.map((choice, index) => ({
      optionId: choice.optionId,
      label: labels[index] ?? String(index + 1),
      content: choice.content,
    })),
  }))
}

export function mapStudentAttempt(response: StudentAttemptResponse, classId: string): StudentAttempt {
  return {
    attemptId: response.attemptId,
    assignmentId: response.examId,
    classId,
    startedAt: response.startedAt,
    expiresAt: response.expiresAt,
    status: response.status === 'InProgress' ? 'in_progress' : response.status === 'Expired' ? 'expired' : 'submitted',
    sessionStatus: response.sessionStatus ?? (response.status === 'InProgress' ? 'ACTIVE' : 'SUBMITTED'),
    submitReason: response.submitReason ?? null,
    violationCount: response.violationCount ?? 0,
    answers: response.savedAnswers
      .filter((answer) => Boolean(answer.selectedOptionId) || Boolean(answer.answerText?.trim()))
      .map((answer) => ({
        questionId: answer.questionId,
        optionId: answer.selectedOptionId,
        answerText: answer.answerText ?? null,
        savedAt: response.startedAt,
      })),
    flaggedQuestionIds: [],
    currentQuestionIndex: 0,
  }
}

export function mapAttemptAssignment(response: StudentAttemptResponse, classId: string): Assignment {
  return {
    assignmentId: response.examId,
    classId,
    title: response.examTitle,
    type: 'multiple_choice',
    topic: 'Bài kiểm tra',
    deadline: response.expiresAt,
    durationMinutes: response.durationMinutes,
    questionCount: response.questions.length,
    totalScore: response.questions.reduce((total, question) => total + question.score, 0),
    createdAt: response.startedAt,
    publicationStatus: 'published',
  }
}
