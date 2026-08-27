import type { Assignment } from '@/features/assignments/types/assignment.types'
import type { AssignmentQuestion } from '@/features/assignments/types/assignmentQuestion.types'
import type { StudentAttempt } from '../types/attempt.types'
import type { StudentAttemptResponse } from '../types/studentAttemptApi.types'

const labels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export function mapAttemptQuestions(response: StudentAttemptResponse): AssignmentQuestion[] {
  return response.questions.map((question) => ({
    questionId: question.questionId,
    assignmentId: response.examId,
    order: question.orderIndex,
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
    answers: response.savedAnswers
      .filter((answer) => answer.selectedOptionId)
      .map((answer) => ({ questionId: answer.questionId, optionId: answer.selectedOptionId!, savedAt: response.startedAt })),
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
