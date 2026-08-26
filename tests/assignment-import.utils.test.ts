import { describe, expect, it } from 'vitest'
import { bboxToPercentStyle } from '@/features/assignments/utils/assignmentPreview.utils'
import { isAssignmentQuestionValid, validateAssignmentFile, validatePublication } from '@/features/assignments/utils/assignmentValidation'
import { mapAssignmentQuestionResponse } from '@/features/assignments/services/assignmentReviewMapper'
import { getAssignmentPublicationDraft, removeAssignmentPublicationDraft, saveAssignmentPublicationDraft } from '@/features/assignments/services/assignmentPublicationDraftStorage'
import { createMockAssignmentJob, mockAssignmentJobs } from '@/mocks/assignmentImport.data'

describe('assignment validation', () => {
  it('validates imported files', () => {
    expect(validateAssignmentFile(new File(['pdf'], 'exam.pdf', { type: 'application/pdf' }), 20)).toBeNull()
    expect(validateAssignmentFile(new File([], 'empty.pdf', { type: 'application/pdf' }), 20)?.code).toBe('EMPTY')
    expect(validateAssignmentFile(new File(['x'], 'exam.txt', { type: 'text/plain' }), 20)?.code).toBe('TYPE')
    expect(validateAssignmentFile(new File([new Uint8Array(2 * 1024 * 1024)], 'large.pdf', { type: 'application/pdf' }), 1)?.code).toBe('SIZE')
  })

  it('validates publication settings', () => {
    const exam = { assignmentType: 'EXAM' as const, title: 'Kiểm tra', description: '', sessionId: null, durationMinutes: 45, deadline: null, allowLateSubmission: false }
    expect(validatePublication({ ...exam, durationMinutes: 0 }).durationMinutes).toBeTruthy()
    expect(validatePublication({ ...exam, deadline: new Date(Date.now() - 1000).toISOString() }).deadline).toBeTruthy()
    expect(validatePublication(exam)).toEqual({})
    expect(validatePublication({ ...exam, assignmentType: 'HOMEWORK', durationMinutes: null }).deadline).toBeTruthy()
    expect(validatePublication({ ...exam, assignmentType: 'HOMEWORK', durationMinutes: null, deadline: new Date(Date.now() + 60_000).toISOString() })).toEqual({})
  })

  it('validates single and multiple correct-answer modes', () => {
    const base = {
      type: 'MULTIPLE_CHOICE' as const,
      content: 'Chọn đáp án',
      score: 2,
      options: [
        { optionId: 'a', content: 'A', isCorrect: true },
        { optionId: 'b', content: 'B', isCorrect: false },
        { optionId: 'c', content: 'C', isCorrect: false },
      ],
      answerGuide: null,
    }
    expect(isAssignmentQuestionValid({ ...base, selectionMode: 'SINGLE' })).toBe(true)
    expect(isAssignmentQuestionValid({ ...base, selectionMode: 'MULTIPLE' })).toBe(false)
    expect(isAssignmentQuestionValid({ ...base, selectionMode: 'MULTIPLE', options: base.options.map((option, index) => ({ ...option, isCorrect: index < 2 })) })).toBe(true)
    expect(isAssignmentQuestionValid({ ...base, selectionMode: 'SINGLE', options: base.options.map((option, index) => ({ ...option, isCorrect: index < 2 })) })).toBe(false)
  })

  it('normalizes legacy multiple-choice responses to single-answer mode', () => {
    const question = mapAssignmentQuestionResponse({
      questionId: 'legacy',
      type: 'MULTIPLE_CHOICE',
      content: 'Câu cũ',
      score: 1,
      orderIndex: 1,
      options: [],
      source: { pageNumber: 1, bbox: { x: 0, y: 0, width: 1, height: 1 } },
    })
    expect(question.selectionMode).toBe('SINGLE')
  })

  it('creates a mock review with 23 continuous and valid questions', () => {
    const job = createMockAssignmentJob({
      examName: 'Đề kiểm tra 23 câu',
      classId: 'class-mock-23',
      fileName: 'de-kiem-tra.docx',
      subjectName: 'Toán',
      gradeLevel: '9',
    })
    const questions = mockAssignmentJobs.get(job.jobId)?.review.questions ?? []

    expect(questions).toHaveLength(23)
    expect(questions.map((question) => question.orderIndex)).toEqual(Array.from({ length: 23 }, (_, index) => index + 1))
    expect(questions.every(isAssignmentQuestionValid)).toBe(true)
    expect(questions.some((question) => question.selectionMode === 'SINGLE')).toBe(true)
    expect(questions.some((question) => question.selectionMode === 'MULTIPLE')).toBe(true)
    expect(questions.some((question) => question.type === 'ESSAY')).toBe(true)
  })

  it('persists publication drafts per processing job', () => {
    const draft = { assignmentType: 'HOMEWORK' as const, title: 'Bài về nhà', description: '', sessionId: 'session-1', durationMinutes: null, deadline: new Date(Date.now() + 60_000).toISOString(), allowLateSubmission: true }
    saveAssignmentPublicationDraft('job-draft', draft)
    expect(getAssignmentPublicationDraft('job-draft')).toEqual(draft)
    removeAssignmentPublicationDraft('job-draft')
    expect(getAssignmentPublicationDraft('job-draft')).toBeNull()
  })

  it('converts normalized bbox coordinates to percentages', () => {
    expect(bboxToPercentStyle({ x: 0.1, y: 0.2, width: 0.5, height: 0.25 })).toEqual({ left: '10%', top: '20%', width: '50%', height: '25%' })
    expect(bboxToPercentStyle({ x: -1, y: 2, width: 3, height: -2 })).toEqual({ left: '0%', top: '100%', width: '100%', height: '0%' })
  })
})
