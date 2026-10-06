export type ViewMode = 'grid' | 'list'

export type SortOption = 'name_asc' | 'name_desc' | 'date_desc' | 'date_asc' | 'size_desc'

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
  fileSize?: string
  fileType?: string
  subjectCategory?: 'math' | 'english' | 'literature' | 'physics' | 'circuits' | 'chemistry' | 'math_advanced' | 'economics' | 'biology' | 'history' | 'database' | 'computer_science'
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

export interface UploadMaterialInput {
  title: string
  folderId?: string | null
  file?: File | null
  fileType?: string
  subjectCategory?: MaterialFile['subjectCategory']
}
