import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAssignmentQuestionDrafts } from '@/features/assignments/hooks/teacher/useAssignmentQuestionDrafts'
import type { AssignmentQuestion } from '@/features/assignments/types/assignmentQuestion.types'

const question: AssignmentQuestion = {
  questionId: 'q', type: 'ESSAY', content: 'Question', score: 10, orderIndex: 1, options: [], explanation: 'Answer',
  rubric: { rubricId: 'rubric-local', isOfficial: false, steps: [{ stepNumber: 1, description: 'Step', maxScore: 10 }], totalScore: 10 },
}
const echo = vi.fn(async (_id: string, input: Record<string, unknown>) => ({ ...question, ...input, type: 'ESSAY' as const }) as AssignmentQuestion)

function setup(onSave = echo) {
  const options = { jobId: `autosave-${Math.random()}`, onDirtyChange: vi.fn(), onSave, onSaveScores: vi.fn(async () => undefined) }
  const questions = [question]
  return { onSave, ...renderHook(() => useAssignmentQuestionDrafts({ ...options, questions })) }
}
const edit = (result: ReturnType<typeof setup>['result'], content: string) =>
  act(() => { result.current.updateDraft('q', { ...result.current.drafts[0], content }) })
const hideTab = () => act(() => {
  Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
})

afterEach(() => {
  echo.mockClear()
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
  vi.useRealTimers()
})

describe('autosave keeps the last edit', () => {
  it('NF-E1.1 saves once, with the final text, after typing stops', async () => {
    vi.useFakeTimers()
    const { result, onSave } = setup()
    edit(result, 'a'); edit(result, 'ab'); edit(result, 'abc')
    expect(onSave).not.toHaveBeenCalled()
    await act(async () => { await vi.advanceTimersByTimeAsync(800) })
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0][1]).toMatchObject({ content: 'abc' })
  })

  it('NF-E1.4 saves immediately when the tab is hidden (does not wait for the debounce)', async () => {
    vi.useFakeTimers()
    const { result, onSave } = setup()
    edit(result, 'edited before hiding')
    expect(onSave).not.toHaveBeenCalled()
    hideTab()
    await act(async () => { await vi.advanceTimersByTimeAsync(5) })
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0][1]).toMatchObject({ content: 'edited before hiding' })
  })

  it('NF-E1.3 saves a pending edit when the editor unmounts instead of dropping it', async () => {
    vi.useFakeTimers()
    const { result, onSave, unmount } = setup()
    edit(result, 'leave quickly')
    unmount()
    await act(async () => { await vi.advanceTimersByTimeAsync(5) })
    expect(onSave).toHaveBeenCalledTimes(1)
    expect(onSave.mock.calls[0][1]).toMatchObject({ content: 'leave quickly' })
  })

  it('EF-E1.1 warns before closing the page while an edit is unsaved, and not when clean', async () => {
    vi.useFakeTimers()
    const { result } = setup()
    const clean = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(clean)
    expect(clean.defaultPrevented).toBe(false)
    edit(result, 'unsaved')
    const dirty = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(dirty)
    expect(dirty.defaultPrevented).toBe(true)
  })

  it('EF-E1.2 an edit made while a save is in flight is saved afterwards (last edit wins)', async () => {
    vi.useFakeTimers()
    let release!: () => void
    const slow = vi.fn(async (_id: string, input: Record<string, unknown>) => {
      if (slow.mock.calls.length === 1) await new Promise<void>(resolve => { release = resolve })
      return { ...question, ...input, type: 'ESSAY' as const } as AssignmentQuestion
    })
    const { result } = setup(slow)
    edit(result, 'first')
    await act(async () => { await vi.advanceTimersByTimeAsync(800) })
    expect(slow).toHaveBeenCalledTimes(1)
    edit(result, 'second while saving')
    await act(async () => { release(); await vi.advanceTimersByTimeAsync(1500) })
    expect(slow.mock.calls.at(-1)?.[1]).toMatchObject({ content: 'second while saving' })
    expect(result.current.records.q.dirty).toBe(false)
  })

  it('EF-E1.3 an invalid question (empty content) is not autosaved', async () => {
    vi.useFakeTimers()
    const { result, onSave } = setup()
    edit(result, '   ')
    await act(async () => { await vi.advanceTimersByTimeAsync(1500) })
    expect(onSave).not.toHaveBeenCalled()
  })

  it('EF-E1.4 a response that never matches the draft stops after a bounded number of re-saves', async () => {
    vi.useFakeTimers()
    // The server always returns a different explanation, so the draft stays dirty forever.
    const stubborn = vi.fn(async (_id: string, input: Record<string, unknown>) =>
      ({ ...question, ...input, type: 'ESSAY' as const, content: `server rewrote ${stubborn.mock.calls.length}` }) as AssignmentQuestion)
    const { result } = setup(stubborn)
    edit(result, 'local text')
    await act(async () => { await vi.advanceTimersByTimeAsync(5000) })
    expect(stubborn.mock.calls.length).toBeLessThanOrEqual(5)
  })

  it('EF-E1.5 a failed save keeps the edit on screen and retries on the next change', async () => {
    vi.useFakeTimers()
    const flaky = vi.fn(async (_id: string, input: Record<string, unknown>) => {
      if (flaky.mock.calls.length === 1) throw new Error('500')
      return { ...question, ...input, type: 'ESSAY' as const } as AssignmentQuestion
    })
    const { result } = setup(flaky)
    edit(result, 'will fail once')
    await act(async () => { await vi.advanceTimersByTimeAsync(900) })
    expect(result.current.records.q.error).toBeTruthy()
    expect(result.current.drafts[0].content).toBe('will fail once')
    edit(result, 'will fail once, now fixed')
    await act(async () => { await vi.advanceTimersByTimeAsync(900) })
    expect(flaky).toHaveBeenCalledTimes(2)
    expect(result.current.records.q.dirty).toBe(false)
  })
})
