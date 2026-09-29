import { useAssignmentEditor } from '../../../hooks/teacher/useAssignmentEditor'
import { useAssignmentQuestionScores } from '../../../hooks/teacher/useAssignmentQuestionScores'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { AssignmentEditorScreen, type SaveAllAssignmentDrafts } from './AssignmentEditorScreen'

export function AssignmentEditorContainer({ jobId, review, onDirtyChange, onRegisterSaveAll }: { jobId: string; review: AssignmentReview; onDirtyChange: (dirty: boolean) => void; onRegisterSaveAll: (handler: SaveAllAssignmentDrafts | null) => void }) {
  const update = useAssignmentEditor(jobId)
  const scores = useAssignmentQuestionScores(jobId)
  return <AssignmentEditorScreen jobId={jobId} review={review} onDirtyChange={onDirtyChange} onRegisterSaveAll={onRegisterSaveAll} onSave={(questionId, input) => update.mutateAsync({ questionId, input })} onSaveScores={(questions) => scores.mutateAsync(questions)} />
}
