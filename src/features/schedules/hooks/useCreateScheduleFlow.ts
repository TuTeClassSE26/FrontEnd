import { useCreateScheduleMutation } from '@/features/schedules/hooks/useSchedules'
import type {
  CreateDailyScheduleDto,
  CreateScheduleInputDto,
  ScheduleSessionDto,
} from '@/features/schedules/types/schedule.types'
import { getEarliestDateFromSelectedDays } from '@/features/schedules/utils/scheduleDateTime.utils'
import { getScheduleApiErrorMessage } from '@/features/schedules/utils/scheduleError.utils'
import {
  getExistingSessionDay,
  getExistingSessionMinutes,
} from '@/features/schedules/utils/sessionOverlap.utils'
import {
  firstVenueError,
  venueErrors,
  venuePayload,
  type SessionVenueValue,
} from '@/features/schedules/utils/sessionVenue.utils'
import { message } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useEffect, useMemo, useRef, useState } from 'react'
import type {
  CreateSchedulePanelProps,
  TimeSlotItem,
} from '../types/createSchedule.types'

const dayOfWeekMap: Record<number, string> = {
  1: 'T2',
  2: 'T3',
  3: 'T4',
  4: 'T5',
  5: 'T6',
  6: 'T7',
  0: 'CN',
}

const dayOfWeekFullMap: Record<number, string> = {
  1: 'Thứ 2',
  2: 'Thứ 3',
  3: 'Thứ 4',
  4: 'Thứ 5',
  5: 'Thứ 6',
  6: 'Thứ 7',
  0: 'Chủ nhật',
}

function getWeekMonday(d: Dayjs): Dayjs {
  const day = d.day()
  const diff = day === 0 ? -6 : 1 - day
  return d.add(diff, 'day').startOf('day')
}

