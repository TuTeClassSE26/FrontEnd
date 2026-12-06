import '../../support/mathpix'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { act, fireEvent, render as renderBase, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { resolveAssignmentWorkflowStep } from '@/features/assignments/components/teacher/AssignmentWorkflowContainer'
import { OriginalExamPreview } from '@/features/assignments/components/teacher/editor/OriginalExamPreview'
import { StudentQuestionPreview } from '@/features/assignments/components/teacher/editor/StudentQuestionPreview'
import { QuestionEditor } from '@/features/assignments/components/teacher/editor/QuestionEditor'
import { AssignmentEditorScreen, type SaveAllAssignmentDrafts } from '@/features/assignments/components/teacher/editor/AssignmentEditorScreen'
import { AssignmentEditorMediaProvider } from '@/features/assignments/components/teacher/editor/assignmentEditorMedia'
import { assignmentDraftToUpdateInput, assignmentQuestionToDraft } from '@/features/assignments/hooks/teacher/useAssignmentQuestionDrafts'
import { AssignmentSettingsBackAction, AssignmentSettingsPublishAction, AssignmentSettingsScreen } from '@/features/assignments/components/teacher/settings/AssignmentSettingsScreen'
import { AssignmentRow } from '@/features/assignments/components/teacher/list/TeacherAssignmentTable'
import { AttemptQuestionView } from '@/features/submissions/components/student/attempt/AttemptQuestionView'
import type { AssignmentQuestion, UpdateAssignmentQuestionInput } from '@/features/assignments/types/assignmentQuestion.types'
import type { AssignmentReview } from '@/features/assignments/types/assignmentReview.types'
import { AssignmentRichContent } from '@/shared/components/question-content/AssignmentRichContent'

const wizardAiEdit = {
  request: vi.fn(),
  reset: vi.fn(),
  pending: false,
  status: undefined as string | undefined,
  warning: null as string | null,
  errorMessage: null as string | null,
  proposedQuestion: null,
}

vi.mock('@/features/assignments/hooks/teacher/useQuestionAiEdit', () => ({
  useQuestionAiEdit: () => wizardAiEdit,
}))

vi.mock('@/features/assignments/components/teacher/editor/AssignmentRichTextEditor', () => ({
  AssignmentRichTextEditor: ({
    value,
    onChange,
    label,
    readOnly,
    onRequestEdit,
  }: {
    value: string
    onChange: (value: string) => void
    label: string
    readOnly?: boolean
    onRequestEdit?: () => void
  }) => (
    <textarea aria-label={label} value={value} readOnly={readOnly} onClick={readOnly ? onRequestEdit : undefined} onChange={(event) => onChange(event.target.value)} />
  ),
}))

const review: AssignmentReview = {
  job: { jobId: 'job-1', status: 'REVIEW_REQUIRED', progress: 100, currentStage: 'COMPLETED', examName: 'Đề Toán', classId: 'class-1' },
  className: '9A', subjectName: 'Toán', subjectId: 'subject-1', gradeLevel: '9', sessionId: 'session-1', durationMinutes: 45, originalFileName: 'de.pdf', previewPdfUrl: null, reviewIssues: [], blocks: [],
  questions: [{ questionId: 'q-1', type: 'MULTIPLE_CHOICE', content: 'Kết quả là?', score: 2, orderIndex: 1, explanation: null, reviewIssues: [], options: [{ optionId: 'a', content: 'Một', isCorrect: true, orderIndex: 1 }, { optionId: 'b', content: 'Hai', isCorrect: false, orderIndex: 2 }] }],
}

function QuestionEditorHarness({ question, onSave }: { question: AssignmentQuestion; onSave?: ReturnType<typeof vi.fn> }) {
  const [draft, setDraft] = useState(() => assignmentQuestionToDraft(question))
  return <QuestionEditor
    question={draft}
    errorMessage={null}
    onChange={(next) => {
      setDraft(next)
      onSave?.(assignmentDraftToUpdateInput(next))
    }}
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

  it('collapses the original exam pane and keeps a clear restore action', () => {
    const onToggleCollapsed = vi.fn()
    render(<OriginalExamPreview fileName="de.pdf" previewUrl="https://cdn.example/preview.pdf" collapsed onToggleCollapsed={onToggleCollapsed} />)
    expect(screen.queryByText('Đề gốc')).not.toBeInTheDocument()
    expect(screen.queryByTitle('Đề gốc')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Hiện đề gốc' }))
    expect(onToggleCollapsed).toHaveBeenCalledOnce()
  })

  it('keeps the question score on the question card', () => {
    const { container } = render(<StudentQuestionPreview question={review.questions[0]} />)
    expect(screen.queryByText('Góc nhìn học sinh')).not.toBeInTheDocument()
    expect(container.querySelector('.assignment-question-player__score')).toHaveTextContent('2 điểm')
  })

  it('highlights the marked-correct MCQ option and shows a teacher-only essay sample answer', () => {
    const singleQuestion: AssignmentQuestion = review.questions[0]
    const { rerender } = render(<StudentQuestionPreview question={singleQuestion} />)
    expect(screen.queryByRole('button', { name: /B\s*Hai/ })).not.toBeInTheDocument()
    expect(screen.getByText('Hai').closest('.assignment-question-player__answer')).not.toHaveClass('is-readonly')
    expect(screen.queryByRole('button', { name: /Đánh dấu/ })).not.toBeInTheDocument()
    expect(screen.getByText('Một').closest('.assignment-question-player__answer')).toHaveClass('is-correct')
    expect(screen.getByText('Hai').closest('.assignment-question-player__answer')).not.toHaveClass('is-correct')
    expect(screen.queryByText(/Độ tin cậy/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Đáp án mẫu')).not.toBeInTheDocument()

    const essayQuestion: AssignmentQuestion = {
      ...singleQuestion,
      questionId: 'q-3',
      orderIndex: 3,
      type: 'ESSAY',
      options: [],
      explanation: 'Đáp án chỉ dành cho giáo viên',
      reviewIssues: [],
    }
    rerender(<StudentQuestionPreview question={essayQuestion} />)
    expect(screen.queryByRole('textbox', { name: 'Câu trả lời tự luận' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Đáp án mẫu')).toHaveTextContent('Đáp án chỉ dành cho giáo viên')
    expect(screen.queryByText('Nhập đáp án tại đây')).not.toBeInTheDocument()

    rerender(<StudentQuestionPreview question={{ ...essayQuestion, explanation: null }} />)
    expect(screen.queryByRole('textbox', { name: 'Câu trả lời tự luận' })).not.toBeInTheDocument()
    expect(screen.getByText('Nhập đáp án tại đây')).toBeInTheDocument()
  })

  it('marks the correct MCQ options on the preview card without opening the editor', () => {
    const onChange = vi.fn()
    const { container } = render(<StudentQuestionPreview question={review.questions[0]} onChange={onChange} />)
    expect(screen.queryByText('Kiểu đáp án')).not.toBeInTheDocument()
    expect(container.querySelector('.assignment-question-player__meta-end')).toHaveTextContent('Một đáp án')
    expect(container.querySelector('.assignment-question-player__score')).toHaveTextContent('2 điểm')
    fireEvent.click(screen.getByRole('button', { name: 'Đáp án đúng B' }))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
      selectionMode: 'SINGLE',
      options: expect.arrayContaining([
        expect.objectContaining({ optionId: 'a', isCorrect: false }),
        expect.objectContaining({ optionId: 'b', isCorrect: true }),
      ]),
    }))
  })

  it('autosaves preview answer-key changes after a short debounce', async () => {
    const onSave = vi.fn(async (_questionId: string, input: UpdateAssignmentQuestionInput) => ({
      ...review.questions[0],
      selectionMode: input.selectionMode,
      options: input.options.map((option, index) => ({
        optionId: option.optionId ?? `opt-${index}`,
        content: option.content,
        isCorrect: option.isCorrect,
        orderIndex: option.orderIndex,
      })),
      explanation: input.explanation,
    }))
    render(<AssignmentEditorScreen
      review={review}
      onDirtyChange={vi.fn()}
      onSave={onSave}
      onRegisterSaveAll={vi.fn()}
    />)
    fireEvent.click(screen.getByRole('button', { name: 'Đáp án đúng B' }))
    expect(onSave).not.toHaveBeenCalled()
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1), { timeout: 2000 })
    expect(onSave).toHaveBeenCalledWith('q-1', expect.objectContaining({
      selectionMode: 'SINGLE',
      options: expect.arrayContaining([
        expect.objectContaining({ optionId: 'a', isCorrect: false }),
        expect.objectContaining({ optionId: 'b', isCorrect: true }),
      ]),
    }))
  })

  it('does not render the retired source-document tab', () => {
    render(<StudentQuestionPreview question={review.questions[0]} />)
    expect(screen.queryByText('Góc nhìn học sinh')).not.toBeInTheDocument()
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
    const { container } = render(<StudentQuestionPreview question={mathQuestion} />)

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

  it('shows pdf attachments as file chips in student preview', async () => {
    const { container } = render(
      <AssignmentRichContent
        content={'Xem [bang.pdf](guid.pdf)'}
        figureUrls={{ 'guid.pdf': 'https://cdn.example/guid.pdf' }}
      />,
    )
    await waitFor(() => {
      const link = container.querySelector('a.assignment-file-chip[href="https://cdn.example/guid.pdf"]')
      expect(link).not.toBeNull()
      expect(link?.textContent).toContain('bang.pdf')
    })
  })

  it('resolves relative exam figures in student preview', async () => {
    const { container } = render(
      <AssignmentRichContent
        content={'Cho hình vẽ.\n\n![](fig_1.png)'}
        figureUrls={{ 'fig_1.png': 'https://cdn.example/fig_1.png' }}
      />,
    )
    await waitFor(() => {
      expect(container.querySelector('img[src="https://cdn.example/fig_1.png"]')).not.toBeNull()
    })
  })

  it('resolves option figures in the answer-key preview', async () => {
    const question: AssignmentQuestion = {
      ...review.questions[0],
      content: 'Chọn đáp án đúng.',
      options: [
        { optionId: 'a', content: '![](opt_a.png)', isCorrect: true, orderIndex: 1 },
        { optionId: 'b', content: 'Hai', isCorrect: false, orderIndex: 2 },
      ],
    }
    const { container } = render(
      <AssignmentEditorMediaProvider figureUrls={{ 'opt_a.png': 'https://cdn.example/opt_a.png' }}>
        <StudentQuestionPreview question={question} />
      </AssignmentEditorMediaProvider>,
    )
    await waitFor(() => {
      expect(container.querySelector('img[src="https://cdn.example/opt_a.png"]')).not.toBeNull()
    })
  })

  it('renders GitHub-flavored markdown tables in preview', async () => {
    const tableQuestion: AssignmentQuestion = {
      ...review.questions[0],
      contentFormat: 'markdown',
      content: 'Mốt thuộc nhóm nào?\n\n| Thời gian | Số người |\n| --- | --- |\n| [0;15) | 8 |\n| [15;30) | 12 |',
      options: review.questions[0].options,
    }
    const { container } = render(<StudentQuestionPreview question={tableQuestion} />)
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

  it('typesets spaced dollar math inside a variation table', async () => {
    const content = String.raw`Cho hàm số $ y=f(x) $ có bảng biến thiên sau.
\begin{tabular}[t]{|c|c|} \hline $ x $ & $ y $ \\ \hline 1 & 2 \\ \hline \end{tabular}`
    const { container } = render(<AssignmentRichContent content={content} />)
    await waitFor(() => {
      expect(container.querySelector('table')).not.toBeNull()
    })
    expect(container.innerHTML).not.toMatch(/\$\s*x\s*\$/)
    expect(container.querySelector('mjx-container, .math-inline')).toBeTruthy()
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
    expect(container.querySelector('.is-correct')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /B\s*Hai/ })).toBeInTheDocument()
    rerender(<StudentQuestionPreview question={question} />)
    expect(container.querySelector('.assignment-question-player')).toBeInTheDocument()
    expect(container.querySelector('.assignment-question-player__score')).toHaveTextContent('2 điểm')
  })

  it('routes preview navigation through the editor header', () => {
    const second = { ...review.questions[0], questionId: 'q-2', orderIndex: 2, sequence: 2, content: 'Second question' }
    const { container } = render(<AssignmentEditorScreen
      review={{ ...review, questions: [review.questions[0], second] }}
      onDirtyChange={vi.fn()}
      onSave={vi.fn()}
      onRegisterSaveAll={vi.fn()}
    />)
    expect(container.querySelector('.assignment-question-player__meta strong')).toHaveTextContent('Câu 1')
    expect(container.querySelector('.assignment-question-player__navigation')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp theo/ }))
    expect(container.querySelector('.assignment-question-player__meta strong')).toHaveTextContent('Câu 2')
    fireEvent.click(screen.getByRole('button', { name: /Câu trước/ }))
    expect(container.querySelector('.assignment-question-player__meta strong')).toHaveTextContent('Câu 1')
  })

  it('shows editable publication settings and keeps assignment metadata read-only', () => {
    const reviewWithIssue = { ...review, reviewIssues: [{ issueId: 'issue-1', questionId: null, code: null, message: 'Chi tiết lỗi không được hiển thị', severity: 'WARNING' as const, pageNumber: null, blockId: null, bbox: null, status: null }] }
    render(<AssignmentSettingsScreen
      status="REVIEW_REQUIRED"
      review={reviewWithIssue}
      className="Lớp 9A"
      subjectName="Toán"
      sessions={[{ sessionId: 'session-1', classId: 'class-1', className: 'Lớp 9A', subjectName: 'Toán', startDateTime: '2099-08-31T08:00:00Z', endDateTime: '2099-08-31T09:30:00Z', isOnline: false, status: 'Scheduled' }]}
      draft={{ sessionId: 'session-1', deadline: '2099-08-31T09:30:00Z', durationMinutes: null, examName: 'Đề Toán' }}
      examName="Đề Toán"
      errors={{}}
      sessionLoading={false}
      sessionError={null}
      issueCount={2}
      unconfirmedQuestionNumbers={[]}
      submitError={false}
      dialogOpen={false}
      isSubmitting={false}
      onExamNameChange={vi.fn()}
      onSessionChange={vi.fn()}
      onDeadlineChange={vi.fn()}
      onDurationChange={vi.fn()}
      onCancelDialog={vi.fn()}
      onConfirm={vi.fn()}
    />)
    expect(screen.getByText('Xác nhận thông tin bài kiểm tra')).toBeInTheDocument()
    expect(screen.getByText('Lớp 9A')).toBeInTheDocument()
    expect(screen.getByText('Toán')).toBeInTheDocument()
    expect(screen.queryByText('Loại bài')).not.toBeInTheDocument()
    expect(screen.queryByText('Chi tiết cảnh báo AI')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Tiêu đề')).toHaveValue('Đề Toán')
    expect(screen.getByText('Số câu hỏi').closest('div')?.querySelector('dd')).toHaveTextContent('1')
    expect(screen.queryByText('Tệp đề gốc')).not.toBeInTheDocument()
    expect(screen.queryByText('de.pdf')).not.toBeInTheDocument()
    expect(screen.queryByText('Nộp muộn')).not.toBeInTheDocument()
    expect(screen.queryByText('Chi tiết lỗi không được hiển thị')).not.toBeInTheDocument()
    expect(screen.queryByText('2 lỗi đang khóa xuất bản')).not.toBeInTheDocument()
    expect(screen.getByText('1 lỗi cần sửa')).toBeInTheDocument()
    expect(screen.getByText('Xem chi tiết')).toBeInTheDocument()
    expect(screen.queryByText('Đề đã sẵn sàng xuất bản')).not.toBeInTheDocument()
    expect(screen.queryByText('Chi tiết lưu ý')).not.toBeInTheDocument()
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
    expect(container.querySelectorAll('.teacher-exam-import__option-letter')).toHaveLength(3)
    expect(container.querySelector('.teacher-exam-import__option-row .anticon-check')).toBeNull()
    fireEvent.click(answerRadios[1])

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
    expect(screen.getByLabelText('Đáp án mẫu / gợi ý chấm')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Lưu câu/ })).not.toBeInTheDocument()
  })

  it('saves an optional essay sample answer', () => {
    const question: AssignmentQuestion = {
      ...review.questions[0],
      type: 'ESSAY',
      options: [],
    }
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<QuestionEditorHarness question={question} onSave={onSave} />)

    fireEvent.change(screen.getByLabelText('Đáp án mẫu / gợi ý chấm'), { target: { value: 'Cách giải mẫu $x=1$' } })
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({
      questionType: 'ESSAY',
      options: [],
      explanation: 'Cách giải mẫu $x=1$',
    }))
  })

  it('clears MCQ-only explanation when switching to ESSAY', () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<QuestionEditorHarness
      question={{ ...review.questions[0], explanation: 'Lời giải trắc nghiệm' }}
      onSave={onSave}
    />)

    fireEvent.click(screen.getByRole('button', { name: 'Tự luận' }))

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

  it('shows the original exam iframe and keeps the student preview until edit', () => {
    const { container } = render(<AssignmentEditorScreen
      review={{
        ...review,
        previewPdfUrl: 'https://cdn.example/preview.pdf?sig=1',
        questions: [{ ...review.questions[0], pageNumber: 4 }],
      }}
      onDirtyChange={vi.fn()}
      onSave={vi.fn()}
      onRegisterSaveAll={vi.fn()}
    />)

    expect(screen.getByTitle('Đề gốc')).toHaveAttribute('src', 'https://cdn.example/preview.pdf?sig=1#page=4')
    expect(container.querySelector('.ant-splitter')).toBeInTheDocument()
    expect(container.querySelector('.teacher-exam-import__question-select')).toBeInTheDocument()
    expect(screen.queryByText('Góc nhìn học sinh')).not.toBeInTheDocument()
    expect(container.querySelector('.teacher-assignment-workflow__save-indicator')).toBeInTheDocument()
    expect(screen.getByText('Đã có đáp án')).toBeInTheDocument()
    expect(screen.queryByText('Điền đủ nội dung và chọn đúng một đáp án.')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Nội dung câu hỏi')).not.toBeInTheDocument()
    expect(container.querySelectorAll('.teacher-exam-import__question-card')).toHaveLength(0)
  })

  it('opens one question editor from the student preview and live-updates after save view', async () => {
    const second = { ...review.questions[0], questionId: 'q-2', orderIndex: 2, sequence: 2, content: 'Câu hỏi thứ hai' }
    const multiReview = { ...review, questions: [review.questions[0], second], previewPdfUrl: 'https://cdn.example/preview.pdf' }
    const onSave = vi.fn(async (_questionId: string, input: UpdateAssignmentQuestionInput) => ({ ...review.questions[0], content: input.content }))
    const { container } = render(<AssignmentEditorScreen
      review={multiReview}
      onDirtyChange={vi.fn()}
      onSave={onSave}
      onRegisterSaveAll={vi.fn()}
    />)

    fireEvent.click(screen.getByRole('button', { name: 'Sửa' }))
    expect(document.querySelectorAll('.teacher-exam-import__question-card')).toHaveLength(1)
    expect(screen.getByLabelText('Prompt sửa câu hỏi')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Gửi cho AI' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Rút gọn đề' }))
    expect(screen.getByRole('button', { name: 'Gửi cho AI' })).toBeEnabled()
    const editor = screen.getByLabelText('Nội dung câu hỏi')
    fireEvent.change(editor, { target: { value: 'Nội dung xem trước trực tiếp $x^2$' } })
    expect(screen.queryByLabelText('Xem trước nội dung câu hỏi')).not.toBeInTheDocument()

    // Edit mode keeps the change local: nothing is sent until "Xong".
    await new Promise((resolve) => setTimeout(resolve, 900))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByText('Chưa lưu · bấm Xong để lưu')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Xong' }))
    await waitFor(() => expect(container.querySelector('.assignment-question-player__content')).toHaveTextContent('Nội dung xem trước trực tiếp'))
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0][1].content).toBe('Nội dung xem trước trực tiếp $x^2$')
    expect(container.querySelector('.assignment-question-player__meta strong')).toHaveTextContent('Câu 1')
  })

  it('stays in edit mode when saving on "Xong" fails', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('offline'))
    render(<AssignmentEditorScreen
      review={review}
      onDirtyChange={vi.fn()}
      onSave={onSave}
      onRegisterSaveAll={vi.fn()}
    />)

    fireEvent.click(screen.getByRole('button', { name: 'Sửa' }))
    fireEvent.change(screen.getByLabelText('Nội dung câu hỏi'), { target: { value: 'Nội dung mới' } })
    fireEvent.click(screen.getByRole('button', { name: 'Xong' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Xong' })).toBeEnabled())
    expect(screen.getByLabelText('Nội dung câu hỏi')).toBeInTheDocument()
  })

  it('opens a compact question picker with completeness instead of a native dropdown', async () => {
    const incomplete = {
      ...review.questions[0],
      questionId: 'q-2',
      orderIndex: 2,
      sequence: 2,
      content: 'Câu hỏi thứ hai',
      options: [
        { optionId: 'c', content: 'Ba', isCorrect: false, orderIndex: 1 },
        { optionId: 'd', content: 'Bốn', isCorrect: false, orderIndex: 2 },
      ],
    }
    render(<AssignmentEditorScreen
      review={{ ...review, questions: [review.questions[0], incomplete], previewPdfUrl: 'https://cdn.example/preview.pdf' }}
      onDirtyChange={vi.fn()}
      onSave={vi.fn()}
      onRegisterSaveAll={vi.fn()}
    />)

    expect(screen.queryByRole('combobox', { name: 'Chọn câu hỏi' })).not.toBeInTheDocument()
    expect(screen.getByText('Đã có đáp án')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Chọn câu hỏi' }))
    expect(await screen.findByText('1/2 câu đã có đáp án')).toBeInTheDocument()
    fireEvent.click(screen.getByTitle('Câu 2'))
    expect(screen.queryByText('Danh sách câu hỏi')).not.toBeInTheDocument()
    expect(screen.getByText('Chưa chọn đáp án')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Chọn câu hỏi' })).toHaveTextContent('Câu 2')
    expect(screen.getByRole('button', { name: 'Câu trước' })).toBeEnabled()
    expect(screen.queryByText('Điền đủ nội dung và chọn đúng một đáp án.')).not.toBeInTheDocument()
  })

  it('keeps an essay sample answer in preview after save even if the API omits explanation', async () => {
    const essayQuestion: AssignmentQuestion = {
      ...review.questions[0],
      type: 'ESSAY',
      options: [],
      explanation: null,
    }
    function Harness() {
      const [questions, setQuestions] = useState([essayQuestion])
      return <AssignmentEditorScreen
        review={{ ...review, questions }}
        onDirtyChange={vi.fn()}
        onSave={async (_questionId, input) => {
          const saved = { ...essayQuestion, content: input.content, explanation: null }
          setQuestions([saved])
          return saved
        }}
        onRegisterSaveAll={vi.fn()}
      />
    }
    render(<Harness />)

    expect(screen.getByText('Chưa có đáp án')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Nhập đáp án tại đây'))
    const answerEditor = await screen.findByRole('textbox', { name: /^Đáp án mẫu/ })
    fireEvent.change(answerEditor, { target: { value: 'Cách giải mẫu' } })
    fireEvent.click(screen.getByRole('button', { name: 'Xong' }))
    await waitFor(() => expect(screen.getByText('Đã lưu')).toBeInTheDocument(), { timeout: 2000 })
    expect(screen.getByText('Đã có đáp án')).toBeInTheDocument()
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

    await waitFor(() => expect(onDirtyChange).toHaveBeenCalledWith(true))
    await waitFor(() => expect(saveAll).not.toBeNull())
    await act(async () => { expect(await saveAll!()).toBe(true) })

    expect(onSaveScores).toHaveBeenCalledOnce()
    expect(onSaveScores).toHaveBeenCalledWith([
      { questionId: 'q-1', score: 5 },
      { questionId: 'q-2', score: 5 },
    ])
  })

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

    fireEvent.click(screen.getByRole('button', { name: 'Sửa' }))
    fireEvent.change(screen.getByLabelText('Nội dung câu hỏi'), { target: { value: 'Câu một đã sửa' } })
    fireEvent.click(screen.getByRole('button', { name: 'Chọn câu hỏi' }))
    fireEvent.click(await screen.findByTitle('Câu 2'))
    fireEvent.change(screen.getByLabelText('Nội dung câu hỏi'), { target: { value: 'Câu hai đã sửa' } })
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
