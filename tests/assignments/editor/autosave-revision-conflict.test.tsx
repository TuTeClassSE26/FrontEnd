import { act, renderHook } from '@testing-library/react'
import { AxiosError,type AxiosResponse } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAssignmentQuestionDrafts } from '@/features/assignments/hooks/teacher/useAssignmentQuestionDrafts'
import type { AssignmentQuestion } from '@/features/assignments/types/assignmentQuestion.types'

const question: AssignmentQuestion = {
  questionId: 'q', type: 'ESSAY', content: 'Question', score: 10, orderIndex: 1, options: [], explanation: 'Answer',
  contentRevision: 'r1',
  rubric: { rubricId: 'rubric-local', isOfficial: false, steps: [{ stepNumber: 1, description: 'Step', maxScore: 10 }], totalScore: 10 },
}

const conflictError = (current: string) => new AxiosError('Conflict', 'ERR_BAD_REQUEST', undefined, undefined, {
  status: 409, statusText: 'Conflict', headers: {}, config: {} as never,
  data: { code: 'QUESTION_REVISION_CONFLICT', currentBindings: { contentRevision: current } },
} as AxiosResponse)

function setup(onSave: (id: string, input: Record<string, unknown>) => Promise<AssignmentQuestion>, onRefresh?: () => Promise<unknown>) {
  const questions = [question]
  const options = { jobId: `conflict-${Math.random()}`, onDirtyChange: vi.fn(), onSave, onSaveScores: vi.fn(async () => undefined), onRefresh }
  return renderHook(({ list }) => useAssignmentQuestionDrafts({ ...options, questions: list }), { initialProps: { list: questions } })
}
const edit = (result: ReturnType<typeof setup>['result'], content: string) =>
  act(() => { result.current.updateDraft('q', { ...result.current.drafts[0], content }) })

afterEach(() => vi.useRealTimers())

describe('saving a question never overwrites a newer server version silently', () => {
  it('sends the revision it was loaded with, and the one the server returned after each save', async () => {
    vi.useFakeTimers()
    let counter = 1
    const onSave = vi.fn(async (_id: string, input: Record<string, unknown>) => ({ ...question, ...input, type: 'ESSAY' as const, contentRevision: `r${++counter}` }) as AssignmentQuestion)
    const { result } = setup(onSave)
    edit(result, 'first')
    await act(async () => { await vi.advanceTimersByTimeAsync(900) })
    expect(onSave.mock.calls[0][1]).toMatchObject({ expectedContentRevision: 'r1' })
    edit(result, 'second')
    await act(async () => { await vi.advanceTimersByTimeAsync(900) })
    expect(onSave.mock.calls[1][1]).toMatchObject({ expectedContentRevision: 'r2' })
    expect(result.current.records.q.conflict ?? null).toBeNull()
  })

  it('stops autosaving and keeps the edit when the server reports a newer version', async () => {
    vi.useFakeTimers()
    const onSave = vi.fn(async () => { throw conflictError('r9') })
    const { result } = setup(onSave)
    edit(result, 'my edit')
    await act(async () => { await vi.advanceTimersByTimeAsync(900) })

    expect(result.current.records.q.conflict).toEqual({ contentRevision: 'r9' })
    expect(result.current.records.q.error).toContain('vừa được cập nhật ở nơi khác')
    expect(result.current.drafts[0].content).toBe('my edit')
    edit(result, 'my edit, still typing')
    await act(async () => { await vi.advanceTimersByTimeAsync(2000) })
    expect(onSave).toHaveBeenCalledTimes(1)
    // Leaving the page / publishing must not pass while a conflict is unresolved.
    let saved: { success: boolean } | undefined
    await act(async () => { saved = await result.current.saveAll() })
    expect(saved?.success).toBe(false)
    expect(onSave).toHaveBeenCalledTimes(1)
  })

  it('"keep mine" saves on top of the newer version using that version as the base', async () => {
    vi.useFakeTimers()
    const onSave = vi.fn(async (_id: string, input: Record<string, unknown>) => {
      if (onSave.mock.calls.length === 1) throw conflictError('r9')
      return { ...question, ...input, type: 'ESSAY' as const, contentRevision: 'r10' } as AssignmentQuestion
    })
    const { result } = setup(onSave)
    edit(result, 'my edit')
    await act(async () => { await vi.advanceTimersByTimeAsync(900) })
    await act(async () => { result.current.keepMineAfterConflict('q'); await vi.advanceTimersByTimeAsync(50) })

    expect(onSave).toHaveBeenCalledTimes(2)
    expect(onSave.mock.calls[1][1]).toMatchObject({ content: 'my edit', expectedContentRevision: 'r9' })
    expect(result.current.records.q.conflict ?? null).toBeNull()
    expect(result.current.records.q.dirty).toBe(false)
  })

  it('"take server" drops the local edit and shows the newest server copy', async () => {
    const onSave = vi.fn(async () => { throw conflictError('r9') })
    const newest: AssignmentQuestion = { ...question, content: 'Edited elsewhere', contentRevision: 'r9' }
    let rerenderWith: (list: AssignmentQuestion[]) => void = () => undefined
    const onRefresh = vi.fn(async () => { rerenderWith([newest]) })
    vi.useFakeTimers()
    const hook = setup(onSave, onRefresh)
    rerenderWith = (list) => hook.rerender({ list })
    edit(hook.result, 'my edit')
    await act(async () => { await vi.advanceTimersByTimeAsync(900) })

    await act(async () => { void hook.result.current.takeServerAfterConflict('q'); await vi.advanceTimersByTimeAsync(20) })

    expect(onRefresh).toHaveBeenCalledTimes(1)
    expect(hook.result.current.drafts[0].content).toBe('Edited elsewhere')
    expect(hook.result.current.records.q.dirty).toBe(false)
    expect(hook.result.current.records.q.conflict ?? null).toBeNull()
  })
})