export function useCreateScheduleFlow({
  open,
  onClose,
  classes,
  existingSessions = [],
  defaultClassId,
  defaultStartDate,
  initialDateIso,
  initialHour,
  addedGridCell,
  onDraftSessionsChange,
}: CreateSchedulePanelProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    defaultClassId || classes[0]?.classId || '',
  )
  const [selectedDays, setSelectedDays] = useState<number[]>([])
  const selectedDaysRef = useRef<number[]>(selectedDays)
  selectedDaysRef.current = selectedDays
  const [timeSlotsByDay, setTimeSlotsByDay] = useState<
    Record<number, TimeSlotItem[]>
  >({})

  const [isRecurring, setIsRecurring] = useState<boolean>(false) // False = Không lặp lại (Image 4), True = Lặp lại (Image 3)
  const [startDate, setStartDate] = useState<Dayjs>(
    defaultStartDate ? dayjs(defaultStartDate) : dayjs(),
  )
  const [repeatUntilType, setRepeatUntilType] = useState<
    'Occurrences' | 'UntilDate'
  >('Occurrences')
  const [occurrences, setOccurrences] = useState<number>(1)
  const [endDate, setEndDate] = useState<Dayjs | null>(dayjs().add(1, 'month'))
  const [venue, setVenue] = useState<SessionVenueValue>({ mode: 'offline', location: '', meetingLink: '' })
  // Errors show only after a save attempt, so an empty form does not start out red.
  const [showVenueErrors, setShowVenueErrors] = useState(false)
  const venueFieldErrors = useMemo(() => venueErrors(venue), [venue])
  const venueValues = useMemo(() => venuePayload(venue), [venue])

  const createMutation = useCreateScheduleMutation()

  // Reset and sync date when panel opens or initial props change
  useEffect(() => {
    if (!open) {
      onDraftSessionsChange?.([])
      return
    }

    const baseDate = initialDateIso
      ? dayjs(initialDateIso)
      : defaultStartDate
        ? dayjs(defaultStartDate)
        : dayjs()

    setStartDate(baseDate)

    // Only create default initial slot if addedGridCell or initialDateIso is provided
    if (!addedGridCell) {
      if (initialDateIso && initialHour !== undefined) {
        const dayVal = baseDate.day()
        setSelectedDays([dayVal])
        const startH = initialHour
        const endH = startH + 1
        const startStr = `${String(startH).padStart(2, '0')}:00`
        const endStr = `${String(endH).padStart(2, '0')}:00`

        setTimeSlotsByDay({
          [dayVal]: [
            {
              id: `${dayVal}-${Date.now()}`,
              startTime: dayjs(startStr, 'HH:mm'),
              endTime: dayjs(endStr, 'HH:mm'),
            },
          ],
        })
      } else {
        setSelectedDays([])
        setTimeSlotsByDay({})
      }
    }
  }, [
    open,
    defaultStartDate,
    initialDateIso,
    initialHour,
    addedGridCell,
    onDraftSessionsChange,
  ])

  // Handle cell clicks from grid with smart deduplication & start time update
  useEffect(() => {
    if (!open || !addedGridCell) return

    const targetDate = dayjs(addedGridCell.dateIso)
    const dayVal = targetDate.day()

    const currentDays = selectedDaysRef.current
    const nextDays = currentDays.includes(dayVal)
      ? currentDays
      : [...currentDays, dayVal]
    setSelectedDays(nextDays)
    // "Ngày học" is the earliest of the selected days, not the last one clicked.
    setStartDate(getEarliestDateFromSelectedDays(nextDays, getWeekMonday(targetDate)))

    const startStr = `${String(addedGridCell.startHour).padStart(2, '0')}:${String(addedGridCell.startMinute).padStart(2, '0')}`
    const endStr = `${String(addedGridCell.endHour).padStart(2, '0')}:${String(addedGridCell.endMinute).padStart(2, '0')}`

    setTimeSlotsByDay((prev) => {
      const existing = prev[dayVal] || []

      // Check if a slot with the exact same startTime already exists
      const existingIndex = existing.findIndex(
        (slot) => slot.startTime?.format('HH:mm') === startStr,
      )

      if (existingIndex >= 0) {
        const updated = [...existing]
        updated[existingIndex] = {
          ...updated[existingIndex],
          endTime: dayjs(endStr, 'HH:mm'),
        }
        return {
          ...prev,
          [dayVal]: updated,
        }
      }

      const newSlot: TimeSlotItem = {
        id: `${dayVal}-${Date.now()}-${Math.random()}`,
        startTime: dayjs(startStr, 'HH:mm'),
        endTime: dayjs(endStr, 'HH:mm'),
      }

      return {
        ...prev,
        [dayVal]: [...existing, newSlot],
      }
    })
  }, [addedGridCell, open])

  // Emit draft sessions for ghost card rendering on grid
  useEffect(() => {
    if (!open) {
      onDraftSessionsChange?.([])
      return
    }

    const selectedClassObj =
      classes.find((c) => c.classId === selectedClassId) || classes[0]
    const classNameStr = selectedClassObj?.className || 'Lớp học'

    const drafts: ScheduleSessionDto[] = []
    const baseWeekMonday = getWeekMonday(startDate)

    // Calculate max weeks to generate for draft preview
    let maxWeeks = 1
    if (isRecurring) {
      if (repeatUntilType === 'Occurrences' && occurrences) {
        maxWeeks = Math.min(occurrences, 20)
      } else if (repeatUntilType === 'UntilDate' && endDate) {
        const diffWeeks = endDate.diff(baseWeekMonday, 'week') + 1
        maxWeeks = Math.max(1, Math.min(diffWeeks, 20))
      } else {
        maxWeeks = 4
      }
    }

    for (let w = 0; w < maxWeeks; w += 1) {
      const currentWeekMonday = baseWeekMonday.add(w, 'week')

      selectedDays.forEach((dayVal) => {
        const slots = timeSlotsByDay[dayVal] || []
        const diffDays = dayVal === 0 ? 6 : dayVal - 1
        const slotDate = currentWeekMonday.add(diffDays, 'day')

        if (
          isRecurring &&
          repeatUntilType === 'UntilDate' &&
          endDate &&
          slotDate.isAfter(endDate, 'day')
        ) {
          return
        }

        const dateIsoStr = slotDate.format('YYYY-MM-DD')

        slots.forEach((slot, index) => {
          if (!slot.startTime || !slot.endTime) return
          const startStr = `${dateIsoStr}T${slot.startTime.format('HH:mm:00')}`
          const endStr = `${dateIsoStr}T${slot.endTime.format('HH:mm:00')}`

          if (dayjs(startStr).isBefore(dayjs(), 'minute')) {
            return
          }

          drafts.push({
            sessionId: `draft-${dayVal}-${w}-${index}-${dateIsoStr}`,
            classId: selectedClassId,
            className: isRecurring ? `${classNameStr} (Lặp)` : classNameStr,
            subjectName: '',
            startDateTime: startStr,
            endDateTime: endStr,
            status: 'Scheduled',
            isOnline: Boolean(venueValues.meetingLink),
            location: venueValues.location ?? undefined,
          })
        })
      })
    }

    onDraftSessionsChange?.(drafts)
  }, [
    open,
    selectedClassId,
    selectedDays,
    timeSlotsByDay,
    startDate,
    isRecurring,
    repeatUntilType,
    occurrences,
    endDate,
    classes,
    venueValues,
    onDraftSessionsChange,
  ])

  const toggleDaySelection = (dayVal: number) => {
    const isRemoving = selectedDays.includes(dayVal)
    const nextDays = isRemoving
      ? selectedDays.filter((d) => d !== dayVal)
      : [...selectedDays, dayVal]

    setSelectedDays(nextDays)

    // Auto-sync startDate to match the earliest selected day in the week
    if (nextDays.length > 0) {
      const baseMonday = getWeekMonday(startDate)
      const earliestDate = getEarliestDateFromSelectedDays(nextDays, baseMonday)
      setStartDate(earliestDate)
    }

    setTimeSlotsByDay((prev) => {
      if (isRemoving) {
        const next = { ...prev }
        delete next[dayVal]
        return next
      }
      return {
        ...prev,
        [dayVal]: prev[dayVal] || [],
      }
    })
  }

  const addTimeSlot = (dayVal: number) => {
    const existing = timeSlotsByDay[dayVal] || []
    let defaultStart: Dayjs | null = null
    let defaultEnd: Dayjs | null = null

    if (existing.length > 0) {
      const validEndTimes = existing
        .map((s) => s.endTime)
        .filter((t): t is Dayjs => Boolean(t))
        .sort(
          (a, b) => a.hour() * 60 + a.minute() - (b.hour() * 60 + b.minute()),
        )

      if (validEndTimes.length > 0) {
        const lastEnd = validEndTimes[validEndTimes.length - 1]
        defaultStart = lastEnd
        defaultEnd = lastEnd.add(90, 'minute')
      }
    }

    const newSlot: TimeSlotItem = {
      id: `${dayVal}-${Date.now()}`,
      startTime: defaultStart,
      endTime: defaultEnd,
    }

    setTimeSlotsByDay((prev) => ({
      ...prev,
      [dayVal]: [...(prev[dayVal] || []), newSlot],
    }))
  }

  const removeTimeSlot = (dayVal: number, slotId: string) => {
    setTimeSlotsByDay((prev) => {
      const current = prev[dayVal] || []
      return {
        ...prev,
        [dayVal]: current.filter((s) => s.id !== slotId),
      }
    })
  }

  const updateTimeSlot = (
    dayVal: number,
    slotId: string,
    field: 'startTime' | 'endTime',
    value: Dayjs | null,
  ) => {
    setTimeSlotsByDay((prev) => {
      const current = prev[dayVal] || []
      const currentSlot = current.find((slot) => slot.id === slotId)
      if (!currentSlot) return prev

      const candidate = { ...currentSlot, [field]: value }

      if (candidate.startTime) {
        const diffDays = dayVal === 0 ? 6 : dayVal - 1
        const baseWeekMonday = getWeekMonday(startDate)
        const slotDate = baseWeekMonday.add(diffDays, 'day')
        const slotStartDateTime = dayjs(
          `${slotDate.format('YYYY-MM-DD')} ${candidate.startTime.format('HH:mm')}`,
          'YYYY-MM-DD HH:mm',
        )

        if (slotStartDateTime.isBefore(dayjs(), 'minute')) {
          message.warning(
            `Khung giờ ${candidate.startTime.format('HH:mm')} ngày ${slotDate.format('DD/MM/YYYY')} đã qua trong quá khứ.`,
          )
          return prev
        }
      }

      if (candidate.startTime && candidate.endTime) {
        const candidateStart =
          candidate.startTime.hour() * 60 + candidate.startTime.minute()
        const candidateEnd =
          candidate.endTime.hour() * 60 + candidate.endTime.minute()

        if (candidateEnd <= candidateStart) {
          message.warning('Giờ kết thúc phải sau giờ bắt đầu.')
        }

        const existingConflict = existingSessions.find((session) => {
          if (getExistingSessionDay(session) !== dayVal) return false
          const existingTime = getExistingSessionMinutes(session)
          return (
            Math.max(candidateStart, existingTime.start) <
            Math.min(candidateEnd, existingTime.end)
          )
        })

        if (existingConflict) {
          message.warning(
            `Khung giờ này trùng với lớp ${existingConflict.className} (${getExistingSessionMinutes(existingConflict).label}).`,
          )
          return prev
        }

        const draftConflict = current.find((slot) => {
          if (slot.id === slotId || !slot.startTime || !slot.endTime)
            return false
          const slotStart = slot.startTime.hour() * 60 + slot.startTime.minute()
          const slotEnd = slot.endTime.hour() * 60 + slot.endTime.minute()
          return (
            Math.max(candidateStart, slotStart) <
            Math.min(candidateEnd, slotEnd)
          )
        })

        if (draftConflict && draftConflict.startTime && draftConflict.endTime) {
          const originalStartTimeStr = candidate.startTime.format('HH:mm')
          const durationMins =
            candidateEnd - candidateStart > 0
              ? candidateEnd - candidateStart
              : 120
          const adjustedStart = draftConflict.endTime
          const adjustedEnd = draftConflict.endTime.add(durationMins, 'minute')

          candidate.startTime = adjustedStart
          candidate.endTime = adjustedEnd

          message.info(
            `Khung giờ ${originalStartTimeStr} bị trùng với khung giờ ${draftConflict.startTime.format('HH:mm')}-${draftConflict.endTime.format('HH:mm')}. Hệ thống đã tự động điều chỉnh giờ bắt đầu sang ${adjustedStart.format('HH:mm')}.`,
          )
        }
      }

      return {
        ...prev,
        [dayVal]: current.map((slot) =>
          slot.id === slotId ? candidate : slot,
        ),
      }
    })
  }

  // Overlap validation helper
  const checkOverlap = (): boolean => {
    const baseWeekMonday = getWeekMonday(startDate)
    const now = dayjs()

    for (const day of selectedDays) {
      const slots = timeSlotsByDay[day] || []

      if (slots.length === 0) {
        message.error(
          `Vui lòng thêm ít nhất 1 khung giờ cho ${dayOfWeekFullMap[day]}.`,
        )
        return true
      }

      const diffDays = day === 0 ? 6 : day - 1
      const targetDate = baseWeekMonday.add(diffDays, 'day')

      for (let i = 0; i < slots.length; i += 1) {
        const s1 = slots[i]

        if (!s1.startTime || !s1.endTime) {
          message.error(
            `Vui lòng chọn đầy đủ giờ bắt đầu và giờ kết thúc cho ${dayOfWeekFullMap[day]}.`,
          )
          return true
        }

        const slotStartDateTime = dayjs(
          `${targetDate.format('YYYY-MM-DD')} ${s1.startTime.format('HH:mm')}`,
          'YYYY-MM-DD HH:mm',
        )

        if (slotStartDateTime.isBefore(now, 'minute')) {
          message.warning(
            `Khung giờ ${s1.startTime.format('HH:mm')} ngày ${targetDate.format('DD/MM/YYYY')} đã qua trong quá khứ. Vui lòng chọn thời gian tương lai.`,
          )
          return true
        }

        const s1Start = s1.startTime.hour() * 60 + s1.startTime.minute()
        const s1End = s1.endTime.hour() * 60 + s1.endTime.minute()

        if (s1End <= s1Start) {
          message.error(
            `Khung giờ học trên ${dayOfWeekFullMap[day]} không hợp lệ (Giờ kết thúc phải sau giờ bắt đầu).`,
          )
          return true
        }

        const conflictingSession = existingSessions.find((session) => {
          const sessionStart = dayjs(session.startDateTime)
          const sessionEnd = dayjs(session.endDateTime)
          if (
            !sessionStart.isValid() ||
            !sessionEnd.isValid() ||
            getExistingSessionDay(session) !== day
          ) {
            return false
          }

          const existingTime = getExistingSessionMinutes(session)
          return (
            Math.max(s1Start, existingTime.start) <
            Math.min(s1End, existingTime.end)
          )
        })

        if (conflictingSession) {
          message.error(
            `${dayOfWeekFullMap[day]} ${s1.startTime.format('HH:mm')}-${s1.endTime.format('HH:mm')} trùng với lớp ${conflictingSession.className} (${getExistingSessionMinutes(conflictingSession).label}).`,
          )
          return true
        }

        for (let j = i + 1; j < slots.length; j += 1) {
          const s2 = slots[j]
          if (!s2.startTime || !s2.endTime) continue
          const s2Start = s2.startTime.hour() * 60 + s2.startTime.minute()
          const s2End = s2.endTime.hour() * 60 + s2.endTime.minute()

          if (Math.max(s1Start, s2Start) < Math.min(s1End, s2End)) {
            message.error(
              `Khung giờ học trên ${dayOfWeekFullMap[day]} bị trùng lặp (${s1.startTime.format('HH:mm')}-${s1.endTime.format('HH:mm')} và ${s2.startTime.format('HH:mm')}-${s2.endTime.format('HH:mm')}). Vui lòng kiểm tra lại.`,
            )
            return true
          }
        }
      }
    }
    return false
  }

  const handleSubmit = async () => {
    if (!selectedClassId) {
      message.error('Vui lòng chọn lớp học')
      return
    }

    if (selectedDays.length === 0) {
      message.error('Vui lòng chọn ít nhất 1 ngày học trong tuần')
      return
    }

    if (checkOverlap()) {
      return
    }

    const venueError = firstVenueError(venueFieldErrors)
    if (venueError) {
      setShowVenueErrors(true)
      message.error(venueError)
      return
    }

    if (isRecurring && repeatUntilType === 'Occurrences') {
      if (!occurrences || occurrences < 1 || occurrences > 50) {
        message.error('Số buổi lặp lại phải từ 1 đến 50 buổi')
        return
      }
    }

    if (isRecurring && repeatUntilType === 'UntilDate' && endDate) {
      if (endDate.diff(startDate, 'month') > 6) {
        message.error(
          'Ngày kết thúc lặp lại không vượt quá 6 tháng từ ngày bắt đầu',
        )
        return
      }
    }

    const dailySchedules: CreateDailyScheduleDto[] = selectedDays.map(
      (day) => ({
        dayOfWeek: day,
        timeSlots: (timeSlotsByDay[day] || [])
          .filter(
            (s): s is TimeSlotItem & { startTime: Dayjs; endTime: Dayjs } =>
              Boolean(s.startTime && s.endTime),
          )
          .map((s) => ({
            startTime: s.startTime.format('HH:mm'),
            endTime: s.endTime.format('HH:mm'),
          })),
      }),
    )

    const payload: CreateScheduleInputDto = {
      classId: selectedClassId,
      isRecurring,
      startDate: startDate.startOf('day').toISOString(),
      ...venueValues,
      dailySchedules,
    }

    if (isRecurring) {
      payload.repeatType = repeatUntilType
      if (repeatUntilType === 'Occurrences') {
        payload.occurrences = occurrences
      } else if (endDate) {
        payload.endDate = endDate.endOf('day').toISOString()
      }
    }

    try {
      await createMutation.mutateAsync(payload)
      message.success('Tạo lịch học thành công!')
      onClose()
    } catch (err: unknown) {
      message.error(
        getScheduleApiErrorMessage(
          err,
          'Không thể tạo lịch học. Vui lòng kiểm tra lại.',
        ),
      )
    }
  }

  // Summary note text calculation for recurring mode
  const recurringSummaryNote = useMemo(() => {
    if (!isRecurring) return ''
    const dayNames = selectedDays.map((d) => dayOfWeekMap[d]).join(', ')
    const countStr =
      repeatUntilType === 'Occurrences'
        ? `${occurrences} buổi`
        : `đến ngày ${endDate ? endDate.format('DD/MM/YYYY') : ''}`
    return `Lịch sẽ lặp ${countStr} vào ${dayNames}, bắt đầu từ ${startDate.format('DD/MM/YYYY')}`
  }, [
    isRecurring,
    selectedDays,
    repeatUntilType,
    occurrences,
    endDate,
    startDate,
  ])

  return {
    dayOfWeekMap,
    dayOfWeekFullMap,
    selectedClassId,
    setSelectedClassId,
    selectedDays,
    timeSlotsByDay,
    isRecurring,
    setIsRecurring,
    startDate,
    setStartDate,
    repeatUntilType,
    setRepeatUntilType,
    occurrences,
    setOccurrences,
    endDate,
    setEndDate,
    venue,
    setVenue,
    venueErrors: showVenueErrors ? venueFieldErrors : undefined,
    createMutation,
    toggleDaySelection,
    addTimeSlot,
    removeTimeSlot,
    updateTimeSlot,
    handleSubmit,
    recurringSummaryNote,
  }
}
