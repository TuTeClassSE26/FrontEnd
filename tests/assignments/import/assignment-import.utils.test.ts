import { describe, expect, it } from 'vitest'
import { isAssignmentQuestionValid, getAssignmentQuestionCompleteness, isBalancedMathText, listTeacherReviewIssues, teacherReviewIssueMessage, validateAssignmentFile } from '@/features/assignments/utils/assignmentValidation'
import { mapAssignmentImportJobResponse, mapAssignmentQuestionResponse, mapAssignmentReviewResponse } from '@/features/assignments/services/assignmentReviewMapper'
import type { ExamImportReviewQuestionResponseDto } from '@/features/assignments/types/assignmentReview.types'
import { hasRichAssignmentContent } from '@/features/assignments/utils/assignmentQuestionPresentation'
import { withPdfPage, assignmentPdfSourceUrl } from '@/features/assignments/utils/assignmentPdfPreview'
import { bboxToPercentStyle, isNormalizedBbox } from '@/features/assignments/utils/bbox.utils'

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

  it('validates single-answer, multiple-answer and essay questions', () => {
    const base = { orderIndex: 1, content: 'Chọn đáp án', score: 2, options: [
      { optionId: 'a', content: 'A', isCorrect: true, orderIndex: 1 },
      { optionId: 'b', content: 'B', isCorrect: false, orderIndex: 2 },
    ] }
    expect(isAssignmentQuestionValid(base)).toBe(true)
    expect(isAssignmentQuestionValid({ ...base, selectionMode: 'MULTIPLE', options: base.options.map((option) => ({ ...option, isCorrect: true })) })).toBe(true)
    expect(isAssignmentQuestionValid({ ...base, selectionMode: 'MULTIPLE' })).toBe(false)
    expect(isAssignmentQuestionValid({ ...base, type: 'ESSAY', options: [] })).toBe(true)
    expect(getAssignmentQuestionCompleteness({ ...base, type: 'ESSAY', options: [] })).toEqual({
      ready: false,
      label: 'Chưa có đáp án',
      issues: ['Chưa có đáp án'],
    })
    expect(getAssignmentQuestionCompleteness({ ...base, type: 'ESSAY', options: [], explanation: 'Cách giải' }).ready).toBe(true)
    expect(getAssignmentQuestionCompleteness({
      ...base,
      options: base.options.map((option) => ({ ...option, isCorrect: false })),
    })).toEqual({ ready: false, label: 'Chưa chọn đáp án', issues: ['Chưa chọn đáp án đúng'] })
    expect(getAssignmentQuestionCompleteness({ ...base, content: '' }).label).toBe('Chưa hoàn chỉnh')
  })

  it('maps Backend question and nested job errors', () => {
    const question = mapAssignmentQuestionResponse({ questionId: 'q-1', orderIndex: 1, questionType: 'MCQ', content: 'Câu hỏi', score: 1, explanation: null, choices: [{ optionId: 'a', content: 'A', isCorrect: true, orderIndex: 1 }], reviewIssues: [] })
    expect(question.type).toBe('MULTIPLE_CHOICE')
    expect(question.options[0].orderIndex).toBe(1)
    const job = mapAssignmentImportJobResponse({ jobId: 'job-1', status: 'FAILED', progress: 45, currentStage: 'ExtractingQuestions', previewAvailable: false, completedAt: null, error: { code: 'DOCUMENT_CORRUPT', message: 'Không thể đọc file.' } }, { examName: 'Đề Toán', classId: 'class-1' })
    expect(job).toMatchObject({ currentStage: 'EXTRACTION', errorCode: 'DOCUMENT_CORRUPT', errorMessage: 'Không thể đọc file.' })
  })

  it('only enables the editor preview for actual Markdown or LaTeX', () => {
    expect(hasRichAssignmentContent('11')).toBe(false)
    expect(hasRichAssignmentContent('Phương án thông thường')).toBe(false)
    expect(hasRichAssignmentContent('$x = 11$')).toBe(true)
    expect(hasRichAssignmentContent('![Hình](fig_1.png)')).toBe(true)
    expect(hasRichAssignmentContent('**Đáp án**')).toBe(true)
  })

  it('validates and converts normalized BBox coordinates', () => {
    const bbox = { x: 0.1, y: 0.25, width: 0.5, height: 0.2 }
    expect(isNormalizedBbox(bbox)).toBe(true)
    expect(bboxToPercentStyle(bbox)).toEqual({ left: '10%', top: '25%', width: '50%', height: '20%' })
    expect(isNormalizedBbox({ ...bbox, x: 0.8 })).toBe(false)
  })

  it('maps the extended AI review contract without repeating choice labels', () => {
    const question = mapAssignmentQuestionResponse({
      questionId: 'q-math',
      orderIndex: 4,
      sequence: 12,
      label: 'Câu 12a',
      questionType: 'MCQ',
      contentFormat: 'markdown',
      content: 'Tính $x^2$',
      imageKey: 'fig_1.png',
      imageUrl: 'https://assets.example/fig_1.png',
      sourceBlockIds: ['block-1'],
      pageNumber: 4,
      score: 1,
      explanation: null,
      choices: [
        { optionId: 'a', label: 'A', content: 'A. $x = 1$', isCorrect: true, orderIndex: 1 },
        { optionId: 'b', label: 'B', content: '$x = 2$', isCorrect: true, orderIndex: 2 },
      ],
      answers: ['B'],
      reviewIssues: [],
    })

    expect(question).toMatchObject({
      label: 'Câu 12a', sequence: 12, contentFormat: 'markdown', imageKey: 'fig_1.png', selectionMode: 'MULTIPLE',
      imageUrl: 'https://assets.example/fig_1.png', sourceBlockIds: ['block-1'], pageNumber: 4,
    })
    expect(question.options).toEqual([
      expect.objectContaining({ label: 'A', content: '$x = 1$' }),
      expect.objectContaining({ label: 'B', content: '$x = 2$', isCorrect: true }),
    ])
  })

  it('normalizes AI severities and blocks review when no correct answer exists', () => {
    const response = mapAssignmentReviewResponse({
      jobId: 'job-1', status: 'REVIEW_REQUIRED', examName: 'Đề AI', subjectId: 'subject-1', gradeId: '12', sessionId: 'session-1', durationMinutes: 60,
      previewUrl: null, previewReference: null,
      blocks: [{ blockId: 'block-1', pageNumber: 2, blockType: 'formula', bbox: { x: 0.1, y: 0.2, width: 0.3, height: 0.1 }, text: 'x' }],
      questions: [{
        questionId: 'q-1', orderIndex: 1, questionType: 'MCQ', content: 'Chọn đáp án', score: 1, explanation: null,
        choices: [
          { optionId: 'a', label: 'A', content: 'A', isCorrect: false, orderIndex: 1 },
          { optionId: 'b', label: 'B', content: 'B', isCorrect: false, orderIndex: 2 },
        ],
        sourceBlockIds: ['block-1'],
        pageNumber: 2,
        reviewIssues: [{ code: 'invalidLatex', message: 'Công thức lỗi', severity: 'critical', field: 'block:1', pageNumber: 2, blockId: 'block-1', bbox: { x: 0.1, y: 0.2, width: 0.3, height: 0.1 } }],
      }],
      reviewIssues: [{ code: 'lowConfidence', message: 'Độ tin cậy thấp', severity: 'low', field: null }],
    })

    expect(response.reviewIssues.map((issue) => issue.severity)).toEqual(['INFO', 'ERROR'])
    expect(response.durationMinutes).toBe(60)
    expect(response.blocks).toHaveLength(1)
    expect(response.questions[0].pageNumber).toBe(2)
    expect(response.reviewIssues[1]).toMatchObject({ pageNumber: 2, blockId: 'block-1', code: 'invalidLatex', bbox: { x: 0.1, y: 0.2, width: 0.3, height: 0.1 } })
    expect(listTeacherReviewIssues(response.reviewIssues)).toEqual([
      expect.objectContaining({
        message: teacherReviewIssueMessage({ code: 'invalidLatex' }),
        issue: expect.objectContaining({ questionId: 'q-1', code: 'invalidLatex' }),
      }),
    ])
    expect(teacherReviewIssueMessage({ message: 'Unbalanced braces or invalid LaTeX syntax in expression: \\title{ THỬ SÚC' })).toMatch(/Công thức/)
    expect(isBalancedMathText('$D=(0 ; 1]$.')).toBe(true)
    expect(isBalancedMathText(String.raw`\begin{tabular}[t]{|l|l|} \hline Nhóm & [0;1) \\ \hline \end{tabular}`)).toBe(true)
    expect(listTeacherReviewIssues(
      [{ issueId: 'latex-1', questionId: 'q-2', code: 'invalidLatex', message: 'Invalid LaTeX syntax or unbalanced delimiters/environments in choice A' }],
      [{ questionId: 'q-2', content: 'Tập xác định', options: [{ label: 'A', content: '$D=(-\\infty ; 1]$.' }] }],
    )).toEqual([])
    expect(listTeacherReviewIssues([
      { issueId: 'conflict-1', questionId: 'q-5', code: 'llmVerifierConflict', message: 'Đáp án generator xung đột với LLM verifier độc lập.' },
    ])).toEqual([])
    expect(isAssignmentQuestionValid(response.questions[0])).toBe(false)
  })

  it('treats a missing or non-positive AI duration as unlimited', () => {
    const base = {
      jobId: 'job-1', status: 'REVIEW_REQUIRED' as const, examName: 'Đề AI', subjectId: 'subject-1', gradeId: 'Grade9', sessionId: 'session-1',
      previewUrl: null, previewReference: null, questions: [], reviewIssues: [],
    }

    expect(mapAssignmentReviewResponse(base).durationMinutes).toBeNull()
    expect(mapAssignmentReviewResponse({ ...base, durationMinutes: 0 }).durationMinutes).toBeNull()
    expect(mapAssignmentReviewResponse({ ...base, durationMinutes: -15 }).durationMinutes).toBeNull()
  })

  it('creates 23 continuous Backend-compatible MCQ questions', () => {
    const questions = createBackendMcqQuestions()
    expect(questions).toHaveLength(23)
    expect(questions.map((question) => question.orderIndex)).toEqual(Array.from({ length: 23 }, (_, index) => index + 1))
    expect(questions.every((question) => question.questionType === 'MCQ')).toBe(true)
    expect(questions.every((question) => question.choices.filter((choice) => choice.isCorrect).length === 1)).toBe(true)
    expect(questions.every((question) => mapAssignmentQuestionResponse(question).type === 'MULTIPLE_CHOICE')).toBe(true)
  })

  it('appends a PDF page fragment without breaking query signatures', () => {
    expect(withPdfPage('https://cdn.example/preview.pdf?sig=1', 4)).toBe('https://cdn.example/preview.pdf?sig=1#page=4')
    expect(withPdfPage('https://cdn.example/preview.pdf#page=1', 3)).toBe('https://cdn.example/preview.pdf#page=3')
    expect(withPdfPage('https://cdn.example/preview.pdf', null)).toBe('https://cdn.example/preview.pdf')
    expect(withPdfPage('https://cdn.example/preview.pdf?sig=1', 4, 'page-width')).toBe('https://cdn.example/preview.pdf?sig=1#page=4&zoom=page-width')
    expect(assignmentPdfSourceUrl('https://cdn.example/preview.pdf?sig=1#page=4')).toBe('https://cdn.example/preview.pdf?sig=1')
  })
})
