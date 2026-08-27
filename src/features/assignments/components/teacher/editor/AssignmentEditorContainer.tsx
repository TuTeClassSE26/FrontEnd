import { useAssignmentEditor } from '../../../hooks/teacher/useAssignmentEditor'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { AssignmentEditorScreen } from './AssignmentEditorScreen'

export function AssignmentEditorContainer({ jobId, review, onDirtyChange }: { jobId: string; review: AssignmentReview; onDirtyChange: (dirty: boolean) => void }) {
  const update = useAssignmentEditor(jobId)
  return <AssignmentEditorScreen review={review} isSaving={update.isPending} onDirtyChange={onDirtyChange} onSave={(questionId, input) => update.mutateAsync({ questionId, input }).then(() => undefined)} />
}
