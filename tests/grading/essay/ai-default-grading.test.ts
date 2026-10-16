import { describe, expect, it } from 'vitest'
import { applyGradeSnapshot, getAiFeedbackComment, mapTeacherGradingResponse } from '@/features/grading/services/teacherGradingMapper'
import type { TeacherAssignmentGradingResponse, TeacherGradingAnswerResponse } from '@/features/grading/types/teacherGrading.types'

function snapshot(answer: Partial<TeacherGradingAnswerResponse>) {
  const data = {
    assignmentId: 'assignment-1', classId: 'class-1', title: 'Bài kiểm tra', className: 'Lớp 10', totalScore: 10,
    questions: [{ questionId: 'question-1', questionType: 'ESSAY', content: 'Câu hỏi', score: 10, options: [] }],
    students: [{ studentId: 'student-1', attemptId: 'attempt-1', name: 'Học sinh', status: 'Submitted',
      answers: [{ questionId: 'question-1', score: null, attachments: [], ...answer }] }],
  } satisfies TeacherAssignmentGradingResponse
  return mapTeacherGradingResponse(data).students[0].answers[0]
}

describe('AI default grading policy', () => {
  it('loads the latest batch score and feedback over an older stored score', () => {
    const answer = snapshot({ score: 9, comment: 'Nhận xét cũ', aiSuggestedScore: 6.68,
      gradingStatus: 'AI_SUGGESTED', gradedBy: 'TEACHER_MANUAL',
      aiFeedbackJson: JSON.stringify({ suggested_score: 6.68, feedback: 'Cần kiểm tra bước biến đổi' }) })
    expect(answer.score).toBe(6.68)
    expect(answer.comment).toBe('Cần kiểm tra bước biến đổi')
  })

  it('preserves a saved teacher override and deliberately cleared comment on reload', () => {
    const answer = snapshot({ score: 8, comment: '', aiSuggestedScore: 6.68,
      gradingStatus: 'UNGRADED', gradedBy: 'TEACHER_MANUAL',
      aiFeedbackJson: JSON.stringify({ feedback: 'Nhận xét AI trước đó' }) })
    expect(answer.score).toBe(8)
    expect(answer.comment).toBe('')
  })

  it('replaces a manual score even when AI regrading returns the same previous AI score', () => {
    const saved = { score: 8, comment: 'Giáo viên sửa', aiSuggestedScore: 6.68, gradedBy: 'TEACHER_MANUAL' }
    expect(snapshot({ ...saved, gradingStatus: 'UNGRADED' }).score).toBe(8)
    expect(snapshot({ ...saved, gradingStatus: 'AI_SUGGESTED' }).score).toBe(6.68)
  })

  it('keeps zero and full marks as valid default scores', () => {
    expect(snapshot({ aiSuggestedScore: 0, gradingStatus: 'AI_SUGGESTED' }).score).toBe(0)
    expect(snapshot({ aiSuggestedScore: 10, gradingStatus: 'AI_SUGGESTED' }).score).toBe(10)
  })

  it('reads feedback from batch and single-question payloads', () => {
    for (const key of ['feedback', 'generalFeedback', 'general_feedback', 'GeneralFeedback']) {
      expect(getAiFeedbackComment(JSON.stringify({ [key]: 'Nhận xét AI' }))).toBe('Nhận xét AI')
    }
    expect(getAiFeedbackComment('Nhận xét dạng văn bản')).toBe('Nhận xét dạng văn bản')
    expect(getAiFeedbackComment(JSON.stringify([{ feedback: 'Bước tính đúng' }, { feedback: 'Thiếu kết luận' }]))).toBe('Bước tính đúng\nThiếu kết luận')
  })
})


describe('saved AI feedback reconciliation', () => {
  const student = () => ({ studentId: 's', attemptId: 'a', name: 'Student', initials: 'S', color: '', submittedAt: '', status: 'needs_grading' as const,
    generalComment: '', finalScore: null, subtotal: 0, mcqEarned: 0, mcqMax: 0, essayEarned: 0, essayMax: 5, pendingEssayCount: 1,
    answers: [snapshot({ aiSuggestedScore: 2, aiFeedbackJson: JSON.stringify({ suggestedScore: 2, stepEvaluations: [{ deduction: 3 }] }) })] })

  it('refreshes the preferred parsed result when the backend replaces feedback', () => {
    const updated = applyGradeSnapshot(student(), { attemptId: 'a', status: 'Submitted', score: null, totalScore: 5,
      answers: [{ questionId: 'question-1', attachments: [], aiSuggestedScore: 4, aiFeedbackJson: JSON.stringify({ suggestedScore: 4, stepEvaluations: [{ deduction: 1 }] }) }] })
    expect(updated.answers[0].aiResult).toMatchObject({ suggestedScore: 4, stepEvaluations: [{ deduction: 1 }] })
  })

  it('honors explicit backend nulls instead of resurrecting previous suggestions', () => {
    const updated = applyGradeSnapshot(student(), { attemptId: 'a', status: 'Submitted', score: null, totalScore: 5,
      answers: [{ questionId: 'question-1', attachments: [], aiSuggestedScore: null, aiFeedbackJson: null }] })
    expect(updated.answers[0]).toMatchObject({ aiSuggestedScore: null, aiFeedbackJson: null, aiResult: null })
  })
})
