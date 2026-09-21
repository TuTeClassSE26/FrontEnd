import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { QuestionEditor } from '@/features/assignments/components/teacher/editor/QuestionEditor'
import { assignmentQuestionToDraft } from '@/features/assignments/hooks/teacher/useAssignmentQuestionDrafts'
import type { AssignmentQuestion } from '@/features/assignments/types/assignmentQuestion.types'
import type { ExamImportReviewQuestionResponseDto } from '@/features/assignments/types/assignmentReview.types'

const request = vi.fn()
const reset = vi.fn()
let proposedQuestion: ExamImportReviewQuestionResponseDto | null = null
let warning: string | null = null

vi.mock('@/features/assignments/hooks/teacher/useQuestionAiEdit', () => ({
  useQuestionAiEdit: () => ({
    request,
    reset,
    pending: false,
    status: proposedQuestion ? 'completed' : undefined,
    warning,
    errorMessage: null,
    proposedQuestion,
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

function Harness() {
  const [draft, setDraft] = useState(() => assignmentQuestionToDraft(question))
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <QuestionEditor showAiAssist jobId="job-1" question={draft} errorMessage={null} onChange={setDraft} />
    </QueryClientProvider>
  )
}

describe('QuestionEditor AI assist', () => {
  it('disables send when the prompt is empty, fills a chip, and applies a proposal into the draft', () => {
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

    expect(screen.getByLabelText('Đề xuất nội dung câu hỏi')).toHaveValue('Đề do AI rút gọn')
    expect(screen.getByLabelText('Đề xuất phương án A')).toHaveValue('$k=\\frac{R}{N_{A}}$')
    expect(screen.getByText('Kiểm tra công thức')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Đề xuất nội dung câu hỏi'), { target: { value: 'Đề đã sửa tay' } })
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }))
    expect(screen.getByLabelText('Nội dung câu hỏi')).toHaveValue('Đề đã sửa tay')
    expect(screen.getByLabelText('Phương án A')).toHaveValue('$k=\\frac{R}{N_{A}}$')
  })
})
