export type AssignmentImportStatus =
  | 'UPLOADING'
  | 'QUEUED'
  | 'PROCESSING'
  | 'REVIEW_REQUIRED'
  | 'VERIFIED'
  | 'PUBLISHED'
  | 'FAILED'

export type AssignmentImportStage =
  | 'UPLOAD'
  | 'QUEUED'
  | 'PREVIEW'
  | 'EXTRACTION'
  | 'AI_PROCESSING'
  | 'VALIDATION'
  | 'COMPLETED'

export interface AssignmentPreviewPage {
  pageNumber: number
  imageUrl: string
  width: number
  height: number
}

export interface AssignmentImportJob {
  assignmentId?: string | null
  jobId: string
  status: AssignmentImportStatus
  progress: number
  currentStage: AssignmentImportStage
  examName: string
  classId: string
  errorCode?: string | null
  errorMessage?: string | null
}

export interface CreateAssignmentImportInput {
  file: File
  examName: string
  classId: string
  subjectId: string
  gradeId: string
  sessionId: string
  textbookSeriesId: string
}

export interface AssignmentAiMatrixRowInput {
  knowledgeNodeId: string
  recognize: number
  understand: number
  apply: number
  /** Vận dụng cao */
  applyHigh: number
  mcq: number
  trueFalse: number
  essay: number
  requirementText?: string
}

export interface CreateAssignmentAiGenerateInput {
  examName: string
  classId: string
  subjectId: string
  gradeId: string
  sessionId: string
  textbookSeriesId: string
  matrix: AssignmentAiMatrixRowInput[]
  totalScore: number
}

export interface CreateAssignmentImportResponse {
  jobId: string
  examName: string
  subjectId: string
  gradeId: string
  sessionId: string
  fileName: string
  fileSizeBytes: number
  contentType: string
  status: AssignmentImportStatus
  progress: number
  originalBucket: string | null
  originalKey: string | null
  message: string
}

export interface CreateAssignmentAiGenerateResponse {
  jobId: string
  examName: string
  subjectId: string
  gradeId: string
  sessionId: string
  status: AssignmentImportStatus
  progress: number
  message: string
}

export interface AssignmentImportJobStatusResponseDto {
  jobId: string
  status: AssignmentImportStatus
  progress: number
  currentStage: string | null
  previewAvailable: boolean
  completedAt: string | null
  error: { code: string; message: string } | null
  /** Class of the job's session; lets the publish step work without ?classId= in the URL. */
  classId?: string | null
}

export interface TrackedAssignmentImportJob {
  jobId: string
  examName: string
  classId: string
  sessionId?: string
  subjectId?: string
  gradeId?: string
  originalFileName?: string
  createdAt: string
  lastNotifiedStatus?: AssignmentImportStatus
}

export interface UpdateExamImportQuestionScoresInput {
  questions: Array<{ questionId: string; score: number }>
}

export interface UpdateExamImportQuestionScoresResponse {
  jobId: string
  totalScore: number
  questions: Array<{ questionId: string; score: number }>
}

export type TeacherExamImportDraftStatus = 'ReviewRequired' | 'Verified'

export interface TeacherExamImportDraftLessonDto {
  lessonId: string
  lessonNumber: number | null
  title: string | null
}

export interface TeacherExamImportDraftSessionDto {
  sessionId: string
  startDateTime: string
  endDateTime: string
  status: string
  lesson: TeacherExamImportDraftLessonDto | null
}

export interface TeacherExamImportDraftResponseDto {
  jobId: string
  classId: string
  sessionId: string
  examName: string
  status: TeacherExamImportDraftStatus
  createdAt: string
  session: TeacherExamImportDraftSessionDto | null
  mockEditorId?: string
}

export type TeacherExamImportDraft = TeacherExamImportDraftResponseDto
export interface SavedImportReferenceDraft {
  jobId: string
  assignmentId: string
  status: string
  savedAt: string
  questions: Array<{ sourceQuestionId: string; questionId: string; orderIndex: number; contentVersion: number }>
}
