import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { QuestionEditor } from '@/features/assignments/components/teacher/editor/QuestionEditor'
import { assignmentQuestionToDraft } from '@/features/assignments/utils/assignmentQuestionDraft'
import type { AssignmentQuestion, AssignmentQuestionDraft } from '@/features/assignments/types/assignmentQuestion.types'
import type { ExamImportReviewQuestionResponseDto } from '@/features/assignments/types/assignmentReview.types'

const request = vi.fn()
const reset = vi.fn()
let proposedQuestion: ExamImportReviewQuestionResponseDto | null = null
let warning: string | null = null
let needsVisual = false
let figureSource: string | null = null
let figureAction: 'none' | 'keep' | 'redraw' | 'remove' | null = null
let figurePreviewUrl: string | null = null
const generateRubricApi = vi.fn()

vi.mock('@/features/grading', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/grading')>()),
  generateRubricApi: (...args: unknown[]) => generateRubricApi(...args),
}))

vi.mock('@/features/assignments/hooks/teacher/useQuestionAiEdit', () => ({
  useQuestionAiEdit: () => ({
    request,
    reset,
    pending: false,
    status: proposedQuestion ? 'completed' : undefined,
    warning,
    errorMessage: null,
    proposedQuestion,
    needsVisual,
    figureSource,
    figureAction: figureAction ?? (needsVisual ? 'redraw' : 'none'),
    figurePreviewUrl,
  }),
}))

vi.mock('@/features/assignments/components/teacher/editor/AssignmentRichTextEditor', () => ({
  AssignmentRichTextEditor: ({
    value,
    onChange,
    label,
  }: {
    value: string
    onChange: (value: string) => void
    label: string
  }) => (
    <textarea aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
  ),
}))

vi.mock('@/shared/components/question-content/AssignmentRichContent', () => ({
  AssignmentRichContent: ({ content }: { content: string }) => <span>{content}</span>,
}))

const question: AssignmentQuestion = {
  questionId: 'q-1',
  questionVersion: 3,
  snapshotHash: 'hash-3',
  chapterName: 'Chương 5: Đường tròn',
  type: 'MULTIPLE_CHOICE',
  content: 'Kết quả là?',
  score: 2,
  orderIndex: 1,
  explanation: null,
  options: [
    { optionId: 'a', content: 'Một', isCorrect: true, orderIndex: 1 },
    { optionId: 'b', content: 'Hai', isCorrect: false, orderIndex: 2 },
  ],
}

function Harness({ onDraft, onApplied }: { onDraft?: (draft: AssignmentQuestionDraft) => void; onApplied?: () => void }) {
  const [draft, setDraft] = useState(() => assignmentQuestionToDraft(question))
  onDraft?.(draft)
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <QuestionEditor showAiAssist jobId="job-1" question={draft} errorMessage={null} onChange={setDraft}
        onAiProposalApplied={onApplied} />
    </QueryClientProvider>
  )
}

