import type { TeacherClassTone } from '@/features/classes/types/class.types';

export interface MyScheduleClassDto {
  classId: string;
  className: string;
  subjectName?: string | null;
  isFocused?: boolean;
  studentCount?: number;
  imageUrl?: string | null;
  tone?: TeacherClassTone;
}

export interface ScheduleSessionDto {
  sessionId: string;
  classId: string;
  patternId?: string | null;
  className: string;
  subjectName?: string | null;
  startDateTime: string;
  endDateTime: string;
  timeDisplay?: string | null;
  isOnline: boolean;
  locationDisplay?: string | null;
  location?: string | null;
  meetingLink?: string | null;
  status?: string | null;
  isFocused?: boolean;
  isMuted?: boolean;
  tone?: TeacherClassTone;
}

export interface ScheduleCalendarResponse {
  dateRange: {
    startDate: string;
    endDate: string;
  };
  focusedClassId?: string | null;
  classes: MyScheduleClassDto[];
  sessions: ScheduleSessionDto[];
}

export interface ScheduleCalendarQuery {
  startDate: string;
  endDate: string;
  classId?: string;
}

export interface LessonDto {
  lessonId: string;
  title: string;
  contentSummary?: string | null;
  teacherNote?: string | null;
}

export interface ScheduleSessionDetailDto {
  sessionId: string;
  classId: string;
  className: string;
  subjectName?: string | null;
  patternId?: string | null;
  startDateTime: string;
  endDateTime: string;
  status?: string | null;
  location?: string | null;
  meetingLink?: string | null;
  cancellationReason?: string | null;
  sessionDurationMinutes?: number | null;
  lesson?: LessonDto | null;
}

export interface CreateTimeSlotDto {
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
}

export interface CreateDailyScheduleDto {
  dayOfWeek: number; // 0=Sunday, 1=Monday, 2=Tuesday, 3=Wednesday, 4=Thursday, 5=Friday, 6=Saturday
  timeSlots: CreateTimeSlotDto[];
}

export interface CreateScheduleInputDto {
  classId: string;
  isRecurring: boolean;
  startDate: string;
  endDate?: string | null;
  repeatType?: 'Occurrences' | 'UntilDate' | null;
  occurrences?: number | null;
  dailySchedules: CreateDailyScheduleDto[];
  location?: string | null;
  meetingLink?: string | null;
}

export interface CreateScheduleResponseDto {
  generatedSessionsCount: number;
  patternId?: string | null;
  message?: string | null;
}

export type ScheduleViewMode = 'week' | 'month' | 'today';

export interface UpdateSessionPayload {
  startDateTime: string;
  endDateTime: string;
  location?: string | null;
  meetingLink?: string | null;
}
