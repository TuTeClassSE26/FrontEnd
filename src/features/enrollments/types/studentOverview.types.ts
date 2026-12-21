export interface StudentMetric {
  available: boolean
  value?: string | null
  detail?: string | null
  meta?: string | null
}

export interface EnrolledClass {
  classId: string
  className: string
  subjectName?: string
  gradeLevel?: string
  teacherDisplayName?: string
  enrollmentStatus?: string
  classStatus?: string
  cancelReason?: string | null
  imageUrl?: string | null
}

export interface StudentScheduleItem {
  id: string
  date: string
  time: string
  subject: string
  teacher?: string
}

export interface StudentAssignmentItem {
  id: string
  title: string
  label?: string
  deadline?: string
  meta?: string
}

export interface StudentOverviewData {
  classId: string
  className: string
  subjectName?: string
  gradeLevel?: string
  teacherDisplayName?: string
  kpis?: {
    grades?: StudentMetric
    tuition?: StudentMetric
    nextDueAssignment?: StudentMetric
    nextSession?: StudentMetric
    attendance?: StudentMetric
  }
  upcomingSchedule?: StudentScheduleItem[]
  upcomingAssignments?: StudentAssignmentItem[]
}

export interface StudentOverview {
  selectedClassId?: string
  classes?: EnrolledClass[]
  overview?: StudentOverviewData | null
}
