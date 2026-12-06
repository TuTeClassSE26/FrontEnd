export type StudentDashboardSection = 'overview' | 'attendance' | 'scores' | 'tuition'
export type StudentDashboardRange = '30d' | '90d' | 'all'

export interface StudentDashboardClassOption {
  classId: string
  className: string
}

export interface StudentDashboardAttendance {
  presentSessions: number
  completedSessions: number
  absentSessions: number
  totalSessions: number
}

export type StudentDashboardSessionStatus = 'Present' | 'Absent' | 'Upcoming' | 'Unmarked' | 'Cancelled'

export interface StudentDashboardSession {
  sessionId: string
  startDateTime: string
  endDateTime: string
  status: StudentDashboardSessionStatus
  lessonTitle?: string | null
}

export interface StudentDashboardClassAttendance extends StudentDashboardAttendance {
  classId: string
  className: string
  /** Sessions in the selected range, newest first. */
  sessions?: StudentDashboardSession[]
}

export interface StudentDashboardScoreMonth {
  label: string
  averageScore?: number | null
}

export interface StudentDashboardScoreRow {
  title: string
  className: string
  score: number
  month: string
  attemptId?: string
  classId?: string
}

export interface StudentDashboard {
  classId?: string | null
  range: StudentDashboardRange
  classCount: number
  classes: StudentDashboardClassOption[]
  attendance: StudentDashboardAttendance
  attendanceAll: StudentDashboardAttendance
  attendanceByClass: StudentDashboardClassAttendance[]
  scoreMonths: StudentDashboardScoreMonth[]
  scores: StudentDashboardScoreRow[]
  averageScore?: number | null
  previousAverageScore?: number | null
  visibleScoreCount: number
}