describe('QuestionEditor AI assist', () => {
  it('shows the proposal read-only, keeps prompting on it, and applies it into the draft', () => {
    proposedQuestion = null
    warning = null
    request.mockReset()
    const { rerender } = render(<Harness />)

    expect(screen.getByRole('button', { name: 'Gửi cho AI' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Rút gọn đề' }))
    expect(screen.getByLabelText('Prompt sửa câu hỏi')).not.toHaveValue('')
    expect(screen.getByRole('button', { name: 'Gửi cho AI' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Gửi cho AI' }))
    expect(request).toHaveBeenCalledOnce()

    proposedQuestion = {
      questionId: 'q-1',
      orderIndex: 1,
      questionType: 'MCQ',
      content: 'Đề do AI rút gọn A $k=1$ B $k=2$ C $k=3$ D $k=4$',
      score: 2,
      explanation: 'Lời giải AI',
      choices: [
        { optionId: 'a', content: 'k=\\frac{R}{N_{A}}', isCorrect: true, orderIndex: 1, label: 'A' },
        { optionId: 'b', content: 'Hai', isCorrect: false, orderIndex: 2, label: 'B' },
      ],
      reviewIssues: [],
    }
    warning = 'Kiểm tra công thức'
    rerender(<Harness />)

    expect(screen.getByText('Đề do AI rút gọn')).toBeInTheDocument()
    expect(screen.getByText('$k=\\frac{R}{N_{A}}$')).toBeInTheDocument()
    expect(screen.queryByLabelText('Đề xuất nội dung câu hỏi')).not.toBeInTheDocument()
    expect(screen.getByText('Kiểm tra công thức')).toBeInTheDocument()
    // A follow-up prompt edits the proposal, not the saved question.
    fireEvent.change(screen.getByLabelText('Prompt sửa câu hỏi'), { target: { value: 'Đổi số liệu' } })
    fireEvent.click(screen.getByRole('button', { name: 'Gửi cho AI' }))
    expect(request).toHaveBeenLastCalledWith('q-1', expect.objectContaining({ content: 'Đề do AI rút gọn' }))
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }))
    expect(screen.getByLabelText('Nội dung câu hỏi')).toHaveValue('Đề do AI rút gọn')
    expect(screen.getByLabelText('Phương án A')).toHaveValue('$k=\\frac{R}{N_{A}}$')
  })

  it('shows the drawn figure and the new barem before the teacher applies an essay', async () => {
    proposedQuestion = {
      questionId: 'q-1', orderIndex: 1, questionType: 'ESSAY',
      content: 'Cho đường tròn (O; 5 cm), dây AB = 8 cm. Kẻ OH vuông góc với AB tại H. Tính OH.',
      score: 2, explanation: 'OH = 3 cm', choices: [], reviewIssues: [],
    }
    warning = null
    needsVisual = true
    figurePreviewUrl = 'https://storage/figure.svg'
    generateRubricApi.mockResolvedValue({
      rubricId: 'generated', steps: [{ stepNumber: 1, description: 'Tính HB = 4 cm', maxScore: 1 }, { stepNumber: 2, description: 'OH = 3 cm', maxScore: 1 }],
    })
    let latest: AssignmentQuestionDraft | undefined
    render(<Harness onDraft={(draft) => { latest = draft }} />)
    expect(screen.getByRole('img', { name: 'Hình của đề xuất' })).toHaveAttribute('src', figurePreviewUrl)
    expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeDisabled()
    expect(await screen.findByText('Tính HB = 4 cm')).toBeInTheDocument()
    expect(generateRubricApi).toHaveBeenCalledWith(expect.objectContaining({ maxScore: 2, rawSolution: 'OH = 3 cm' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }))
    expect(latest?.rubric?.steps).toHaveLength(2)
    expect(latest?.rubric?.rubricId).toBe('')
    expect(latest?.rubric?.questionId).toBe('q-1')
    needsVisual = false
    figurePreviewUrl = null
  })

  it('saves the redrawn figure data with the applied proposal', async () => {
    proposedQuestion = {
      questionId: 'q-1', orderIndex: 1, questionType: 'ESSAY',
      content: 'Cho đường tròn (O; 6 cm), OA = 10 cm. Tính AB.',
      score: 2, explanation: null, choices: [], reviewIssues: [],
    }
    warning = null
    needsVisual = true
    figureSource = 'Cho đường tròn (O; 6 cm). Lấy điểm A nằm ngoài (O) sao cho OA = 10 cm.'
    generateRubricApi.mockRejectedValue(new Error('no credit'))
    let latest: AssignmentQuestionDraft | undefined
    const onApplied = vi.fn()
    render(<Harness onDraft={(draft) => { latest = draft }} onApplied={onApplied} />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }))
    // Saved right away, while still editing, so the figure is drawn without waiting for "Xong".
    expect(onApplied).toHaveBeenCalledOnce()
    expect(latest?.figureSource).toBe(figureSource)
    // The save is checked against the current question version: applying must not drop it.
    expect(latest?.questionVersion).toBe(3)
    expect(latest?.snapshotHash).toBe('hash-3')
    expect(latest?.chapterName).toBe('Chương 5: Đường tròn')
    expect(latest?.content).toBe('Cho đường tròn (O; 6 cm), OA = 10 cm. Tính AB.')
    needsVisual = false
    figureSource = null
  })

  it('keeps the figure on a wording edit and drops it when the teacher removes it', async () => {
    proposedQuestion = {
      questionId: 'q-1', orderIndex: 1, questionType: 'ESSAY',
      content: 'Cho hình vẽ bên. Hãy tính độ dài đoạn AB.',
      score: 2, explanation: null, choices: [], reviewIssues: [],
    }
    warning = null
    needsVisual = true
    figureAction = 'keep'
    generateRubricApi.mockRejectedValue(new Error('no credit'))
    let latest: AssignmentQuestionDraft | undefined
    const { unmount } = render(<Harness onDraft={(draft) => { latest = draft }} />)
    expect(screen.getByText('Giữ hình hiện tại: chỉnh sửa không đổi hình.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }))
    expect(latest?.figureSource).toBeUndefined()
    expect(latest?.dropFigure).toBeFalsy()
    unmount()

    needsVisual = false
    figureAction = 'remove'
    render(<Harness onDraft={(draft) => { latest = draft }} />)
    expect(screen.getByText('Bỏ hình: dữ kiện của hình đã có trong đề.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }))
    expect(latest?.dropFigure).toBe(true)
    figureAction = null
  })
})
