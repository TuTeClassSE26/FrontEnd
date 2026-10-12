import { renderHook, act } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useAttemptAnswers } from '@/features/submissions/hooks/student/useAttemptAnswers'

describe('useAttemptAnswers', () => {
  it('ignores a GET started before the latest save acknowledgement', () => {
    const { result } = renderHook(() => useAttemptAnswers([]))
    const requestVersion = result.current.captureHydrationVersion()
    act(() => {
      const revision = result.current.setAnswer('q1', 'new-option', null)
      result.current.acknowledge('q1', revision)
      result.current.hydrate([{ questionId: 'q1', optionId: 'old-option', answerText: null, savedAt: '2026-09-13' }], requestVersion)
    })
    expect(result.current.drafts.get('q1')?.optionId).toBe('new-option')
  })
  it('initializes with answers and revision 1', () => {
    const { result } = renderHook(() =>
      useAttemptAnswers([
        { questionId: 'q1', optionId: 'opt-1', answerText: null, savedAt: '2026-09-11' },
      ]),
    )
    expect(result.current.drafts.get('q1')).toEqual({
      optionId: 'opt-1',
      answerText: null,
      revision: 1,
      acknowledgedRevision: 1,
      savedAt: '2026-09-11',
    })
  })

  it('increments revision when local edit occurs', () => {
    const { result } = renderHook(() => useAttemptAnswers([]))
    let rev = 0
    act(() => {
      rev = result.current.setAnswer('q1', 'opt-1', null)
    })
    expect(rev).toBe(1)
    expect(result.current.drafts.get('q1')?.revision).toBe(1)
    expect(result.current.drafts.get('q1')?.acknowledgedRevision).toBe(0)

    act(() => {
      rev = result.current.setAnswer('q1', 'opt-2', null)
    })
    expect(rev).toBe(2)
    expect(result.current.drafts.get('q1')?.revision).toBe(2)
  })

  it('does not overwrite dirty local draft when hydrating server snapshot', () => {
    const { result } = renderHook(() => useAttemptAnswers([]))
    act(() => {
      result.current.setAnswer('q1', 'opt-2', null) // revision 1, ack 0
    })

    act(() => {
      result.current.hydrate([
        { questionId: 'q1', optionId: 'opt-1', answerText: null, savedAt: '2026-09-11' },
      ])
    })

    expect(result.current.drafts.get('q1')?.optionId).toBe('opt-2')
  })

  it('updates non-dirty draft when hydrating server snapshot', () => {
    const { result } = renderHook(() => useAttemptAnswers([]))
    act(() => {
      const rev = result.current.setAnswer('q1', 'opt-1', null)
      result.current.acknowledge('q1', rev)
    })

    act(() => {
      result.current.hydrate([
        { questionId: 'q1', optionId: 'opt-2', answerText: null, savedAt: '2026-09-11' },
      ])
    })

    expect(result.current.drafts.get('q1')?.optionId).toBe('opt-2')
  })
})
