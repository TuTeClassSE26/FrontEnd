import { beforeEach, describe, expect, it, vi } from 'vitest'
import { schedulesApi } from '@/features/schedules/api/schedules.api'
import { scheduleQueryKeys } from '@/features/schedules/hooks/scheduleQueryKeys'
import { apiClient } from '@/services/api/apiClient'

vi.mock('@/services/api/apiClient', () => ({ apiClient: { get: vi.fn() } }))

const get = vi.mocked(apiClient.get)

describe('schedules calendar query', () => {
  beforeEach(() => get.mockReset())

  it('uses a distinct key and request URL for the selected class', async () => {
    get.mockResolvedValueOnce({ data: { sessions: [] } })

    await schedulesApi.getCalendar({
      startDate: '2026-08-24T00:00:00.000Z',
      endDate: '2026-08-30T23:59:59.999Z',
      classId: 'class a',
    })

    expect(scheduleQueryKeys.calendar('start', 'end', 'class-a')).not.toEqual(
      scheduleQueryKeys.calendar('start', 'end', 'class-b'),
    )
    expect(get).toHaveBeenCalledWith(
      '/api/schedules/calendar?startDate=2026-08-24T00%3A00%3A00.000Z&endDate=2026-08-30T23%3A59%3A59.999Z&classId=class+a',
    )
  })
})
