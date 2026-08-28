import { useAssignmentEditor } from '../../../hooks/teacher/useAssignmentEditor'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { AssignmentEditorScreen } from './AssignmentEditorScreen'

export function AssignmentEditorContainer({ jobId, review, onDirtyChange, onRefreshPreview }: { jobId: string; review: AssignmentReview; onDirtyChange: (dirty: boolean) => void; onRefreshPreview?: () => Promise<unknown> }) {
  const update = useAssignmentEditor(jobId)
  return <AssignmentEditorScreen review={review} isSaving={update.isPending} onDirtyChange={onDirtyChange} onRefreshPreview={onRefreshPreview} onSave={(questionId, input) => update.mutateAsync({ questionId, input }).then(() => undefined)} />
}
