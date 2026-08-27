import type { AssignmentImportStatus } from '../types/assignmentImport.types'

export const assignmentPermissions = {
  canEdit: (status: AssignmentImportStatus) => status === 'REVIEW_REQUIRED',
  canVerify: (status: AssignmentImportStatus) => status === 'REVIEW_REQUIRED',
  canPublish: (status: AssignmentImportStatus) => status === 'VERIFIED',
}
