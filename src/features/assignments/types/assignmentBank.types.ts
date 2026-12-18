export type ViewMode = 'grid' | 'list'


export interface FolderSummary {
  folderId: string
  parentFolderId: string | null
  name: string
  concurrencyToken: string
}

export interface MaterialFolder extends FolderSummary {
  assignmentCount: number
  subtreeAssignmentCount: number
  descendantFolderCount: number
}

export interface MaterialFile {
  assignmentId: string
  title: string
  folderId: string | null
  status: string
  classId: string
  sessionId: string | null
  lessonId: string | null
  createdAt: string
  concurrencyToken: string
  className?: string | null
  isExam?: boolean
  questionCount?: number
  /** How many times the assignment was given again from the bank. */
  reuseCount?: number
}

export interface BankQuestion {
  questionId: string
  orderIndex: number
  questionType: string
  content: string
  score: number
  options: { content: string; isCorrect: boolean }[]
}

/** One time the bank assignment was given again (a copy in a class). */
export interface BankReuse {
  assignmentId: string
  classId: string
  className: string | null
  sessionStart: string | null
  deadline: string | null
  status: string
  createdAt: string
}

export interface BankAssignmentDetail {
  assignmentId: string
  title: string
  description: string | null
  isExam: boolean
  status: string
  classId: string
  className: string | null
  gradeLevel: string | null
  totalScore: number | null
  durationMinutes: number | null
  createdAt: string
  concurrencyToken: string
  questions: BankQuestion[]
  reuses: BankReuse[]
}

export interface BankReuseSession {
  sessionId: string
  startDateTime: string
  endDateTime: string
  lessonTitle: string | null
}

/** A class with the same subject and grade, and its upcoming scheduled sessions. */
export interface BankReuseTarget {
  classId: string
  className: string
  isOriginalClass: boolean
  sessions: BankReuseSession[]
}

export interface ReuseBankAssignmentInput {
  assignmentId: string
  sessionId: string
  deadline: string
  durationMinutes: number | null
  title: string | null
}

export interface CreateBankDraftInput {
  assignmentId: string
  sessionId: string
  title: string | null
}

/** The draft made from a bank assignment: an import job already in review, opened in the exam editor. */
export interface BankDraft {
  jobId: string
  classId: string
  sessionId: string
  subjectId: string
  gradeId: string
  title: string
  questionCount: number
  visualCount: number
}

export interface ReusedAssignment {
  assignmentId: string
  sourceAssignmentId: string
  classId: string
  sessionId: string
  title: string
  deadline: string
  questionCount: number
}

export interface AssignmentFolderListing {
  items: MaterialFolder[]
  breadcrumbs: Array<{
    folderId: string
    parentFolderId: string | null
    name: string
    concurrencyToken: string
  }>
}

export interface AssignmentBankPageResponse {
  items: MaterialFile[]
  totalCount: number
  page: number
  pageSize: number
}

export interface CreateFolderInput {
  name: string
  parentFolderId?: string | null
}

export type DeleteFolderMode = 'MOVE_TO_ROOT' | 'REMOVE_FROM_BANK'
export interface DeleteFolderInput {
  folderId: string
  mode: DeleteFolderMode
  expectedVersion: string
}
export interface BankDragItem {
  kind: 'folder' | 'assignment'
  id: string
  parentId: string | null
  version: string
  name: string
}

export interface RenameFolderInput {
  folderId: string
  name: string
  expectedVersion: string
}

export interface MoveFolderInput {
  folderId: string
  parentFolderId: string | null
  expectedVersion: string
}

export interface MoveMaterialInput {
  assignmentId: string
  folderId: string | null
  expectedVersion: string
}

