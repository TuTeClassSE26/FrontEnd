import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useScheduleCalendar } from '@/features/schedules'
import { useAssignmentPublicationSettings } from '@/features/assignments/hooks/teacher/useAssignmentPublicationSettings'
import {
  getAssignmentPublicationDraft,
  removeAssignmentPublicationDraft,
} from '@/features/assignments/services/assignmentPublicationDraftStorage'
import { getAvailablePublicationSessions, validateAssignmentPublicationDraft } from '@/features/assignments/utils/assignmentPublicationValidation'
import type { ScheduleSessionDto } from '@/features/schedules'

vi.mock('@/features/schedules', () => ({ useScheduleCalendar: vi.fn() }))

const useCalendar = vi.mocked(useScheduleCalendar)
const sessions: ScheduleSessionDto[] = [
  { sessionId: 'scheduled-later', classId: 'class-1', className: '9A', subjectName: 'Toán', startDateTime: '2099-09-02T08:00:00Z', endDateTime: '2099-09-02T09:30:00Z', isOnline: false, status: 'Scheduled' },
  { sessionId: 'scheduled-first', classId: 'class-1', className: '9A', subjectName: 'Toán', startDateTime: '2099-09-01T08:00:00Z', endDateTime: '2099-09-01T09:30:00Z', isOnline: false, status: 'Scheduled' },
  { sessionId: 'completed', classId: 'class-1', className: '9A', startDateTime: '2099-09-03T08:00:00Z', endDateTime: '2099-09-03T09:30:00Z', isOnline: false, status: 'Completed' },
  { sessionId: 'cancelled', classId: 'class-1', className: '9A', startDateTime: '2099-09-04T08:00:00Z', endDateTime: '2099-09-04T09:30:00Z', isOnline: false, status: 'Cancelled' },
  { sessionId: 'other-class', classId: 'class-2', className: '9B', startDateTime: '2099-09-01T08:00:00Z', endDateTime: '2099-09-01T09:30:00Z', isOnline: false, status: 'Scheduled' },
]

describe('assignment publication settings', () => {
  beforeEach(() => {
    useCalendar.mockReset()
    useCalendar.mockReturnValue({ data: { sessions }, isLoading: false, isError: false, error: null } as ReturnType<typeof useScheduleCalendar>)
  })

  it('keeps only future Scheduled sessions of the selected class and validates settings', () => {
    const available = getAvailablePublicationSessions(sessions, 'class-1', Date.parse('2099-08-31T00:00:00Z'))
    expect(available.map((session) => session.sessionId)).toEqual(['scheduled-first', 'scheduled-later'])
    expect(validateAssignmentPublicationDraft({ sessionId: 'scheduled-first', deadline: '2099-09-01T10:00:00Z', durationMinutes: null }, available, Date.parse('2099-08-31T00:00:00Z'))).toEqual({})
    expect(validateAssignmentPublicationDraft({ sessionId: '', deadline: null, durationMinutes: 1.5 }, available)).toEqual(expect.objectContaining({ sessionId: expect.any(String), deadline: expect.any(String), durationMinutes: expect.any(String) }))
  })

  it('defaults deadline to the selected session end, keeps AI duration and persists changes', async () => {
    const options = { jobId: 'job-1', classId: 'class-1', initialSessionId: 'scheduled-first', initialDurationMinutes: 45 }
    const { result, unmount } = renderHook(() => useAssignmentPublicationSettings(options))

    await waitFor(() => expect(result.current.draft.deadline).toBe('2099-09-01T09:30:00Z'))
    expect(result.current.draft.durationMinutes).toBe(45)
    act(() => {
      result.current.selectSession('scheduled-later')
      result.current.setDurationMinutes(null)
    })
    await waitFor(() => expect(getAssignmentPublicationDraft('job-1')).toEqual({
      sessionId: 'scheduled-later', deadline: '2099-09-02T09:30:00Z', durationMinutes: null,
    }))

    unmount()
    const restored = renderHook(() => useAssignmentPublicationSettings(options))
    expect(restored.result.current.draft.sessionId).toBe('scheduled-later')
    expect(restored.result.current.draft.durationMinutes).toBeNull()
    removeAssignmentPublicationDraft('job-1')
  })
})
