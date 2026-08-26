export interface MockSubmission {
  submissionId: string
  attemptId: string
  submittedAt: string
  reason: 'student' | 'time_expired'
}
