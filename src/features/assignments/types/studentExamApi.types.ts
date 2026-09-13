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
  score?: number | string | null
  earnedScore?: number | string | null
  studentScore?: number | string | null
  finalScore?: number | string | null
  latestAttemptScore?: number | string | null
  sessionNumber?: number | null
  lessonNumber?: number | null
  sessionTitle?: string | null
  allowViewScore?: boolean
  canViewScore?: boolean
  isScorePublished?: boolean
  allStudentsCompleted?: boolean
  allCompleted?: boolean
  isCompletedAll?: boolean
}

export interface StudentExamDetailResponse extends Omit<StudentExamSummaryResponse, 'latestAttemptId'> {
  currentAttemptId: string | null
}
