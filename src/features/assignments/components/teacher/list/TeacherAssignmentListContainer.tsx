import { useEffect, useMemo, useState } from 'react'
import { useTeacherClasses, useTeacherClassFilter } from '@/features/classes'
import { teacherAssignmentImportPath } from '@/shared/constants/routes'
import { useTeacherAssignments, useTeacherExamImportDrafts } from '../../../hooks/teacher/useTeacherAssignments'
import { useReopenAssignmentReview } from '../../../hooks/teacher/useReopenAssignmentReview'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import {
  restoreMockAssignment,
  useMockDeletedAssignmentIds,
} from '@/mocks/assignments/assignmentSoftDelete.mock-store'
import { message } from 'antd'
import { confirmDialog } from '@/shared/components/ConfirmDialog'
import type { TeacherExamImportDraft } from '../../../types/assignmentImport.types'
import { excludeMirroredAssignmentDrafts } from '../../../utils/assignmentDraftVisibility'
import { TeacherAssignmentListScreen } from './TeacherAssignmentListScreen'

interface TeacherAssignmentListContainerProps {
  requestedClassId: string | null
  onClassChange: (classId: string, replace?: boolean) => void
  onOpenWorkflow: (jobId: string, classId: string) => void
}

export function TeacherAssignmentListContainer({ requestedClassId, onClassChange, onOpenWorkflow }: TeacherAssignmentListContainerProps) {
  const classesQuery = useTeacherClasses()
  const classFilter = useTeacherClassFilter()
  const selectedClassId = classesQuery.data?.some((item) => item.classId === requestedClassId)
    ? requestedClassId
    : classesQuery.data?.[0]?.classId ?? null
  const assignmentsQuery = useTeacherAssignments(selectedClassId)
  const draftsQuery = useTeacherExamImportDrafts(selectedClassId)
  const reopen = useReopenAssignmentReview()
  const deletedAssignmentIds = useMockDeletedAssignmentIds()
  const [draftOpenError, setDraftOpenError] = useState<string | null>(null)
  const drafts = useMemo(() => draftsQuery.data ?? [], [draftsQuery.data])
  const allAssignments = useMemo(
    () => excludeMirroredAssignmentDrafts(assignmentsQuery.data ?? [], drafts),
    [assignmentsQuery.data, drafts],
  )
  const assignments = useMemo(
    () => allAssignments.filter((assignment) => !deletedAssignmentIds.has(assignment.assignmentId)),
    [allAssignments, deletedAssignmentIds],
  )
  const deletedAssignments = useMemo(
    () => allAssignments.filter((assignment) => deletedAssignmentIds.has(assignment.assignmentId)),
    [allAssignments, deletedAssignmentIds],
  )

  useEffect(() => {
    if (selectedClassId && requestedClassId !== selectedClassId) onClassChange(selectedClassId, true)
  }, [onClassChange, requestedClassId, selectedClassId])

  const openDraft = async (draft: TeacherExamImportDraft) => {
    setDraftOpenError(null)
    try {
      if (draft.status === 'Verified') await reopen.mutateAsync({ jobId: draft.jobId, classId: draft.classId })
      onOpenWorkflow(draft.jobId, draft.classId)
    } catch (error) {
      setDraftOpenError(getApiErrorMessage(error, 'Vui lòng tải lại danh sách và thử lại.'))
    }
  }

  return <TeacherAssignmentListScreen
    classes={classesQuery.data ?? []}
    selectedClassId={selectedClassId}
    assignments={assignments}
    deletedAssignments={deletedAssignments}
    drafts={drafts}
    classFilter={classFilter}
    isAssignmentsLoading={assignmentsQuery.isLoading || draftsQuery.isLoading}
    error={(classesQuery.error ?? assignmentsQuery.error ?? draftsQuery.error) as Error | null}
    importPath={teacherAssignmentImportPath(selectedClassId ?? undefined)}
    onClassChange={onClassChange}
    onOpenDraft={(draft) => void openDraft(draft)}
    onRestoreAssignment={(assignmentId) => {
      void confirmDialog({
        type: 'primary',
        title: 'Khôi phục bài tập',
        content: 'Bài tập sẽ xuất hiện lại trong danh sách và chi tiết buổi học.',
        confirmText: 'Khôi phục bài tập',
        onConfirm: () => {
          restoreMockAssignment(assignmentId)
          void message.success('Đã khôi phục bài tập thành công.')
        },
      })
    }}
    openingDraftId={reopen.isPending ? reopen.variables?.jobId ?? null : null}
    draftOpenError={draftOpenError}
    onRetry={() => { void classesQuery.refetch(); void assignmentsQuery.refetch(); void draftsQuery.refetch() }}
  />
}
