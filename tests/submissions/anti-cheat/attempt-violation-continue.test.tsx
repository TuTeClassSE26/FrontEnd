import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { StudentAttemptContainer } from '@/features/submissions/components/student/attempt/StudentAttemptContainer'
import { getStudentAttempt, reportStudentViolation, saveStudentAnswer } from '@/features/submissions/api/studentAttempts.api'

vi.mock('@/shared/auth/authClaims', () => ({ getCurrentUserId: () => 'student' }))
vi.mock('@/features/submissions/api/studentAttempts.api', () => ({
  getStudentAttempt: vi.fn(), reportStudentViolation: vi.fn(), saveStudentAnswer: vi.fn(), submitStudentAttempt: vi.fn(),
}))

it('allows answering after dismissing a violation warning while its request is still pending', async () => {
  sessionStorage.clear()
  vi.mocked(getStudentAttempt).mockResolvedValue({
    attemptId: 'attempt', examId: 'exam', examTitle: 'Exam', status: 'InProgress', sessionStatus: 'ACTIVE',
    submitReason: null, violationCount: 0, startedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 600000).toISOString(), durationMinutes: 10, savedAnswers: [],
    questions: [{ questionId: 'q1', questionType: 'MCQ', content: 'Choose an answer', orderIndex: 1, score: 1,
      choices: [{ optionId: 'option-a', content: 'Answer A', orderIndex: 1 }] }],
  })
  vi.mocked(reportStudentViolation).mockImplementation(() => new Promise(() => {}))
  vi.mocked(saveStudentAnswer).mockResolvedValue({ message: 'saved' })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  const { unmount } = render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/attempts/attempt']}>
    <Routes><Route path="/attempts/:attemptId" element={<StudentAttemptContainer />} /></Routes>
  </MemoryRouter></QueryClientProvider>)
  try {
    await screen.findByText('Choose an answer')
    fireEvent.click(await screen.findByRole('button', { name: 'Tiếp tục làm bài', exact: true }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    act(() => window.dispatchEvent(new Event('blur')))
    expect(document.querySelector('[inert]')).not.toBeNull()
    const confirm = await screen.findByRole('button', { name: 'Tiếp tục làm bài', exact: true })
    fireEvent.click(confirm)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const answer = screen.getByText('Answer A').closest('button')!
    expect(answer).not.toBeDisabled()
    fireEvent.click(answer)
    await waitFor(() => expect(saveStudentAnswer).toHaveBeenCalledWith('attempt', 'q1', { selectedOptionId: 'option-a', answerText: null }))
    expect(reportStudentViolation).toHaveBeenCalledTimes(1)
  } finally {
    // Leave nothing scheduled behind: React DOM's scheduler must not fire after jsdom is torn down (CI: "window is not defined").
    unmount()
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)) })
  }
})
