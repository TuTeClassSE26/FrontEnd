import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { resolveAssignmentWorkflowStep } from '@/features/assignments/components/teacher/AssignmentWorkflowContainer'
import { QuestionNavigator } from '@/features/assignments/components/teacher/editor/QuestionNavigator'
import { StudentQuestionPreview } from '@/features/assignments/components/teacher/editor/StudentQuestionPreview'
import { AssignmentProcessingScreen } from '@/features/assignments/components/teacher/processing/AssignmentProcessingScreen'
import { QuestionEditor } from '@/features/assignments/components/teacher/editor/QuestionEditor'
import { AssignmentSettingsBackAction, AssignmentSettingsPublishAction, AssignmentSettingsScreen } from '@/features/assignments/components/teacher/settings/AssignmentSettingsScreen'
import { AssignmentRow } from '@/features/assignments/components/teacher/list/TeacherAssignmentTable'
import type { AssignmentQuestion } from '@/features/assignments/types/assignmentQuestion.types'
import type { AssignmentReview } from '@/features/assignments/types/assignmentReview.types'

const review: AssignmentReview = {
  job: { jobId: 'job-1', status: 'REVIEW_REQUIRED', progress: 100, currentStage: 'COMPLETED', examName: 'Đề Toán', classId: 'class-1' },
  className: '9A', subjectName: 'Toán', gradeLevel: '9', originalFileName: 'de.pdf', previewPdfUrl: null, previewPages: [], reviewIssues: [],
  questions: [{ questionId: 'q-1', type: 'MULTIPLE_CHOICE', content: 'Kết quả là?', score: 2, orderIndex: 1, source: { pageNumber: 1, bbox: { x: 0, y: 0, width: 1, height: 1 } }, options: [{ optionId: 'a', content: 'Một', isCorrect: true }, { optionId: 'b', content: 'Hai', isCorrect: false }] }],
}

