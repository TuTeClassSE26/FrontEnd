import type { ClassSwitcherTone } from '@/shared/components/ClassSwitcher/ClassSwitcher';

export interface MyScheduleClassDto {
  classId: string;
  className: string;
  subjectName?: string | null;
  isFocused?: boolean;
  studentCount?: number;
  imageUrl?: string | null;
  tone?: ClassSwitcherTone;
  classStatus?: string | null;
  gradeLevel?: string | null;
}

export type ScheduleSessionStatus = 'Scheduled' | 'Completed' | 'Cancelled';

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
  status?: ScheduleSessionStatus | null;
  isFocused?: boolean;
  isMuted?: boolean;
  myAttendanceStatus?: 'Present' | 'Absent' | null;
  tone?: ClassSwitcherTone;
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
  /** Only returned to the class teacher. */
  teacherNote?: string | null;
}

export interface UpdateSessionLessonPayload {
  title: string;
  contentSummary: string | null;
  teacherNote: string | null;
}

export interface SessionAssignmentSummaryDto {
  assignmentId: string;
  title: string;
  isExam: boolean;
  assignmentType: string | null;
  deadline: string | null;
  durationMinutes: number | null;
  totalScore: number | null;
  status: 'Published';
  submittedCount: number | null;
  totalStudentCount: number | null;
}

export interface ScheduleSessionDetailDto {
  sessionId: string;
  classId: string;
  className: string;
  subjectName?: string | null;
  patternId?: string | null;
  startDateTime: string;
  endDateTime: string;
  status?: ScheduleSessionStatus | null;
  location?: string | null;
  meetingLink?: string | null;
  cancellationReason?: string | null;
  sessionDurationMinutes?: number | null;
  lesson?: LessonDto | null;
  assignments: SessionAssignmentSummaryDto[];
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

export type ScheduleDayOfWeek =
  | 'Sunday'
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday';

/** C# System.DayOfWeek numeric values (Sun=0 … Sat=6). API binds enums as numbers. */
export type ScheduleDayOfWeekValue = ScheduleDayOfWeek | number;

export type PatternRepeatType = 'Occurrences' | 'AfterOccurrences' | 'UntilDate' | 'None';

export interface UpdateSessionPayload {
  startDateTime: string;
  endDateTime: string;
  location?: string | null;
  meetingLink?: string | null;
}

export interface UpdateSessionStatusPayload {
  status: Extract<ScheduleSessionStatus, 'Scheduled' | 'Cancelled'>;
  cancellationReason?: string | null;
}

export interface SchedulePatternDetailDto {
  patternId: string;
  classId: string;
  daysOfWeek: ScheduleDayOfWeekValue[];
  startTime: string;
  endTime: string;
  startDate: string;
  endDate?: string | null;
  repeatType: PatternRepeatType | string;
  occurrences?: number | null;
  location?: string | null;
  meetingLink?: string | null;
}

export interface UpdatePatternPayload {
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  repeatType: string;
  occurrences?: number | null;
  endDate?: string | null;
  location?: string | null;
  meetingLink?: string | null;
  effectiveFrom?: string | null;
  startDate?: string | null;
}

export interface UpdatePatternResultDto {
  patternId: string;
  closedPatternId?: string | null;
  keptCount: number;
  updatedCount: number;
  createdCount: number;
  deletedCount: number;
  message: string;
}

export interface PatternPreviewSlotDto {
  /** null nghĩa là buổi sẽ được tạo mới. */
  sessionId: string | null;
  startDateTime: string;
  endDateTime: string;
}

/** Kết quả chạy thử sửa lịch lặp do BE tính, khớp với kết quả khi lưu thật. */
export interface PatternUpdatePreviewDto {
  slots: PatternPreviewSlotDto[];
  affectedSessionIds: string[];
  keptCount: number;
  updatedCount: number;
  createdCount: number;
  deletedCount: number;
  conflictMessage?: string | null;
}

export interface ConvertToRecurringPayload {
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  startDate: string;
  repeatType: string;
  occurrences?: number | null;
  endDate?: string | null;
  location?: string | null;
  meetingLink?: string | null;
}

export interface ConvertToRecurringResultDto {
  patternId: string;
  sourceSessionId: string;
  generatedSessionsCount: number;
  message: string;
}

/** Phạm vi xóa khi buổi thuộc lịch lặp (khớp enum DeleteSessionScope của BE). */
export type DeleteSessionScope = 'Single' | 'Following' | 'All' | 'SameWeekdayFollowing';

export interface DeleteSessionResultDto {
  sessionId: string;
  message: string;
  deletedCount?: number;
  keptCount?: number;
  deletedSessionIds?: string[] | null;
}

export interface DeleteScopePreviewDto {
  deleteCount: number;
  keptCount: number;
}

export interface DeleteSessionPreviewDto {
  sessionId: string;
  patternId?: string | null;
  canDeleteSingle: boolean;
  singleBlockedReason?: string | null;
  following?: DeleteScopePreviewDto | null;
  all?: DeleteScopePreviewDto | null;
  /** Chỉ có khi lịch lặp có từ hai thứ trong tuần trở lên. */
  sameWeekday?: DeleteScopePreviewDto | null;
}


export interface TeacherSessionStatsSummaryDto {
  classCount: number;
  activeClassCount: number;
  completedClassCount: number;
  cancelledClassCount: number;
  rangeTotal: number;
  rangeTaught: number;
  rangeUpcoming: number;
  rangeCancelled: number;
}

/** Totals exclude cancelled sessions; course values cover the whole class, range values the selected period. */
export interface TeacherClassSessionStatsDto {
  classId: string;
  className: string;
  subjectName: string;
  status: string;
  courseTotal: number;
  courseTaught: number;
  rangeTotal: number;
  rangeTaught: number;
  rangeUpcoming: number;
  rangeCancelled: number;
}

export interface TeacherSessionStatsDto {
  dateRange: { startDate: string; endDate: string };
  summary: TeacherSessionStatsSummaryDto;
  classes: TeacherClassSessionStatsDto[];
}
