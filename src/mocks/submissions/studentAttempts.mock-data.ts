import type { StudentAttempt } from '@/features/submissions/types/attempt.types'

export function createMockStudentAttempt(input: { attemptId: string; assignmentId: string; classId: string; durationMinutes: number }): StudentAttempt {
  const startedAt = new Date()
  return {
    attemptId: input.attemptId,
    assignmentId: input.assignmentId,
    classId: input.classId,
    startedAt: startedAt.toISOString(),
    expiresAt: new Date(startedAt.getTime() + input.durationMinutes * 60_000).toISOString(),
    status: 'in_progress',
    answers: [],
    flaggedQuestionIds: [],
    currentQuestionIndex: 0,
  }
}
