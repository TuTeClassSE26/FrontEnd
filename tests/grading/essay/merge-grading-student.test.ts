import { mergeServerGradingStudent } from '@/features/grading/utils/mergeGradingStudent'
import type { TeacherGradingAnswer, TeacherGradingStudent } from '@/features/grading/types/teacherGrading.types'
import { describe, expect, it } from 'vitest'

const answer = (questionId: string, patch: Partial<TeacherGradingAnswer> = {}): TeacherGradingAnswer =>
  ({ questionId, score: null, comment: '', ...patch })
const student = (answers: TeacherGradingAnswer[], patch: Partial<TeacherGradingStudent> = {}): TeacherGradingStudent => ({
  studentId: 's1', attemptId: 'a1', name: 'A', initials: 'A', color: '#000', submittedAt: '', status: 'needs_grading',
  generalComment: '', answers, finalScore: null, subtotal: 0, mcqEarned: 0, mcqMax: 0, essayEarned: 0, essayMax: 0,
  pendingEssayCount: 0, version: 'v1', ...patch,
})

describe('mergeServerGradingStudent', () => {
  it('keeps the teacher score on the edited answer and the AI result on every other answer', () => {
    const local = student([
      answer('q1', { score: 6, gradingStatus: 'UNGRADED', gradedBy: 'TEACHER_MANUAL' }),
      answer('q2', { score: null }),
    ], { saveState: 'error' })
    const server = student([
      answer('q1', { score: 2, aiSuggestedScore: 2, gradingStatus: 'AI_SUGGESTED', gradedBy: 'AI' }),
      answer('q2', { score: 3, aiSuggestedScore: 3, gradingStatus: 'AI_SUGGESTED', gradedBy: 'AI' }),
    ], { version: 'v2' })
    const { student: merged, hasLocalEdits } = mergeServerGradingStudent(local, server)
    expect(hasLocalEdits).toBe(true)
    expect(merged.version).toBe('v2')
    expect(merged.answers[0]).toMatchObject({ score: 6, gradedBy: 'TEACHER_MANUAL', gradingStatus: 'UNGRADED', aiSuggestedScore: 2 })
    expect(merged.answers[1]).toMatchObject({ score: 3, gradingStatus: 'AI_SUGGESTED' })
  })

  it('drops answers whose question no longer exists and reports nothing to save when there are no edits', () => {
    const local = student([answer('gone', { score: 1, gradedBy: 'TEACHER_MANUAL' })], { saveState: 'error' })
    const server = student([answer('q1')], { version: 'v2' })
    const { student: merged, hasLocalEdits } = mergeServerGradingStudent(local, server)
    expect(merged.answers.map(item => item.questionId)).toEqual(['q1'])
    expect(hasLocalEdits).toBe(false)
  })

  it('keeps a typed comment without turning an AI answer into a manual grade', () => {
    const local = student([answer('q1', { comment: 'Nhận xét', score: 2, gradedBy: 'AI', gradingStatus: 'UNGRADED' })], { saveState: 'saving' })
    const server = student([answer('q1', { score: 2, aiSuggestedScore: 2, gradingStatus: 'AI_SUGGESTED', gradedBy: 'AI' })], { version: 'v2' })
    const { student: merged, hasLocalEdits } = mergeServerGradingStudent(local, server)
    expect(hasLocalEdits).toBe(true)
    expect(merged.answers[0]).toMatchObject({ comment: 'Nhận xét', gradedBy: 'AI', gradingStatus: 'AI_SUGGESTED' })
  })
})
