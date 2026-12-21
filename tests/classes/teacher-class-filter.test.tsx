import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useTeacherClassFilter } from '@/features/classes'
import { useTeacherClasses } from '@/features/classes/hooks/useTeacherClasses'

vi.mock('@/features/classes/hooks/useTeacherClasses', () => ({
  useTeacherClasses: vi.fn(),
}))

const useTeacherClassesMock = vi.mocked(useTeacherClasses)

describe('useTeacherClassFilter', () => {
  beforeEach(() => {
    useTeacherClassesMock.mockReturnValue({
      data: [],
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof useTeacherClasses>)
  })

  it('starts at Active, then cycles Completed, Cancelled, All and back to Active', () => {
    const { result } = renderHook(() => useTeacherClassFilter())

    expect(result.current.status).toBe('Active')
    expect(useTeacherClassesMock).toHaveBeenLastCalledWith('Active')
    act(() => result.current.cycleStatus())
    expect(result.current.status).toBe('Completed')
    act(() => result.current.cycleStatus())
    expect(result.current.status).toBe('Cancelled')
    expect(useTeacherClassesMock).toHaveBeenLastCalledWith('Cancelled')
    act(() => result.current.cycleStatus())
    expect(result.current.status).toBe('All')
    expect(useTeacherClassesMock).toHaveBeenLastCalledWith('All')
    act(() => result.current.cycleStatus())
    expect(result.current.status).toBe('Active')
  })
})
