import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { act, fireEvent, render as renderBase, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { resolveAssignmentWorkflowStep } from '@/features/assignments/components/teacher/AssignmentWorkflowContainer'
import { StudentQuestionPreview } from '@/features/assignments/components/teacher/editor/StudentQuestionPreview'
import { QuestionEditor } from '@/features/assignments/components/teacher/editor/QuestionEditor'
import { AssignmentEditorScreen, type SaveAllAssignmentDrafts } from '@/features/assignments/components/teacher/editor/AssignmentEditorScreen'
import { assignmentDraftToUpdateInput, assignmentQuestionToDraft } from '@/features/assignments/hooks/teacher/useAssignmentQuestionDrafts'
import { AssignmentSettingsBackAction, AssignmentSettingsPublishAction, AssignmentSettingsScreen } from '@/features/assignments/components/teacher/settings/AssignmentSettingsScreen'
import { AssignmentRow } from '@/features/assignments/components/teacher/list/TeacherAssignmentTable'
import { AttemptQuestionView } from '@/features/submissions/components/student/attempt/AttemptQuestionView'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '@/features/assignments/types/assignmentQuestion.types'
import type { AssignmentReview } from '@/features/assignments/types/assignmentReview.types'
import { AssignmentRichContent } from '@/features/assignments/components/common/AssignmentRichContent'


const review: AssignmentReview = {
  job: { jobId: 'job-1', status: 'REVIEW_REQUIRED', progress: 100, currentStage: 'COMPLETED', examName: 'Đề Toán', classId: 'class-1' },
  className: '9A', subjectName: 'Toán', subjectId: 'subject-1', gradeLevel: '9', sessionId: 'session-1', durationMinutes: 45, originalFileName: 'de.pdf', previewPdfUrl: null, reviewIssues: [], blocks: [],
  questions: [{ questionId: 'q-1', type: 'MULTIPLE_CHOICE', content: 'Kết quả là?', score: 2, orderIndex: 1, explanation: null, reviewIssues: [], options: [{ optionId: 'a', content: 'Một', isCorrect: true, orderIndex: 1 }, { optionId: 'b', content: 'Hai', isCorrect: false, orderIndex: 2 }] }],
}

function QuestionEditorHarness({ question, onSave }: { question: AssignmentQuestion; onSave: ReturnType<typeof vi.fn> }) {
  const [draft, setDraft] = useState(() => assignmentQuestionToDraft(question))
  return <QuestionEditor
    question={draft}
    dirty
    isSaving={false}
    errorMessage={null}
    onChange={setDraft}
    onSave={() => onSave(assignmentDraftToUpdateInput(draft))}
  />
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
    fireEvent.click(screen.getByRole('button', { name: 'Hiện vùng xem trước' }))
    expect(onToggleCollapsed).toHaveBeenCalledOnce()
  })

  it('moves the question score from the preview heading into the question card', () => {
    const { container } = render(<StudentQuestionPreview question={review.questions[0]} collapsed={false} onToggleCollapsed={vi.fn()} />)
    const meta = container.querySelector('.teacher-exam-import__preview-heading')
    expect(meta).toHaveTextContent('Góc nhìn học sinh')
    expect(meta).not.toHaveTextContent('Câu 1')
    expect(container.querySelector('.assignment-question-player__score')).toHaveTextContent('2 điểm')
  })

  it('renders the Teacher student preview as read-only without revealing review data', () => {
    const singleQuestion: AssignmentQuestion = review.questions[0]
    const { container, rerender } = render(<StudentQuestionPreview question={singleQuestion} collapsed={false} onToggleCollapsed={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /B\s*Hai/ })).not.toBeInTheDocument()
    expect(screen.getByText('Hai').closest('.assignment-question-player__answer')).toHaveClass('is-readonly')
    expect(screen.queryByRole('button', { name: /Đánh dấu/ })).not.toBeInTheDocument()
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
    expect(screen.getByRole('textbox', { name: 'Câu trả lời tự luận' })).toBeDisabled()
    expect(screen.queryByText('Đáp án chỉ dành cho giáo viên')).not.toBeInTheDocument()
  })

  it('does not render the retired source-document tab', () => {
    render(<StudentQuestionPreview question={review.questions[0]} collapsed={false} onToggleCollapsed={vi.fn()} />)
    expect(screen.getByText('Góc nhìn học sinh')).toBeInTheDocument()
    expect(screen.queryByText('Tài liệu gốc')).not.toBeInTheDocument()
  })

  it('renders Markdown, MathJax, explicit option labels and question images in preview', async () => {
    const mathQuestion: AssignmentQuestion = {
      ...review.questions[0],
      sequence: 8,
      label: 'Câu 8a',
      contentFormat: 'markdown',
      content: 'Cho $y = x^2$.\n\n![Đồ thị](fig_1.png)\n\n<script>alert(1)</script>',
      imageKey: 'fig_1.png',
      imageUrl: 'https://assets.example/fig_1.png',
      options: [
        { optionId: 'a', label: 'Đ', content: '$x = 1$', isCorrect: true, orderIndex: 1 },
        { optionId: 'b', label: 'S', content: '$x = 2$', isCorrect: false, orderIndex: 2 },
      ],
    }
    const { container } = render(<StudentQuestionPreview question={mathQuestion} collapsed={false} onToggleCollapsed={vi.fn()} />)

    expect(screen.getByText('Câu 8a')).toBeInTheDocument()
    expect(screen.getByText('Đ')).toBeInTheDocument()
    expect(screen.getByText('S')).toBeInTheDocument()
    await waitFor(() => {
      expect(
        container.querySelectorAll('mjx-container, .MathJax').length,
      ).toBeGreaterThan(0)
    })
    expect(screen.getByRole('img', { name: 'Đồ thị' })).toHaveAttribute('src', 'https://assets.example/fig_1.png')
    expect(container.querySelector('script')).not.toBeInTheDocument()
    expect(container.innerHTML).not.toContain('alert(1)')
  })

  it('renders GitHub-flavored markdown tables in preview', async () => {
    const tableQuestion: AssignmentQuestion = {
      ...review.questions[0],
      contentFormat: 'markdown',
      content: 'Mốt thuộc nhóm nào?\n\n| Thời gian | Số người |\n| --- | --- |\n| [0;15) | 8 |\n| [15;30) | 12 |',
      options: review.questions[0].options,
    }
    const { container } = render(<StudentQuestionPreview question={tableQuestion} collapsed={false} onToggleCollapsed={vi.fn()} />)
    await waitFor(() => {
      expect(container.querySelector('table')).not.toBeNull()
    })
    expect(screen.getByText('[15;30)')).toBeInTheDocument()
  })

  it('renders LaTeX tabular[t] as a Mathpix table', async () => {
    const { container } = render(
      <AssignmentRichContent content={String.raw`\begin{tabular}[t]{|c|c|} \hline a & b \\ \hline 1 & 2 \\ \hline \end{tabular}`} />,
    )
    await waitFor(() => {
      expect(container.querySelector('table.tabular, .tabular table, table')).not.toBeNull()
    })
    expect(container.querySelector('table.tabular, .table_tabular table, .tabular')).toBeTruthy()
  })

  it('keeps nested tabular and SMILES markup after sanitize', async () => {
    const nested = String.raw`\begin{tabular}{|c|}
\hline
\begin{tabular}{c}
<smiles>CCO</smiles>
\end{tabular}
\\ \hline
\end{tabular}`
    const { container } = render(<AssignmentRichContent content={nested} />)
    await waitFor(() => {
      expect(container.querySelector('table')).not.toBeNull()
    })
    expect(container.querySelector('script')).not.toBeInTheDocument()
    expect(
      container.querySelector('svg, smiles, .smiles, .smiles-inline, table.tabular, .tabular'),
    ).toBeTruthy()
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
        onAnswerTextChange={vi.fn()}
        onFlag={vi.fn()}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
      />,
    )
    expect(container.querySelector('.assignment-question-player')).toBeInTheDocument()
    expect(container.querySelector('.assignment-question-player__score')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /B\s*Hai/ })).toBeInTheDocument()
    rerender(<StudentQuestionPreview question={question} collapsed={false} onToggleCollapsed={vi.fn()} />)
    expect(container.querySelector('.assignment-question-player')).toBeInTheDocument()
    expect(container.querySelector('.assignment-question-player__score')).toHaveTextContent('2 điểm')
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

  it('shows editable publication settings and keeps assignment metadata read-only', () => {
    const reviewWithIssue = { ...review, reviewIssues: [{ issueId: 'issue-1', questionId: null, message: 'Chi tiết lỗi không được hiển thị', severity: 'WARNING' as const, pageNumber: null, blockId: null, bbox: null, status: null }] }
    render(<AssignmentSettingsScreen
      status="REVIEW_REQUIRED"
      review={reviewWithIssue}
      className="Lớp 9A"
      subjectName="Toán"
      sessions={[{ sessionId: 'session-1', classId: 'class-1', className: 'Lớp 9A', subjectName: 'Toán', startDateTime: '2099-08-31T08:00:00Z', endDateTime: '2099-08-31T09:30:00Z', isOnline: false, status: 'Scheduled' }]}
      draft={{ sessionId: 'session-1', deadline: '2099-08-31T09:30:00Z', durationMinutes: null }}
      errors={{}}
      sessionLoading={false}
      sessionError={null}
      issueCount={2}
      submitError={false}
      dialogOpen={false}
      isSubmitting={false}
      onSessionChange={vi.fn()}
      onDeadlineChange={vi.fn()}
      onDurationChange={vi.fn()}
      onCancelDialog={vi.fn()}
      onConfirm={vi.fn()}
    />)
    expect(screen.getByText('Xác nhận thông tin bài kiểm tra')).toBeInTheDocument()
    expect(screen.getByText('Lớp 9A')).toBeInTheDocument()
    expect(screen.getByText('Toán')).toBeInTheDocument()
    expect(screen.queryByText('Tệp đề gốc')).not.toBeInTheDocument()
    expect(screen.queryByText('de.pdf')).not.toBeInTheDocument()
    expect(screen.queryByText('Nộp muộn')).not.toBeInTheDocument()
    expect(screen.queryByText('Chi tiết lỗi không được hiển thị')).not.toBeInTheDocument()
    expect(screen.queryByText('2 lỗi đang khóa xuất bản')).not.toBeInTheDocument()
    expect(screen.getByText('Tổng điểm chưa đạt 10')).toBeInTheDocument()
    expect(screen.queryByText('Đề hợp lệ')).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Buổi học' })).toBeInTheDocument()
    expect(screen.getByLabelText('Hạn làm bài')).toBeInTheDocument()
    expect(screen.getByLabelText('Thời lượng làm bài')).toHaveValue('')
  })

  it('provides settings actions for the workflow header', () => {
    const onBackToEditor = vi.fn()
    const onPublishRequest = vi.fn()
    const { rerender } = render(<>
      <AssignmentSettingsBackAction status="REVIEW_REQUIRED" onBackToEditor={onBackToEditor} />
      <AssignmentSettingsPublishAction status="REVIEW_REQUIRED" settingsValid isSubmitting={false} onPublishRequest={onPublishRequest} />
    </>)
    fireEvent.click(screen.getByRole('button', { name: /Quay lại chỉnh sửa/ }))
    fireEvent.click(screen.getByRole('button', { name: /Xác nhận và xuất bản/ }))
    expect(onBackToEditor).toHaveBeenCalledOnce()
    expect(onPublishRequest).toHaveBeenCalledOnce()
    rerender(<>
      <AssignmentSettingsBackAction status="VERIFIED" onBackToEditor={onBackToEditor} />
      <AssignmentSettingsPublishAction status="VERIFIED" settingsValid isSubmitting={false} onPublishRequest={onPublishRequest} />
    </>)
    expect(screen.queryByRole('button', { name: /Quay lại chỉnh sửa/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Mở lại để chỉnh sửa/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Thử xuất bản lại/ })).toBeInTheDocument()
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
    const { container } = render(<QuestionEditorHarness question={question} onSave={onSave} />)

    const answerRadios = container.querySelectorAll('.teacher-exam-import__option-row input[type="radio"]')
    expect(answerRadios).toHaveLength(3)
    fireEvent.click(answerRadios[1])
    fireEvent.click(screen.getByRole('button', { name: /Lưu câu 1/ }))

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      options: expect.arrayContaining([
        expect.objectContaining({ optionId: 'a', isCorrect: false }),
        expect.objectContaining({ optionId: 'b', isCorrect: true }),
      ]),
    }))
    expect(screen.getAllByDisplayValue('Một')).toHaveLength(1)
  })

  it('switches an MCQ to multiple answers and keeps every selected choice in the save payload', () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    const question: AssignmentQuestion = {
      ...review.questions[0],
      selectionMode: 'SINGLE',
      options: [
        { optionId: 'a', content: 'Một', isCorrect: true, orderIndex: 1 },
        { optionId: 'b', content: 'Hai', isCorrect: false, orderIndex: 2 },
        { optionId: 'c', content: 'Ba', isCorrect: false, orderIndex: 3 },
      ],
    }
    const { container } = render(<QuestionEditorHarness question={question} onSave={onSave} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Nhiều đáp án' }))
    const checkboxes = container.querySelectorAll('.teacher-exam-import__option-row input[type="checkbox"]')
    expect(checkboxes).toHaveLength(3)
    expect(checkboxes[0]).toBeChecked()
    fireEvent.click(checkboxes[1])
    fireEvent.click(screen.getByRole('button', { name: /Lưu câu 1/ }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      questionType: 'MCQ', selectionMode: 'MULTIPLE',
      options: expect.arrayContaining([
        expect.objectContaining({ optionId: 'a', isCorrect: true }),
        expect.objectContaining({ optionId: 'b', isCorrect: true }),
      ]),
    }))
  }, 15_000)

  it('edits and saves an ESSAY without choices', () => {
    const question: AssignmentQuestion = {
      ...review.questions[0],
      type: 'ESSAY',
      options: [],
    }
    const onSave = vi.fn().mockResolvedValue(undefined)
    const { container } = render(<QuestionEditorHarness question={question} onSave={onSave} />)

    expect(container.querySelectorAll('.teacher-exam-import__option-row')).toHaveLength(0)
    expect(screen.queryByLabelText('Đáp án mẫu / gợi ý chấm')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Lưu câu 1/ }))
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ questionType: 'ESSAY', options: [], explanation: null }))
  })

  it('clears MCQ-only explanation when switching to ESSAY', () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<QuestionEditorHarness
      question={{ ...review.questions[0], explanation: 'Lời giải trắc nghiệm' }}
      onSave={onSave}
    />)

    fireEvent.click(screen.getByRole('button', { name: 'Tự luận' }))
    fireEvent.click(screen.getByRole('button', { name: /Lưu câu 1/ }))

    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      questionType: 'ESSAY',
      options: [],
      explanation: null,
    }))
  })

  it('keeps MCQ choices while switching question type and limits choices from two to eight', () => {
    const question: AssignmentQuestion = {
      ...review.questions[0],
      options: [
        { optionId: 'a', content: 'Một', isCorrect: true, orderIndex: 1 },
        { optionId: 'b', content: 'Hai', isCorrect: false, orderIndex: 2 },
      ],
    }
    const { container } = render(<QuestionEditorHarness question={question} onSave={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Xóa phương án A' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Tự luận' }))
    expect(container.querySelectorAll('.teacher-exam-import__option-row')).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Trắc nghiệm' }))
    expect(screen.getByDisplayValue('Một')).toBeInTheDocument()

    const add = screen.getByRole('button', { name: /Thêm phương án/ })
    for (let index = 0; index < 6; index += 1) fireEvent.click(add)
    expect(container.querySelectorAll('.teacher-exam-import__option-row')).toHaveLength(8)
    expect(add).toBeDisabled()
  }, 15_000)

  it('renders every question as an editor card and updates the student preview from the active draft', () => {
    const second = { ...review.questions[0], questionId: 'q-2', orderIndex: 2, content: 'Câu hỏi thứ hai' }
    const multiReview = { ...review, questions: [review.questions[0], second] }
    const { container } = render(<AssignmentEditorScreen
      review={multiReview}
      onDirtyChange={vi.fn()}
      onSave={vi.fn()}
      onRegisterSaveAll={vi.fn()}
    />)

    expect(document.querySelectorAll('.teacher-exam-import__question-card')).toHaveLength(2)
    const editors = screen.getAllByLabelText('Nội dung câu hỏi')
    expect(editors[0]).toHaveAttribute('rows', '2')
    fireEvent.focus(editors[1])
    fireEvent.change(editors[1], { target: { value: 'Nội dung xem trước trực tiếp' } })

    expect(container.querySelector('.assignment-question-player__content')).toHaveTextContent('Nội dung xem trước trực tiếp')
    expect(container.querySelector('.assignment-question-player__meta strong')).toHaveTextContent('Câu 2')
    expect(container.querySelector('.assignment-question-player__score')).toHaveTextContent('5 điểm')
  })

  it('normalizes legacy scores locally and persists one score batch before transition', async () => {
    const second = { ...review.questions[0], questionId: 'q-2', orderIndex: 2, content: 'Câu hỏi thứ hai' }
    const onSaveScores = vi.fn().mockResolvedValue(undefined)
    const onDirtyChange = vi.fn()
    let saveAll: SaveAllAssignmentDrafts | null = null
    render(<AssignmentEditorScreen
      review={{ ...review, questions: [review.questions[0], second] }}
      onDirtyChange={onDirtyChange}
      onSave={vi.fn()}
      onSaveScores={onSaveScores}
      onRegisterSaveAll={(handler) => { saveAll = handler }}
    />)

    expect(screen.getAllByRole('spinbutton', { name: /Điểm câu/ }).map((input) => input.getAttribute('value'))).toEqual(['5.0', '5.0'])
    await waitFor(() => expect(onDirtyChange).toHaveBeenCalledWith(true))
    await waitFor(() => expect(saveAll).not.toBeNull())
    await act(async () => { expect(await saveAll!()).toBe(true) })

    expect(onSaveScores).toHaveBeenCalledOnce()
    expect(onSaveScores).toHaveBeenCalledWith([
      { questionId: 'q-1', score: 5 },
      { questionId: 'q-2', score: 5 },
    ])
  })

  it('updates the preview after the active card fully leaves the editor scroll area', async () => {
    const second = { ...review.questions[0], questionId: 'q-2', orderIndex: 2, content: 'Câu hỏi thứ hai' }
    const { container } = render(<AssignmentEditorScreen
      review={{ ...review, questions: [review.questions[0], second] }}
      onDirtyChange={vi.fn()}
      onSave={vi.fn()}
      onRegisterSaveAll={vi.fn()}
    />)
    const list = container.querySelector('.teacher-exam-import__question-editor-list') as HTMLDivElement
    const cards = Array.from(container.querySelectorAll('.teacher-exam-import__question-card')) as HTMLElement[]
    Object.defineProperties(list, {
      clientHeight: { configurable: true, value: 300 },
      scrollHeight: { configurable: true, value: 900 },
      scrollTop: { configurable: true, writable: true, value: 100 },
    })
    vi.spyOn(list, 'getBoundingClientRect').mockReturnValue({ top: 0, bottom: 300 } as DOMRect)
    const firstRect = vi.spyOn(cards[0], 'getBoundingClientRect')
    firstRect.mockReturnValue({ top: -200, bottom: 10 } as DOMRect)
    vi.spyOn(cards[1], 'getBoundingClientRect').mockReturnValue({ top: 10, bottom: 500 } as DOMRect)

    fireEvent.scroll(list)
    await new Promise((resolve) => requestAnimationFrame(resolve))
    expect(container.querySelector('.assignment-question-player__meta strong')).toHaveTextContent('Câu 1')

    firstRect.mockReturnValue({ top: -300, bottom: -1 } as DOMRect)
    fireEvent.scroll(list)
    await waitFor(() => expect(container.querySelector('.assignment-question-player__meta strong')).toHaveTextContent('Câu 2'))
  })

  it('scrolls explicit question navigation to the start of the target card', () => {
    const second = { ...review.questions[0], questionId: 'q-2', orderIndex: 2, content: 'Second question' }
    const scrollIntoView = vi.fn()
    const originalScrollIntoView = HTMLElement.prototype.scrollIntoView
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scrollIntoView })

    try {
      render(<AssignmentEditorScreen
        review={{ ...review, questions: [review.questions[0], second] }}
        onDirtyChange={vi.fn()}
        onSave={vi.fn()}
        onRegisterSaveAll={vi.fn()}
      />)

      fireEvent.click(screen.getByRole('button', { name: /Câu tiếp theo/i }))
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' })
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: originalScrollIntoView })
    }
  }, 15_000)

  it('saves all dirty question drafts before allowing the workflow to continue', async () => {
    const second = { ...review.questions[0], questionId: 'q-2', orderIndex: 2, content: 'Câu hỏi thứ hai' }
    const multiReview = { ...review, questions: [review.questions[0], second] }
    const onSave = vi.fn(async (questionId: string, input: UpdateAssignmentQuestionInput) => ({
      ...(questionId === 'q-1' ? review.questions[0] : second),
      type: input.questionType === 'ESSAY' ? 'ESSAY' as const : 'MULTIPLE_CHOICE' as const,
      content: input.content,
      score: input.score,
      options: input.options.map((option, index) => ({ ...option, optionId: option.optionId ?? `saved-${questionId}-${index}` })),
      explanation: input.explanation,
    }))
    let saveAll: SaveAllAssignmentDrafts | null = null
    render(<AssignmentEditorScreen
      review={multiReview}
      onDirtyChange={vi.fn()}
      onSave={onSave}
      onRegisterSaveAll={(handler) => { saveAll = handler }}
    />)

    const editors = screen.getAllByLabelText('Nội dung câu hỏi')
    fireEvent.change(editors[0], { target: { value: 'Câu một đã sửa' } })
    fireEvent.change(editors[1], { target: { value: 'Câu hai đã sửa' } })
    await waitFor(() => expect(saveAll).not.toBeNull())
    let success = false
    await act(async () => { success = await saveAll!() })

    expect(success).toBe(true)
    expect(onSave).toHaveBeenCalledTimes(2)
  })

  it('keeps the full assignment title available without requiring visible overflow', () => {
    const title = '15_05_2026___31c37359e170831609ac7870aed6cfaa'
    render(<MemoryRouter><AssignmentRow assignment={{ assignmentId: 'assignment-long', classId: 'class-1', sessionId: null, lessonId: null, title, assignmentType: 'Exam', isExam: true, deadline: null, durationMinutes: 45, status: 'PUBLISHED', submittedCount: 0, totalStudentCount: 20, needsGradingCount: 0, session: null, importJobId: null }} /></MemoryRouter>)
    expect(screen.getByText(title)).toHaveAttribute('title', title)
  })
})

function render(ui: ReactElement) {
  const content = ui.type === MemoryRouter ? ui : <MemoryRouter>{ui}</MemoryRouter>
  return renderBase(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{content}</QueryClientProvider>)
}
