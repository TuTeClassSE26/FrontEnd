import type { SavedImportReferenceDraft } from './assignmentImport.types'
import type {
  AssignmentQuestion,
  UpdateAssignmentQuestionInput,
} from './assignmentQuestion.types'
import type { AssignmentReview } from './assignmentReview.types'

export type SaveAllAssignmentDrafts = () => Promise<boolean>
export type WorkspaceMode = 'preview' | 'edit'
export interface AssignmentEditorScreenProps {
  jobId?: string
  sourceEditing?: boolean
  review: AssignmentReview
  onRefreshReview?: () => Promise<unknown>
  onDirtyChange: (dirty: boolean) => void
  onSave: (
    questionId: string,
    input: UpdateAssignmentQuestionInput,
  ) => Promise<AssignmentQuestion>
  onSaveScores?: (
    questions: Array<{ questionId: string; score: number }>,
  ) => Promise<unknown>
  onRegisterSaveAll: (handler: SaveAllAssignmentDrafts | null) => void
  onSaveReferenceDraft?: () => Promise<SavedImportReferenceDraft>
}
