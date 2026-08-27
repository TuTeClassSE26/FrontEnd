import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { assignmentPublicationApi } from '@/features/assignments/api/assignmentPublication.api'
import { assignmentQueryKeys } from '@/features/assignments/hooks/assignmentQueryKeys'
import { usePublishAssignment } from '@/features/assignments/hooks/teacher/usePublishAssignment'
import { removeTrackedAssignmentImportJob } from '@/features/assignments/services/assignmentImportJobStorage'

vi.mock('@/features/assignments/api/assignmentPublication.api', () => ({
  assignmentPublicationApi: { publish: vi.fn() },
}))

vi.mock('@/features/assignments/services/assignmentImportJobStorage', () => ({
  removeTrackedAssignmentImportJob: vi.fn(),
}))

const publish = vi.mocked(assignmentPublicationApi.publish)
const removeTrackedJob = vi.mocked(removeTrackedAssignmentImportJob)

describe('usePublishAssignment', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
    publish.mockReset()
    removeTrackedJob.mockReset()
  })

  it('invalidates teacher list using classId from publish response', async () => {
    publish.mockResolvedValueOnce({
      assignmentId: 'assignment-1',
      classId: 'class-from-be',
      sessionId: 'session-1',
      status: 'PUBLISHED',
    })
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    const { result } = renderHook(() => usePublishAssignment('job-1'), { wrapper })
    await result.current.mutateAsync()

    await waitFor(() => {
      expect(removeTrackedJob).toHaveBeenCalledWith('job-1')
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: assignmentQueryKeys.teacherList('class-from-be') })
    })
  })
})
