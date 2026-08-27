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
import { AttemptQuestionView } from '@/features/submissions/components/student/attempt/AttemptQuestionView'
import type { AssignmentQuestion } from '@/features/assignments/types/assignmentQuestion.types'
import type { AssignmentReview } from '@/features/assignments/types/assignmentReview.types'

const review: AssignmentReview = {
  job: { jobId: 'job-1', status: 'REVIEW_REQUIRED', progress: 100, currentStage: 'COMPLETED', examName: 'Đề Toán', classId: 'class-1' },
  className: '9A', subjectName: 'Toán', subjectId: 'subject-1', gradeLevel: '9', sessionId: 'session-1', originalFileName: 'de.pdf', previewPdfUrl: null, reviewIssues: [],
  questions: [{ questionId: 'q-1', type: 'MULTIPLE_CHOICE', content: 'Kết quả là?', score: 2, orderIndex: 1, explanation: null, reviewIssues: [], options: [{ optionId: 'a', content: 'Một', isCorrect: true, orderIndex: 1 }, { optionId: 'b', content: 'Hai', isCorrect: false, orderIndex: 2 }] }],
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

  it('uses the student attempt interaction locally without revealing the correct answer', () => {
    const singleQuestion: AssignmentQuestion = review.questions[0]
    const { container, rerender } = render(<StudentQuestionPreview question={singleQuestion} collapsed={false} onToggleCollapsed={vi.fn()} />)
    const secondAnswer = screen.getByRole('button', { name: /BHai/ })
    fireEvent.click(secondAnswer)
    expect(secondAnswer).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(secondAnswer)
    expect(secondAnswer).toHaveAttribute('aria-pressed', 'false')
    const flag = screen.getByRole('button', { name: /Đánh dấu/ })
    fireEvent.click(flag)
    expect(screen.getByRole('button', { name: /Đã đánh dấu/ })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('.is-correct')).not.toBeInTheDocument()
    expect(screen.queryByText(/Độ tin cậy/)).not.toBeInTheDocument()

    const essayQuestion: AssignmentQuestion = {
      ...singleQuestion,
      questionId: 'q-3',
      orderIndex: 3,
      type: 'ESSAY',
      options: [],
      explanation: 'Đáp án chỉ dành cho giáo viên',
      reviewIssues: [],
    }
    rerender(<StudentQuestionPreview question={essayQuestion} collapsed={false} onToggleCollapsed={vi.fn()} />)
    expect(screen.getByRole('note')).toHaveTextContent('Câu tự luận chưa được hỗ trợ trong giao diện làm bài hiện tại.')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByText('Đáp án chỉ dành cho giáo viên')).not.toBeInTheDocument()
  })

  it('keeps the same question player in Student Attempt and Teacher Preview', () => {
    const question: AssignmentQuestion = { ...review.questions[0], order: 1 }
    const { container, rerender } = render(
      <AttemptQuestionView
        question={question}
        selectedOptionId="a"
        flagged={false}
        isFirst
        isLast={false}
        onAnswer={vi.fn()}
        onFlag={vi.fn()}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
      />,
    )
    expect(container.querySelector('.assignment-question-player')).toBeInTheDocument()
    rerender(<StudentQuestionPreview question={question} collapsed={false} onToggleCollapsed={vi.fn()} />)
    expect(container.querySelector('.assignment-question-player')).toBeInTheDocument()
  })

  it('routes preview navigation through the supplied editor callbacks', () => {
    const onPrevious = vi.fn()
    const onNext = vi.fn()
    render(<StudentQuestionPreview
      question={review.questions[0]}
      collapsed={false}
      isFirst={false}
      isLast={false}
      onToggleCollapsed={vi.fn()}
      onPrevious={onPrevious}
      onNext={onNext}
    />)
    fireEvent.click(screen.getByRole('button', { name: /Câu trước/ }))
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp theo/ }))
    expect(onPrevious).toHaveBeenCalledOnce()
    expect(onNext).toHaveBeenCalledOnce()
  })

  it('shows Backend-controlled settings as a read-only summary', () => {
    render(<AssignmentSettingsScreen review={review} className="Lớp 9A" subjectName="Toán" session={null} sessionLoading={false} sessionError={null} blockingCount={0} />)
    expect(screen.getByText('Xác nhận thông tin bài kiểm tra')).toBeInTheDocument()
    expect(screen.getByText('Lớp 9A')).toBeInTheDocument()
    expect(screen.getByText('Toán')).toBeInTheDocument()
    expect(screen.getByText('de.pdf')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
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
      options: [], reviewIssues: [],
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
      options: [], reviewIssues: [],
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
      options: [], reviewIssues: [],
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

  it('edits an MCQ with exactly one correct answer', () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    const question: AssignmentQuestion = {
      ...review.questions[0],
      options: [
        { optionId: 'a', content: 'Một', isCorrect: true, orderIndex: 1 },
        { optionId: 'b', content: 'Hai', isCorrect: false, orderIndex: 2 },
        { optionId: 'c', content: 'Ba', isCorrect: false, orderIndex: 3 },
      ],
    }
    render(<QuestionEditor question={question} isSaving={false} errorMessage={null} onDirtyChange={vi.fn()} onSave={onSave} />)

    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(3)
    fireEvent.click(radios[1])
    fireEvent.click(screen.getByRole('button', { name: /Lưu thay đổi/ }))

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      options: expect.arrayContaining([
        expect.objectContaining({ optionId: 'a', isCorrect: false }),
        expect.objectContaining({ optionId: 'b', isCorrect: true }),
      ]),
    }))
  })

  it('shows ESSAY as read-only and prevents saving', () => {
    const question: AssignmentQuestion = {
      ...review.questions[0],
      type: 'ESSAY',
      options: [],
    }
    const { container } = render(<QuestionEditor question={question} isSaving={false} errorMessage={null} onDirtyChange={vi.fn()} onSave={vi.fn()} />)

    expect(container.querySelectorAll('.teacher-exam-import__option-row')).toHaveLength(0)
    expect(screen.getByText(/Backend hiện chưa hỗ trợ chỉnh sửa hoặc xuất bản câu tự luận/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Lưu thay đổi/ })).toBeDisabled()
  })

  it('keeps a long processing title available while CSS clamps its heading', () => {
    const examName = '15_05_2026___31c37359e170831609ac7870aed6cfaa'
    render(<AssignmentProcessingScreen job={{ jobId: 'job-long', status: 'PROCESSING', progress: 75, currentStage: 'AI_PROCESSING', examName, classId: 'class-1' }} onBack={vi.fn()} onContinue={vi.fn()} />)
    expect(screen.getByRole('heading', { name: examName })).toHaveAttribute('title', examName)
  })

  it('keeps the full assignment title available without requiring visible overflow', () => {
    const title = '15_05_2026___31c37359e170831609ac7870aed6cfaa'
    render(<AssignmentRow assignment={{ assignmentId: 'assignment-long', classId: 'class-1', sessionId: null, lessonId: null, title, assignmentType: 'Exam', isExam: true, deadline: null, durationMinutes: 45, status: 'PUBLISHED', submittedCount: 0, totalStudentCount: 20, needsGradingCount: 0, session: null, importJobId: null }} />)
    expect(screen.getByText(title)).toHaveAttribute('title', title)
  })
})
