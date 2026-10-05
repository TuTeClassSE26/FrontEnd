import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { assignmentImportApi } from '../../../api/assignmentImport.api'
import { assignmentQueryKeys } from '../../../hooks/assignmentQueryKeys'
import { useAssignmentEditor } from '../../../hooks/teacher/useAssignmentEditor'
import { useAssignmentQuestionScores } from '../../../hooks/teacher/useAssignmentQuestionScores'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { AssignmentEditorScreen,type SaveAllAssignmentDrafts } from './AssignmentEditorScreen'

export function AssignmentEditorContainer({ jobId, review, onDirtyChange, onRegisterSaveAll }: { jobId: string; review: AssignmentReview; onDirtyChange: (dirty: boolean) => void; onRegisterSaveAll: (handler: SaveAllAssignmentDrafts | null) => void }) {
  const queryClient = useQueryClient()
  const refreshReview = useCallback(async () => {
    await queryClient.refetchQueries({ queryKey: assignmentQueryKeys.importReview(jobId), exact: true }, { throwOnError: true })
    const snapshot = queryClient.getQueryData<AssignmentReview>(assignmentQueryKeys.importReview(jobId))
    if (!snapshot) throw new Error('Không có dữ liệu review sau khi tải lại Barem.')
    return snapshot
  }, [jobId, queryClient])
  const update = useAssignmentEditor(jobId)
  const scores = useAssignmentQuestionScores(jobId)
  return <AssignmentEditorScreen onSaveReferenceDraft={() => assignmentImportApi.saveReferenceDraft(jobId)} onRefreshReview={refreshReview} jobId={jobId} review={review} onDirtyChange={onDirtyChange} onRegisterSaveAll={onRegisterSaveAll} onSave={(questionId, input) => update.mutateAsync({ questionId, input })} onSaveScores={(questions) => scores.mutateAsync(questions)} />
}
