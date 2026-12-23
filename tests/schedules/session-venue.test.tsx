import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { SessionVenueFields } from '@/features/schedules/components/SessionVenueFields'
import { buildSessionDetailViewModel } from '@/features/schedules/services/sessionDetailMapper'
import type { ScheduleSessionDetailDto } from '@/features/schedules/types/schedule.types'
import {
  venueErrors,
  venueModeOf,
  venuePayload,
  venueValueOf,
  type SessionVenueErrors,
  type SessionVenueValue,
} from '@/features/schedules/utils/sessionVenue.utils'

describe('session venue rules', () => {
  it('derives the mode from the stored address and link', () => {
    expect(venueModeOf('12 Nguyễn Huệ', null)).toBe('offline')
    expect(venueModeOf(null, 'https://meet.google.com/abc')).toBe('online')
    expect(venueModeOf('Phòng 101', 'https://meet.google.com/abc')).toBe('hybrid')
    expect(venueModeOf(null, null)).toBe('offline')
  })

  it('treats the old "Online" location label as an online session without an address', () => {
    expect(venueValueOf('Online', null)).toEqual({ mode: 'online', location: '', meetingLink: '' })
    expect(venueValueOf('online', 'https://zoom.us/j/1')).toEqual({ mode: 'online', location: '', meetingLink: 'https://zoom.us/j/1' })
  })

  it('requires the address, the link or both depending on the mode', () => {
    const empty = { location: ' ', meetingLink: '' }
    expect(venueErrors({ mode: 'offline', ...empty })).toEqual({ location: 'Vui lòng nhập địa chỉ hoặc phòng học.' })
    expect(venueErrors({ mode: 'online', ...empty })).toEqual({ meetingLink: 'Vui lòng nhập link buổi học online.' })
    expect(Object.keys(venueErrors({ mode: 'hybrid', ...empty }))).toEqual(['location', 'meetingLink'])
    expect(venueErrors({ mode: 'online', location: '', meetingLink: 'meet.google.com/abc' }).meetingLink)
      .toBe('Link buổi học phải bắt đầu bằng http:// hoặc https://')
    expect(venueErrors({ mode: 'hybrid', location: 'Phòng 101', meetingLink: 'https://meet.google.com/abc' })).toEqual({})
  })

  it('sends only the fields the mode uses', () => {
    const value = { location: ' Phòng 101 ', meetingLink: ' https://meet.google.com/abc ' }
    expect(venuePayload({ mode: 'offline', ...value })).toEqual({ location: 'Phòng 101', meetingLink: null })
    expect(venuePayload({ mode: 'online', ...value })).toEqual({ location: null, meetingLink: 'https://meet.google.com/abc' })
    expect(venuePayload({ mode: 'hybrid', ...value })).toEqual({ location: 'Phòng 101', meetingLink: 'https://meet.google.com/abc' })
  })
})

function chooseMode(label: string) {
  fireEvent.mouseDown(screen.getByRole('combobox'))
  const option = Array.from(document.querySelectorAll<HTMLElement>('.ant-select-item-option'))
    .find(item => item.textContent?.trim() === label)
  if (!option) throw new Error(`Không thấy lựa chọn ${label}`)
  fireEvent.click(option)
}

function VenueHarness({ errors }: { errors?: SessionVenueErrors }) {
  const [value, setValue] = useState<SessionVenueValue>({ mode: 'offline', location: '', meetingLink: '' })
  return (
    <>
      <SessionVenueFields idPrefix="test" value={value} onChange={setValue} errors={errors} />
      <output data-testid="payload">{JSON.stringify(venuePayload(value))}</output>
    </>
  )
}

describe('session venue fields', () => {
  it('shows the inputs that belong to the mode picked from the dropdown', () => {
    render(<VenueHarness />)

    expect(screen.getByRole('combobox')).toHaveAttribute('aria-labelledby', 'test-venue-mode')
    expect(screen.getByText('Trực tiếp')).toBeInTheDocument()

    expect(screen.getByLabelText('Địa chỉ / phòng học')).toBeInTheDocument()
    expect(screen.queryByLabelText('Link buổi học')).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Địa chỉ / phòng học'), { target: { value: 'Phòng 101' } })
    chooseMode('Online')
    expect(screen.queryByLabelText('Địa chỉ / phòng học')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Link buổi học'), { target: { value: 'https://meet.google.com/abc' } })
    expect(screen.getByTestId('payload')).toHaveTextContent('{"location":null,"meetingLink":"https://meet.google.com/abc"}')

    chooseMode('Kết hợp')
    expect(screen.getByLabelText('Địa chỉ / phòng học')).toHaveValue('Phòng 101')
    expect(screen.getByTestId('payload')).toHaveTextContent('{"location":"Phòng 101","meetingLink":"https://meet.google.com/abc"}')
  })

  it('shows field errors under the inputs', () => {
    render(<VenueHarness errors={{ location: 'Vui lòng nhập địa chỉ hoặc phòng học.' }} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Vui lòng nhập địa chỉ hoặc phòng học.')
    expect(screen.getByLabelText('Địa chỉ / phòng học')).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('session detail venue label', () => {
  const base = {
    sessionId: 's-1',
    classId: 'c-1',
    className: 'Toán 9A',
    subjectName: 'Toán',
    startDateTime: '2026-12-10T09:00:00Z',
    endDateTime: '2026-12-10T10:30:00Z',
    status: 'Scheduled',
  } as unknown as ScheduleSessionDetailDto

  it('labels offline, online and hybrid sessions', () => {
    const offline = buildSessionDetailViewModel({ ...base, location: 'Phòng 101', meetingLink: null }, true)
    expect(offline.formatLabel).toBe('Hình thức: Trực tiếp')
    expect(offline.formatDetail).toBe('Phòng 101')

    const online = buildSessionDetailViewModel({ ...base, location: null, meetingLink: 'https://meet.google.com/abc' }, true)
    expect(online.formatLabel).toBe('Hình thức: Online')
    expect(online.formatDetailLink).toBe('https://meet.google.com/abc')

    const hybrid = buildSessionDetailViewModel({ ...base, location: 'Phòng 101', meetingLink: 'https://meet.google.com/abc' }, true)
    expect(hybrid.formatLabel).toBe('Hình thức: Kết hợp')
    expect(hybrid.formatDetail).toBe('Phòng 101')
    expect(hybrid.formatMeetingLink).toBe('https://meet.google.com/abc')
  })
})
