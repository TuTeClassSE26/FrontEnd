import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { assignmentPublicationApi } from '@/features/assignments/api/assignmentPublication.api'
import { assignmentQueryKeys } from '@/features/assignments/hooks/assignmentQueryKeys'
import { usePublishAssignment } from '@/features/assignments/hooks/teacher/usePublishAssignment'
import { removeTrackedAssignmentImportJob } from '@/features/assignments/services/assignmentImportJobStorage'
import { removeAssignmentPublicationDraft } from '@/features/assignments/services/assignmentPublicationDraftStorage'
import { scheduleQueryKeys } from '@/features/schedules'

vi.mock('@/features/assignments/api/assignmentPublication.api', () => ({
  assignmentPublicationApi: { publish: vi.fn() },
}))

vi.mock('@/features/assignments/services/assignmentImportJobStorage', () => ({
  removeTrackedAssignmentImportJob: vi.fn(),
}))

vi.mock('@/features/assignments/services/assignmentPublicationDraftStorage', () => ({
  removeAssignmentPublicationDraft: vi.fn(),
}))

const publish = vi.mocked(assignmentPublicationApi.publish)
const removeTrackedJob = vi.mocked(removeTrackedAssignmentImportJob)
const removePublicationDraft = vi.mocked(removeAssignmentPublicationDraft)

describe('usePublishAssignment', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } })
    publish.mockReset()
    removeTrackedJob.mockReset()
    removePublicationDraft.mockReset()
  })

  it('invalidates assignment lists and session detail using the publish response', async () => {
    publish.mockResolvedValueOnce({
      assignmentId: 'assignment-1',
      classId: 'class-from-be',
      sessionId: 'session-from-be',
      deadline: '2099-09-01T10:00:00Z',
      durationMinutes: null,
      status: 'PUBLISHED',
    })
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries')

    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )

    const { result } = renderHook(() => usePublishAssignment('job-1'), { wrapper })
    const input = { sessionId: 'session-from-request', deadline: '2099-09-01T10:00:00Z', durationMinutes: null }
    await result.current.mutateAsync(input)

    await waitFor(() => {
      expect(removeTrackedJob).toHaveBeenCalledWith('job-1')
      expect(removePublicationDraft).toHaveBeenCalledWith('job-1')
      expect(publish).toHaveBeenCalledWith('job-1', input)
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: assignmentQueryKeys.teacherList('class-from-be') })
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: assignmentQueryKeys.teacherImportDrafts('class-from-be') })
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: scheduleQueryKeys.sessionDetail('session-from-be') })
    })
  })
})
