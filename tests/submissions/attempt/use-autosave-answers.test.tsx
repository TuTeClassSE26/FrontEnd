import { QueryBoundary } from '@/shared/components/QueryBoundary'
import { renderHook, act, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { saveStudentAnswer } from '@/features/submissions/api/studentAttempts.api'
import { useAutosaveAnswers } from '@/features/submissions/hooks/student/useAutosaveAnswers'

vi.mock('@/features/submissions/api/studentAttempts.api', () => ({
  saveStudentAnswer: vi.fn(),
}))

const mockSave = vi.mocked(saveStudentAnswer)

describe('useAutosaveAnswers', () => {
  it('ignores completion from the previous attempt after switching attempts', async () => {
    let resolveOld!: (value: { message: string }) => void
    mockSave.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve }))
    const ack = vi.fn()
    const { result, rerender } = renderHook(({ id }) => useAutosaveAnswers(id, { onAcknowledge: ack }), { initialProps: { id: 'old' }, wrapper: QueryBoundary })
    act(() => result.current.queueSave('q1', { selectedOptionId: 'A', answerText: null }, 1))
    await waitFor(() => expect(mockSave).toHaveBeenCalled())
    rerender({ id: 'new' })
    await act(async () => resolveOld({ message: 'saved' }))
    expect(ack).not.toHaveBeenCalled()
    expect(result.current.status).toBe('saved')
  })
  beforeEach(() => {
    mockSave.mockReset()
  })

  it('queues and saves MCQ answer immediately', async () => {
    mockSave.mockResolvedValueOnce({ message: 'saved' })
    const onAck = vi.fn()
    const { result } = renderHook(() => useAutosaveAnswers('attempt-1', { onAcknowledge: onAck }), { wrapper: QueryBoundary })

    await act(async () => {
      result.current.queueSave('q1', { selectedOptionId: 'opt-1', answerText: null }, 1, false)
    })

    expect(mockSave).toHaveBeenCalledWith('attempt-1', 'q1', {
      selectedOptionId: 'opt-1',
      answerText: null,
    })
    expect(onAck).toHaveBeenCalledWith('q1', 1)
  })

  it('debounces essay answer for 500ms before sending', async () => {
    vi.useFakeTimers()
    mockSave.mockResolvedValue({ message: 'saved' })
    const { result } = renderHook(() => useAutosaveAnswers('attempt-1'), { wrapper: QueryBoundary })

    act(() => {
      result.current.queueSave('q1', { selectedOptionId: null, answerText: 'Hello' }, 1, true)
    })

    expect(mockSave).not.toHaveBeenCalled()

    await act(async () => {
      vi.advanceTimersByTime(500)
    })

    expect(mockSave).toHaveBeenCalledWith('attempt-1', 'q1', {
      selectedOptionId: null,
      answerText: 'Hello',
    })
    vi.useRealTimers()
  })

  it('stops queue and cancels pending saves when stop() is called', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useAutosaveAnswers('attempt-1'), { wrapper: QueryBoundary })

    act(() => {
      result.current.queueSave('q1', { selectedOptionId: null, answerText: 'Essay draft' }, 1, true)
      result.current.stop()
      vi.advanceTimersByTime(1000)
    })

    expect(mockSave).not.toHaveBeenCalled()
    vi.useRealTimers()
  })
})

it('does not claim flush succeeded while an answer request is still unresolved', async () => {
  vi.useFakeTimers()
  mockSave.mockImplementation(() => new Promise(() => {}))
  const { result, unmount } = renderHook(() => useAutosaveAnswers('a'), { wrapper: QueryBoundary })
  act(() => result.current.queueSave('q', { selectedOptionId: 'o', answerText: null }, 1))
  const flushed = result.current.flush()
  const assertion = expect(flushed).rejects.toThrow('Answers have not finished saving.')
  await act(async () => { await vi.advanceTimersByTimeAsync(5100) })
  await assertion
  unmount()
  vi.useRealTimers()
})
