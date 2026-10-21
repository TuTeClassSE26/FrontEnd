import { render, renderHook, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { StudentAttemptResultScreen } from '@/features/submissions/components/student/result/StudentAttemptResultScreen'
import { useSubmissionResult } from '@/features/submissions/hooks/student/useSubmissionResult'
import { getStudentAttempt, getStudentAttemptResult } from '@/features/submissions/api/studentAttempts.api'
import type { StudentAttemptResultResponse } from '@/features/submissions/types/studentAttemptApi.types'

vi.mock('@/features/submissions/api/studentAttempts.api', () => ({
  getStudentAttempt: vi.fn(), getStudentAttemptResult: vi.fn(),
}))
const summary: StudentAttemptResultResponse = {
  allStudentsCompleted: true, canViewScore: true, attemptId: 'a', examId: 'e', examTitle: 'Actual exam', status: 'Graded',
  score: 0, totalScore: 2, correctCount: 0, wrongCount: 1, unansweredCount: 1,
  totalQuestions: 2, startedAt: '2026-09-01T10:00:00Z', submittedAt: null, durationSeconds: null,
}
it('shows the student count without offering a teacher-only history action', () => {
  render(<StudentAttemptResultScreen result={{ ...summary, violationCount: 3 }} onBack={() => {}} />)
  expect(screen.getByText('⚠️ Vi phạm: 3 lần')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Xem chi tiết vi phạm' })).not.toBeInTheDocument()
})
const questions = [
  { questionId: 'q1', orderIndex: 1, questionType: 'SINGLE_CHOICE', content: 'Actual first question', score: 1,
    choices: [{ optionId: 'x', content: '14', orderIndex: 1 }, { optionId: 'y', content: 'Other', orderIndex: 2 }] },
  { questionId: 'q2', orderIndex: 2, questionType: 'SINGLE_CHOICE', content: 'Actual second question', score: 1,
    choices: [{ optionId: 'z', content: 'Hình vuông', orderIndex: 1 }] },
]
function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
}
beforeEach(() => {
  vi.mocked(getStudentAttemptResult).mockReset().mockResolvedValue({ ...summary, questions: questions.map(q => ({ ...q, selectedOptionId: 'y' })) })
  vi.mocked(getStudentAttempt).mockReset().mockResolvedValue({
    ...summary, status: 'Graded', expiresAt: '2026-09-01T11:00:00Z', durationMinutes: 60,
    questions, savedAnswers: [{ questionId: 'q2', selectedOptionId: 'z', answerText: null }, { questionId: 'q1', selectedOptionId: 'y', answerText: null }],
  })
})
it('joins saved answers by question ID without inventing earned scores', async () => {
  const { result } = renderHook(() => useSubmissionResult('a'), { wrapper })
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  expect(result.current.data?.questions?.[0]).toMatchObject({ questionId: 'q1', selectedOptionId: 'y' })
  expect(result.current.data?.questions?.[0].earnedScore).toBeUndefined()
  expect(getStudentAttempt).not.toHaveBeenCalled()
})
it('surfaces detail loading failures instead of displaying demo questions', async () => {
  vi.mocked(getStudentAttemptResult).mockRejectedValue(new Error('Unavailable'))
  const { result } = renderHook(() => useSubmissionResult('a'), { wrapper })
  await waitFor(() => expect(result.current.isError).toBe(true))
})
it('renders actual selections and does not infer essay type from question position', () => {
  render(<StudentAttemptResultScreen result={{ ...summary, questions: questions.map(q => ({ ...q, selectedOptionId: q.questionId === 'q1' ? 'y' : null })) }} onBack={() => {}} />)
  expect(screen.getByRole('radio', { name: '14' })).not.toBeChecked()
  expect(screen.getByRole('radio', { name: 'Other' })).toBeChecked()
  expect(screen.getByRole('radio', { name: 'Other' }).closest('.choice-option-row')).toHaveClass('choice-selected-neutral')
  expect(screen.getByRole('radio', { name: 'Hình vuông' })).not.toBeChecked()
  expect(screen.queryByText('Bài làm của bạn')).not.toBeInTheDocument()
})
it('shows saved essay text instead of a sample solution', () => {
  const { container } = render(<StudentAttemptResultScreen result={{ ...summary, questions: [{ ...questions[0], questionType: 'ESSAY', choices: [], answerText: 'My actual explanation' }] }} onBack={() => {}} />)
  expect(screen.getByText('My actual explanation')).toBeInTheDocument()
  expect(container.querySelector('.handwritten-svg')).toBeNull()
})
it('does not invent questions when details are empty', () => {
  render(<StudentAttemptResultScreen result={summary} onBack={() => {}} />)
  expect(screen.getByText('Chưa có dữ liệu câu hỏi để xem lại.')).toBeInTheDocument()
  expect(screen.queryByText('Câu 1')).not.toBeInTheDocument()
})

it('hides questions before the whole class submits even if cached payload includes them', () => {
  render(<StudentAttemptResultScreen result={{ ...summary, allStudentsCompleted: false, canViewScore: false, questions }} onBack={() => {}} />)
  expect(screen.queryByText('Actual first question')).not.toBeInTheDocument()
})
it.each([false, true])('only colors correctness when scores are released: %s', (released) => {
  render(<StudentAttemptResultScreen result={{ ...summary, canViewScore: true, status: released ? 'Graded' : 'Submitted',
    questions: [{ ...questions[0], selectedOptionId: 'y', correctOptionIds: ['x'], isCorrect: false }] }} onBack={() => {}} />)
  const wrong = screen.getByRole('radio', { name: 'Other' }).closest('.choice-option-row')
  const correct = screen.getByRole('radio', { name: '14' }).closest('.choice-option-row')
  if (released) {
    expect(wrong).toHaveClass('choice-selected-red')
    expect(correct).toHaveClass('choice-correct-unselected')
  } else {
    expect(wrong).not.toHaveClass('choice-selected-red')
    expect(correct).not.toHaveClass('choice-correct-unselected')
  }
})
