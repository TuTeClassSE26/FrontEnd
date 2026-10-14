import { act, renderHook, cleanup } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { PropsWithChildren } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAttemptGradeAutosave } from '@/features/grading/hooks/useAttemptGradeAutosave'
import type { TeacherGradingStudent } from '@/features/grading/types/teacherGrading.types'

const save = vi.hoisted(() => vi.fn())
vi.mock('@/features/grading/api/teacherGrading.api', () => ({ teacherGradingApi: { saveAttemptGrades: save } }))

const student: TeacherGradingStudent = {
  studentId: 'student', attemptId: 'attempt', version: 'v1', name: 'Student',
  initials: 'S', color: '', submittedAt: '', status: 'needs_grading',
  generalComment: '', answers: [], finalScore: null, subtotal: 0,
  mcqEarned: 0, mcqMax: 0, essayEarned: 0, essayMax: 10, pendingEssayCount: 1,
}

afterEach(() => { cleanup(); save.mockReset() })

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
  const wrapper = ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
  return renderHook(() => useAttemptGradeAutosave({ assignmentId: 'assignment', onSnapshot: vi.fn(), onState: vi.fn() }), { wrapper })
}

describe('grade autosave versions', () => {
  it('uses the latest local save version even if polling still supplies the old snapshot', async () => {
    save.mockResolvedValueOnce({ version: 'v2', answers: [] })
      .mockResolvedValueOnce({ version: 'v3', answers: [] })
      .mockResolvedValueOnce({ version: 'v4', answers: [] })
    const { result } = setup()
    await act(async () => { await result.current.flushAttempt(student) })
    await act(async () => { await result.current.flushAttempt({ ...student, generalComment: 'edit' }) })
    await act(async () => { await result.current.flushAttempt(student) })
    expect(save.mock.calls.map(call => call[2].expectedVersion)).toEqual(['v1', 'v2', 'v3'])
  })

  it('preserves conflicts for versions changed by another writer', async () => {
    save.mockResolvedValueOnce({ version: 'v2', answers: [] })
    const { result } = setup()
    await act(async () => { await result.current.flushAttempt(student) })
    save.mockRejectedValueOnce(new Error('GRADE_CONFLICT'))
    await act(async () => {
      await expect(result.current.flushAttempt({ ...student, version: 'external-version' })).rejects.toThrow('GRADE_CONFLICT')
    })
    expect(save.mock.calls[1][2].expectedVersion).toBe('external-version')
    expect(save).toHaveBeenCalledTimes(2)
  })
})
