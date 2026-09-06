import type { TeacherAssignmentSummary } from '../types/assignment.types'
import type { TeacherExamImportDraft } from '../types/assignmentImport.types'

export function excludeMirroredAssignmentDrafts(
  assignments: TeacherAssignmentSummary[],
  drafts: TeacherExamImportDraft[],
) {
  const visibleDraftJobIds = new Set(drafts.map((draft) => draft.jobId))
  return assignments.filter((assignment) => !(
    assignment.status === 'DRAFT'
    && assignment.importJobId
    && visibleDraftJobIds.has(assignment.importJobId)
  ))
}
