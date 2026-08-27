export interface PublishAssignmentResponse {
  assignmentId: string
  classId: string
  sessionId: string
  status: 'PUBLISHED'
}

export interface PublishedExamResponseDto {
  jobId: string
  examId: string
  examName: string
  classId: string
  sessionId: string
  questionCount: number
  totalScore: number
  status: string
  publishedAt: string
}
