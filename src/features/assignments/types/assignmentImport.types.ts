export type AssignmentImportStatus =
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
  gradeLevel: string
}

export interface CreateAssignmentImportResponse {
  jobId: string
  status: 'QUEUED'
}

export interface TrackedAssignmentImportJob {
  jobId: string
  examName: string
  classId: string
  createdAt: string
  lastNotifiedStatus?: AssignmentImportStatus
}
