export interface PublishAssignmentInput {
  sessionId: string
  deadline: string
  durationMinutes: number | null
  examName?: string
  expectedReviewVersion?: string
  expectedQuestions?: PublishVisualBinding[]
}

export interface PublishVisualBinding {
  questionId: string
  questionVersion: number
  questionSnapshotHash: string
  visualId?: string
  visualVersion?: number
  outputHash?: string
}

export interface AssignmentPublicationDraft {
  sessionId: string
  deadline: string | null
  durationMinutes: number | null
  examName?: string
}

export interface AssignmentPublicationErrors {
  sessionId?: string
  deadline?: string
  durationMinutes?: string
  examName?: string
}

export interface PublishAssignmentResponse {
  assignmentId: string
  classId: string
  sessionId: string
  deadline: string
  durationMinutes: number | null
  status: 'PUBLISHED'
}

export interface PublishedExamResponseDto {
  jobId: string
  examId: string
  examName: string
  classId: string
  sessionId: string
  deadline: string
  durationMinutes: number | null
  questionCount: number
  totalScore: number
  status: string
  publishedAt: string
}
