import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { PropsWithChildren } from 'react'
import { expect, it, vi } from 'vitest'
import { message } from 'antd'
import { useAutosaveAnswers } from '@/features/submissions/hooks/student/useAutosaveAnswers'
import { useSubmitAttempt } from '@/features/submissions/hooks/student/useSubmitAttempt'
import { saveStudentAnswer, submitStudentAttempt } from '@/features/submissions/api/studentAttempts.api'

vi.mock('@/features/submissions/api/studentAttempts.api', () => ({
  saveStudentAnswer: vi.fn(), submitStudentAttempt: vi.fn(), getStudentAttempt: vi.fn(),
}))

function wrapper({ children }: PropsWithChildren) {
  return <MemoryRouter><QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider></MemoryRouter>
}

it('waits for inserted OCR answer persistence before posting submit', async () => {
  vi.useFakeTimers()
  let finishSave!: (value: { message: string }) => void
  vi.mocked(saveStudentAnswer).mockImplementationOnce(() => new Promise(resolve => { finishSave = resolve }))
  vi.mocked(submitStudentAttempt).mockClear()
  vi.mocked(submitStudentAttempt).mockResolvedValue({ attemptId: 'a' } as Awaited<ReturnType<typeof submitStudentAttempt>>)
  const { result } = renderHook(() => {
    const autosave = useAutosaveAnswers('a')
    const submit = useSubmitAttempt({ attemptId: 'a', classId: 'c', flushAnswers: autosave.flush })
    return { autosave, submit }
  }, { wrapper })
  act(() => result.current.autosave.queueSave('q', { selectedOptionId: null, answerText: 'Actual OCR text' }, 1, true))
  let submitted!: Promise<void>
  act(() => { submitted = result.current.submit.submit() })
  await act(async () => { await vi.advanceTimersByTimeAsync(0) })
  expect(saveStudentAnswer).toHaveBeenLastCalledWith('a', 'q', { selectedOptionId: null, answerText: 'Actual OCR text' })
  expect(submitStudentAttempt).not.toHaveBeenCalled()
  await act(async () => {
    finishSave({ message: 'saved' })
    await vi.advanceTimersByTimeAsync(50)
    await submitted
  })
  expect(vi.mocked(submitStudentAttempt).mock.calls[0][0]).toBe('a')
  vi.useRealTimers()
})

it('does not submit or claim saved when answer persistence fails', async () => {
  vi.useFakeTimers()
  vi.mocked(saveStudentAnswer).mockRejectedValue(new Error('Save unavailable'))
  vi.mocked(submitStudentAttempt).mockClear()
  vi.spyOn(message, 'error').mockImplementation(() => (() => {}) as ReturnType<typeof message.error>)
  const { result } = renderHook(() => {
    const autosave = useAutosaveAnswers('a')
    const submit = useSubmitAttempt({ attemptId: 'a', classId: 'c', flushAnswers: autosave.flush })
    return { autosave, submit }
  }, { wrapper })
  act(() => result.current.autosave.queueSave('q', { selectedOptionId: null, answerText: 'Actual OCR text' }, 1, true))
  let submitted!: Promise<void>
  act(() => { submitted = result.current.submit.submit() })
  await act(async () => { await vi.advanceTimersByTimeAsync(5100); await submitted })
  expect(submitStudentAttempt).not.toHaveBeenCalled()
  expect(result.current.autosave.status).toBe('error')
  expect(result.current.submit.submitting).toBe(false)
  vi.useRealTimers()
})
