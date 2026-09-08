export type StudentExamAttemptStatus = 'NotStarted' | 'InProgress' | 'Submitted' | 'Graded' | 'Expired'

export interface StudentExamSummaryResponse {
  examId: string
  classId: string
  name: string
  description: string | null
  className: string
  subjectName: string
  questionCount: number
  durationMinutes: number | null
  totalScore: number | null
  availableFrom: string
  availableUntil: string | null
  attemptStatus: StudentExamAttemptStatus
  latestAttemptId: string | null
  allowViewScore?: boolean
  allStudentsCompleted?: boolean
}

export interface StudentExamDetailResponse extends Omit<StudentExamSummaryResponse, 'latestAttemptId'> {
  currentAttemptId: string | null
}