describe('assignment wizard', () => {
  it('normalizes legacy and invalid steps from the job status', () => {
    expect(resolveAssignmentWorkflowStep('PROCESSING', 'review')).toBeNull()
    expect(resolveAssignmentWorkflowStep('REVIEW_REQUIRED', 'invalid')).toBe('editor')
    expect(resolveAssignmentWorkflowStep('REVIEW_REQUIRED', 'preview')).toBe('editor')
    expect(resolveAssignmentWorkflowStep('REVIEW_REQUIRED', 'review')).toBe('settings')
    expect(resolveAssignmentWorkflowStep('REVIEW_REQUIRED', 'publication')).toBe('settings')
    expect(resolveAssignmentWorkflowStep('VERIFIED', 'editor')).toBe('settings')
  })

  it('collapses the student preview and keeps a clear restore action', () => {
    const onToggleCollapsed = vi.fn()
    render(<StudentQuestionPreview question={review.questions[0]} collapsed onToggleCollapsed={onToggleCollapsed} />)
    expect(screen.queryByText('Góc nhìn học sinh')).not.toBeInTheDocument()
    expect(screen.queryByText('Kết quả là?')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Hiện góc nhìn học sinh' }))
    expect(onToggleCollapsed).toHaveBeenCalledOnce()
  })

  it('keeps the student preview heading and question metadata in one compact row', () => {
    const { container } = render(<StudentQuestionPreview question={review.questions[0]} collapsed={false} onToggleCollapsed={vi.fn()} />)
    const meta = container.querySelector('.teacher-exam-import__preview-meta')
    expect(meta).toHaveTextContent('Góc nhìn học sinhCâu 1 · 2 điểm')
  })

  it('allows local student answers without revealing the correct answer', () => {
    const singleQuestion: AssignmentQuestion = { ...review.questions[0], selectionMode: 'SINGLE', confidence: 95 }
    const multipleQuestion: AssignmentQuestion = {
      ...singleQuestion,
      questionId: 'q-2',
      orderIndex: 2,
      selectionMode: 'MULTIPLE',
      options: [
        { optionId: 'a', content: 'Một', isCorrect: true },
        { optionId: 'b', content: 'Hai', isCorrect: true },
      ],
    }
    const { container, rerender } = render(<StudentQuestionPreview question={singleQuestion} collapsed={false} onToggleCollapsed={vi.fn()} />)
    const singleAnswers = container.querySelectorAll<HTMLInputElement>('.teacher-exam-import__student-option .ant-radio-input')
    fireEvent.click(singleAnswers[1])
    expect(singleAnswers[1]).toBeChecked()
    expect(container.querySelector('.is-correct')).not.toBeInTheDocument()
    expect(screen.queryByText(/Độ tin cậy/)).not.toBeInTheDocument()

    rerender(<StudentQuestionPreview question={multipleQuestion} collapsed={false} onToggleCollapsed={vi.fn()} />)
    const multipleAnswers = container.querySelectorAll<HTMLInputElement>('.teacher-exam-import__student-option .ant-checkbox-input')
    fireEvent.click(multipleAnswers[0])
    fireEvent.click(multipleAnswers[1])
    expect(multipleAnswers[0]).toBeChecked()
    expect(multipleAnswers[1]).toBeChecked()

    rerender(<StudentQuestionPreview question={singleQuestion} collapsed={false} onToggleCollapsed={vi.fn()} />)
    expect(container.querySelectorAll<HTMLInputElement>('.teacher-exam-import__student-option .ant-radio-input')[1]).toBeChecked()

    const essayQuestion: AssignmentQuestion = {
      ...singleQuestion,
      questionId: 'q-3',
      orderIndex: 3,
      type: 'ESSAY',
      options: [],
      answerGuide: 'Đáp án chỉ dành cho giáo viên',
    }
    rerender(<StudentQuestionPreview question={essayQuestion} collapsed={false} onToggleCollapsed={vi.fn()} />)
    const essayAnswer = screen.getByPlaceholderText('Nhập câu trả lời...')
    fireEvent.change(essayAnswer, { target: { value: 'Bài làm thử của học sinh' } })
    expect(essayAnswer).toHaveValue('Bài làm thử của học sinh')
    expect(screen.queryByText('Đáp án chỉ dành cho giáo viên')).not.toBeInTheDocument()
  })

  it('shows conditional homework and exam settings', () => {
    const value = { assignmentType: 'HOMEWORK' as const, title: 'Bài tập Toán', description: '', sessionId: null, durationMinutes: null, deadline: null, allowLateSubmission: false }
    render(<AssignmentSettingsScreen status="REVIEW_REQUIRED" review={review} className="Lớp 9A" sessions={[]} sessionsLoading={false} sessionsError={null} value={value} errors={{ deadline: 'Bài tập phải có hạn nộp.' }} blockingCount={0} submitError={false} dialogOpen={false} isSubmitting={false} onChange={vi.fn()} onCancelDialog={vi.fn()} onConfirm={vi.fn()} />)
    expect(screen.queryByText('Thời gian làm bài (phút)')).not.toBeInTheDocument()
    expect(screen.getByText('Bài tập phải có hạn nộp.')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Lớp 9A')).toHaveAttribute('readonly')
    expect(screen.getByText('de.pdf')).toBeInTheDocument()
    const titleInput = screen.getByDisplayValue('Bài tập Toán')
    expect(titleInput).toHaveAttribute('aria-required', 'true')
    expect(titleInput.closest('label')).not.toHaveTextContent('*')
    expect(screen.getByText('Cho phép học sinh nộp muộn').parentElement).toHaveTextContent('Cho phép học sinh nộp muộn· Chỉ áp dụng khi bài có hạn nộp.')
  })

  it('provides settings actions for the workflow header', () => {
    const onBackToEditor = vi.fn()
    const onPublishRequest = vi.fn()
    const { rerender } = render(<>
      <AssignmentSettingsBackAction status="REVIEW_REQUIRED" onBackToEditor={onBackToEditor} />
      <AssignmentSettingsPublishAction status="REVIEW_REQUIRED" blockingCount={0} isSubmitting={false} onPublishRequest={onPublishRequest} />
    </>)
    fireEvent.click(screen.getByRole('button', { name: /Quay lại chỉnh sửa/ }))
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận và xuất bản/ }))
    expect(onBackToEditor).toHaveBeenCalledOnce()
    expect(onPublishRequest).toHaveBeenCalledOnce()
    rerender(<>
      <AssignmentSettingsBackAction status="VERIFIED" onBackToEditor={onBackToEditor} />
      <AssignmentSettingsPublishAction status="VERIFIED" blockingCount={0} isSubmitting={false} onPublishRequest={onPublishRequest} />
    </>)
    expect(screen.queryByRole('button', { name: /Quay lại chỉnh sửa/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Thử xuất bản lại/ })).toBeInTheDocument()
  })

  it('shows question navigation as number-only accessible cells', () => {
    const questions: AssignmentQuestion[] = Array.from({ length: 31 }, (_, index) => ({
      questionId: `q-${index + 1}`,
      type: index % 2 === 0 ? 'MULTIPLE_CHOICE' : 'ESSAY',
      content: `Nội dung câu ${index + 1}`,
      score: 2,
      orderIndex: index + 1,
      options: [],
      source: { pageNumber: 1, bbox: { x: 0, y: 0, width: 1, height: 1 } },
    }))
    const onSelect = vi.fn()
    render(<QuestionNavigator questions={questions} selectedId="q-1" onSelect={onSelect} />)
    const tabs = screen.getAllByRole('tab')
    expect(tabs).toHaveLength(31)
    expect(tabs[0]).toHaveTextContent(/^1$/)
    expect(tabs[0]).toHaveAccessibleName('Câu 1, Trắc nghiệm, 2 điểm')
    expect(screen.queryByText('Nội dung câu 1')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Câu 31, Trắc nghiệm, 2 điểm' }))
    expect(onSelect).toHaveBeenCalledWith(questions[30])
  })

  it('navigates all 23 mock-sized question cells with direct and adjacent controls', () => {
    const questions: AssignmentQuestion[] = Array.from({ length: 23 }, (_, index) => ({
      questionId: `mock-q-${index + 1}`,
      type: 'ESSAY',
      content: `Câu hỏi ${index + 1}`,
      score: 1,
      orderIndex: index + 1,
      options: [],
      source: { pageNumber: 1, bbox: { x: 0, y: 0, width: 1, height: 1 } },
    }))

    function NavigatorHarness() {
      const [selected, setSelected] = useState(questions[0])
      return <QuestionNavigator questions={questions} selectedId={selected.questionId} onSelect={setSelected} />
    }

    render(<NavigatorHarness />)
    expect(screen.getAllByRole('tab')).toHaveLength(23)
    expect(screen.getByText('Câu 1/23')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Câu 12, Tự luận, 1 điểm' }))
    expect(screen.getByText('Câu 12/23')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp theo' }))
    expect(screen.getByText('Câu 13/23')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: 'Câu 23, Tự luận, 1 điểm' }))
    expect(screen.getByText('Câu 23/23')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Câu tiếp theo' })).toBeDisabled()
  })

  it('opens the question grid inline and keeps it open after an accepted selection', () => {
    const questions: AssignmentQuestion[] = Array.from({ length: 23 }, (_, index) => ({
      questionId: `overlay-q-${index + 1}`,
      type: 'ESSAY',
      content: `Câu hỏi ${index + 1}`,
      score: 1,
      orderIndex: index + 1,
      options: [],
      source: { pageNumber: 1, bbox: { x: 0, y: 0, width: 1, height: 1 } },
    }))

    function NavigatorHarness() {
      const [selected, setSelected] = useState(questions[0])
      return <QuestionNavigator questions={questions} selectedId={selected.questionId} onSelect={setSelected} />
    }

    render(<NavigatorHarness />)
    const expandButton = screen.getByRole('button', { name: 'Mở lưới câu hỏi' })
    expect(expandButton).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(expandButton)

    const overlay = screen.getByRole('tablist', { name: 'Lưới câu hỏi' })
    expect(screen.getByRole('button', { name: 'Thu gọn danh sách câu hỏi' })).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(within(overlay).getByRole('tab', { name: 'Câu 12, Tự luận, 1 điểm' }))

    expect(screen.getByText('Câu 12/23')).toBeInTheDocument()
    expect(screen.getByRole('tablist', { name: 'Lưới câu hỏi' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Câu trước' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Câu tiếp theo' })).not.toBeInTheDocument()
  })

  it('keeps the overlay open when selection is rejected and supports Escape', () => {
    const questions = review.questions.concat({
      ...review.questions[0],
      questionId: 'q-2',
      orderIndex: 2,
    })
    const onSelect = vi.fn()
    render(<QuestionNavigator questions={questions} selectedId="q-1" onSelect={onSelect} />)

    fireEvent.click(screen.getByRole('button', { name: 'Mở lưới câu hỏi' }))
    const overlay = screen.getByRole('tablist', { name: 'Lưới câu hỏi' })
    fireEvent.click(within(overlay).getByRole('tab', { name: 'Câu 2, Trắc nghiệm, 2 điểm' }))
    expect(onSelect).toHaveBeenCalledWith(questions[1])
    expect(screen.getByRole('tablist', { name: 'Lưới câu hỏi' })).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('tablist', { name: 'Lưới câu hỏi' })).not.toBeInTheDocument()
  })

  it('edits a multiple-answer question with independent checkboxes', () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    const question: AssignmentQuestion = {
      ...review.questions[0],
      selectionMode: 'SINGLE',
      options: [
        { optionId: 'a', content: 'Một', isCorrect: true },
        { optionId: 'b', content: 'Hai', isCorrect: false },
        { optionId: 'c', content: 'Ba', isCorrect: false },
      ],
    }
    render(<QuestionEditor question={question} isSaving={false} errorMessage={null} onDirtyChange={vi.fn()} onSave={onSave} />)

    fireEvent.click(screen.getByText('Nhiều đáp án'))
    const checkboxes = screen.getAllByRole('checkbox')
    expect(checkboxes).toHaveLength(3)
    expect(checkboxes[0]).toBeChecked()
    fireEvent.click(checkboxes[1])
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/ }))

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      selectionMode: 'MULTIPLE',
      options: expect.arrayContaining([
        expect.objectContaining({ optionId: 'a', isCorrect: true }),
        expect.objectContaining({ optionId: 'b', isCorrect: true }),
      ]),
    }))
  })

  it('clears correct answers when switching from multiple to single mode', () => {
    const question: AssignmentQuestion = {
      ...review.questions[0],
      selectionMode: 'MULTIPLE',
      options: [
        { optionId: 'a', content: 'Một', isCorrect: true },
        { optionId: 'b', content: 'Hai', isCorrect: true },
        { optionId: 'c', content: 'Ba', isCorrect: false },
      ],
    }
    const { container } = render(<QuestionEditor question={question} isSaving={false} errorMessage={null} onDirtyChange={vi.fn()} onSave={vi.fn()} />)

    fireEvent.click(screen.getByText('Một đáp án'))
    const answerRadios = Array.from(container.querySelectorAll<HTMLInputElement>('.teacher-exam-import__option-row .ant-radio-input'))
    expect(answerRadios).toHaveLength(3)
    answerRadios.forEach((radio) => expect(radio).not.toBeChecked())
    expect(screen.getByText('Điền đủ nội dung và chọn đúng một đáp án.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Lưu thay đổi/ })).toBeDisabled()
  })

  it('keeps a long processing title available while CSS clamps its heading', () => {
    const examName = '15_05_2026___31c37359e170831609ac7870aed6cfaa'
    render(<AssignmentProcessingScreen job={{ jobId: 'job-long', status: 'PROCESSING', progress: 75, currentStage: 'AI_PROCESSING', examName, classId: 'class-1' }} onBack={vi.fn()} onContinue={vi.fn()} />)
    expect(screen.getByRole('heading', { name: examName })).toHaveAttribute('title', examName)
  })

  it('keeps the full assignment title available without requiring visible overflow', () => {
    const title = '15_05_2026___31c37359e170831609ac7870aed6cfaa'
    render(<AssignmentRow assignment={{ assignmentId: 'assignment-long', classId: 'class-1', lessonId: null, title, assignmentType: 'EXAM', isExam: true, deadline: null, durationMinutes: 45, status: 'PUBLISHED', submittedCount: 0, totalStudentCount: 20, needsGradingCount: 0, lesson: null }} />)
    expect(screen.getByText(title)).toHaveAttribute('title', title)
  })
})
