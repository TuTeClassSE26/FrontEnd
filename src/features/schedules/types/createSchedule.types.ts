import type { Dayjs } from 'dayjs'
import type { MyScheduleClassDto, ScheduleSessionDto } from './schedule.types'

export interface TimeSlotItem {
  id: string
  startTime: Dayjs | null
  endTime: Dayjs | null
}
export interface AddedGridCellEvent {
  dateIso: string
  startHour: number
  startMinute: number
  endHour: number
  endMinute: number
  timestamp: number
}
export interface CreateSchedulePanelProps {
  open: boolean
  onClose: () => void
  classes: MyScheduleClassDto[]
  existingSessions?: ScheduleSessionDto[]
  defaultClassId?: string
  defaultStartDate?: Dayjs | string
  initialDateIso?: string
  initialHour?: number
  addedGridCell?: AddedGridCellEvent | null
  onDraftSessionsChange?: (draftSessions: ScheduleSessionDto[]) => void
}
