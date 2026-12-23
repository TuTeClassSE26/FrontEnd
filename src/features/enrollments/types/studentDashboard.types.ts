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

export interface StudentDashboardGroupClass {
  classId: string
  className: string
  averageScore: number
  scoreCount: number
}

/** Average of one subject in one grade level; never pooled across subjects or grade levels. */
export interface StudentDashboardSubjectGroup {
  subjectId: string
  subjectName: string
  gradeLevel: string
  gradeLabel: string
  averageScore: number
  scoreCount: number
  classes: StudentDashboardGroupClass[]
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
  subjectGroups?: StudentDashboardSubjectGroup[]
}
