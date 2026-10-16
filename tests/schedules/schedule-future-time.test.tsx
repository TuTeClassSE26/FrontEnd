import { fireEvent, render, screen } from '@testing-library/react'
import dayjs from 'dayjs'
import { describe, expect, it, vi } from 'vitest'
import { ScheduleGrid } from '@/features/schedules/components/calendar/ScheduleGrid'
import {
  canFitScheduleToday,
  getNextFutureScheduleSlot,
  isFutureScheduleStart,
} from '@/features/schedules/utils/scheduleFutureTime.utils'
import type { ScheduleSessionDto } from '@/features/schedules/types/schedule.types'

describe('future schedule time rules', () => {
  it('uses the next strict 15-minute slot and rejects 07:00 at 23:00 today', () => {
    const now = dayjs('2026-08-24T23:00:00')

    expect(getNextFutureScheduleSlot(now).format('YYYY-MM-DD HH:mm')).toBe('2026-08-24 23:15')
    expect(isFutureScheduleStart(now, dayjs('07:00', 'HH:mm'), now)).toBe(false)
    expect(canFitScheduleToday(now, 90)).toBe(false)
  })

  it('rounds a non-boundary time up to the next available slot', () => {
    const now = dayjs('2026-08-24T10:07:31')

    expect(getNextFutureScheduleSlot(now).format('HH:mm:ss')).toBe('10:15:00')
    expect(isFutureScheduleStart(now, dayjs('10:00', 'HH:mm'), now)).toBe(false)
    expect(isFutureScheduleStart(now, dayjs('10:15', 'HH:mm'), now)).toBe(true)
  })

  it('does not dispatch a calendar move for a past slot', () => {
    const yesterday = dayjs().subtract(1, 'day').startOf('day')
    const onMoveSlotClick = vi.fn()
    const session: ScheduleSessionDto = {
      sessionId: 'session-1',
      classId: 'class-1',
      className: 'Lớp Toán',
      startDateTime: yesterday.hour(9).toISOString(),
      endDateTime: yesterday.hour(10).minute(30).toISOString(),
      isOnline: false,
      status: 'Scheduled',
    }

    render(
      <ScheduleGrid
        currentWeekDays={[{
          date: yesterday.toDate(),
          dayName: 'Hôm qua',
          dayNumber: yesterday.date(),
          isToday: false,
          dateIso: yesterday.format('YYYY-MM-DD'),
        }]}
        sessions={[session]}
        onSelectSession={vi.fn()}
        isTeacher
        isMoveMode
        onMoveSlotClick={onMoveSlotClick}
      />
    )

    const pastSlot = screen.getByRole('button', { name: /Dời lịch đến Hôm qua lúc 7:00/i })
    expect(pastSlot).toBeDisabled()
    fireEvent.click(pastSlot)
    expect(onMoveSlotClick).not.toHaveBeenCalled()
  })
})
