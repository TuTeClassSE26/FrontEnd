import { describe, expect, it } from 'vitest'
import { isAssignmentQuestionValid, validateAssignmentFile } from '@/features/assignments/utils/assignmentValidation'
import { mapAssignmentImportJobResponse, mapAssignmentQuestionResponse } from '@/features/assignments/services/assignmentReviewMapper'
import type { ExamImportReviewQuestionResponseDto } from '@/features/assignments/types/assignmentReview.types'

function createBackendMcqQuestions(count = 23): ExamImportReviewQuestionResponseDto[] {
  return Array.from({ length: count }, (_, index) => {
    const orderIndex = index + 1
    return {
      questionId: `q-${orderIndex}`,
      orderIndex,
      questionType: 'MCQ',
      content: `Câu hỏi trắc nghiệm số ${orderIndex}`,
      score: 1,
      explanation: null,
      choices: [
        { optionId: `q${orderIndex}-a`, content: 'Đáp án A', isCorrect: true, orderIndex: 1 },
        { optionId: `q${orderIndex}-b`, content: 'Đáp án B', isCorrect: false, orderIndex: 2 },
      ],
      reviewIssues: [],
    }
  })
}

describe('assignment validation and Backend mapping', () => {
  it('validates imported files', () => {
    expect(validateAssignmentFile(new File(['pdf'], 'exam.pdf', { type: 'application/pdf' }), 50)).toBeNull()
    expect(validateAssignmentFile(new File([], 'empty.pdf', { type: 'application/pdf' }), 50)?.code).toBe('EMPTY')
    expect(validateAssignmentFile(new File(['x'], 'exam.txt', { type: 'text/plain' }), 50)?.code).toBe('TYPE')
  })

  it('accepts only MCQ with exactly one correct answer', () => {
    const base = { orderIndex: 1, content: 'Chọn đáp án', score: 2, options: [
      { optionId: 'a', content: 'A', isCorrect: true, orderIndex: 1 },
      { optionId: 'b', content: 'B', isCorrect: false, orderIndex: 2 },
    ] }
    expect(isAssignmentQuestionValid(base)).toBe(true)
    expect(isAssignmentQuestionValid({ ...base, options: base.options.map((option) => ({ ...option, isCorrect: true })) })).toBe(false)
    expect(isAssignmentQuestionValid({ ...base, type: 'ESSAY', options: [] })).toBe(false)
  })

  it('maps Backend question and nested job errors', () => {
    const question = mapAssignmentQuestionResponse({ questionId: 'q-1', orderIndex: 1, questionType: 'MCQ', content: 'Câu hỏi', score: 1, explanation: null, choices: [{ optionId: 'a', content: 'A', isCorrect: true, orderIndex: 1 }], reviewIssues: [] })
    expect(question.type).toBe('MULTIPLE_CHOICE')
    expect(question.options[0].orderIndex).toBe(1)
    const job = mapAssignmentImportJobResponse({ jobId: 'job-1', status: 'FAILED', progress: 45, currentStage: 'ExtractingQuestions', previewAvailable: false, completedAt: null, error: { code: 'DOCUMENT_CORRUPT', message: 'Không thể đọc file.' } }, { examName: 'Đề Toán', classId: 'class-1' })
    expect(job).toMatchObject({ currentStage: 'EXTRACTION', errorCode: 'DOCUMENT_CORRUPT', errorMessage: 'Không thể đọc file.' })
  })

  it('creates 23 continuous Backend-compatible MCQ questions', () => {
    const questions = createBackendMcqQuestions()
    expect(questions).toHaveLength(23)
    expect(questions.map((question) => question.orderIndex)).toEqual(Array.from({ length: 23 }, (_, index) => index + 1))
    expect(questions.every((question) => question.questionType === 'MCQ')).toBe(true)
    expect(questions.every((question) => question.choices.filter((choice) => choice.isCorrect).length === 1)).toBe(true)
    expect(questions.every((question) => mapAssignmentQuestionResponse(question).type === 'MULTIPLE_CHOICE')).toBe(true)
  })
})
