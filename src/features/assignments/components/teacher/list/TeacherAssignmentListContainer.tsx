import { useEffect, useMemo, useState } from 'react'
import { useTeacherClasses, useTeacherClassFilter } from '@/features/classes'
import { teacherAssignmentAiGeneratePath, teacherAssignmentImportPath } from '@/shared/constants/routes'
import { createMockPrePublishDraft } from '@/mocks/assignments/prePublishAssignmentDraft.mock-data'
import { useTeacherAssignments, useTeacherExamImportDrafts } from '../../../hooks/teacher/useTeacherAssignments'
import { useReopenAssignmentReview } from '../../../hooks/teacher/useReopenAssignmentReview'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import {
  restoreMockAssignment,
  useMockAssignmentLifecycles,
} from '@/mocks/assignments/assignmentSoftDelete.mock-store'
import { message } from 'antd'
import { confirmDialog } from '@/shared/components/ConfirmDialog'
import type { TeacherExamImportDraft } from '../../../types/assignmentImport.types'
import { excludeMirroredAssignmentDrafts } from '../../../utils/assignmentDraftVisibility'
import { TeacherAssignmentListScreen } from './TeacherAssignmentListScreen'
import { subscribeBatchAiGradingStore } from '@/features/grading/services/batchAiGradingStore'

interface TeacherAssignmentListContainerProps {
  requestedClassId: string | null
  onClassChange: (classId: string, replace?: boolean) => void
  onOpenWorkflow: (jobId: string, classId: string) => void
  onOpenRestoredEditor: (assignmentId: string, classId: string) => void
  onOpenMockPrePublishDraft: (classId: string) => void
}

export function TeacherAssignmentListContainer({ requestedClassId, onClassChange, onOpenWorkflow, onOpenRestoredEditor, onOpenMockPrePublishDraft }: TeacherAssignmentListContainerProps) {
  const classesQuery = useTeacherClasses()
  const classFilter = useTeacherClassFilter()
  const selectedClassId = classesQuery.data?.some((item) => item.classId === requestedClassId)
    ? requestedClassId
    : classesQuery.data?.[0]?.classId ?? null
  const assignmentsQuery = useTeacherAssignments(selectedClassId)
  const draftsQuery = useTeacherExamImportDrafts(selectedClassId)
  const reopen = useReopenAssignmentReview()
  const assignmentLifecycles = useMockAssignmentLifecycles()
  const [draftOpenError, setDraftOpenError] = useState<string | null>(null)
  const apiDrafts = useMemo(() => draftsQuery.data ?? [], [draftsQuery.data])
  const allAssignments = useMemo(
    () => excludeMirroredAssignmentDrafts(assignmentsQuery.data ?? [], apiDrafts),
    [assignmentsQuery.data, apiDrafts],
  )
  const drafts = useMemo(() => selectedClassId
    ? [createMockPrePublishDraft(selectedClassId, allAssignments.find((assignment) => assignment.session)?.session ?? apiDrafts.find((draft) => draft.session)?.session ?? null), ...apiDrafts]
    : apiDrafts, [allAssignments, apiDrafts, selectedClassId])
  const assignments = useMemo(
    () => allAssignments.flatMap((assignment) => {
      const lifecycle = assignmentLifecycles.get(assignment.assignmentId)
      if (lifecycle === 'deleted') return []
      return [{ ...assignment, mockLifecycle: lifecycle === 'restored_draft' ? 'restored_draft' as const : undefined, status: lifecycle === 'restored_draft' ? 'DRAFT' as const : assignment.status }]
    }),
    [allAssignments, assignmentLifecycles],
  )
  const deletedAssignments = useMemo(
    () => allAssignments.filter((assignment) => assignmentLifecycles.get(assignment.assignmentId) === 'deleted'),
    [allAssignments, assignmentLifecycles],
  )

  useEffect(() => {
    if (selectedClassId && requestedClassId !== selectedClassId) onClassChange(selectedClassId, true)
  }, [onClassChange, requestedClassId, selectedClassId])

  useEffect(() => {
    return subscribeBatchAiGradingStore(() => {
      void assignmentsQuery.refetch()
    })
  }, [assignmentsQuery])

  const openDraft = async (draft: TeacherExamImportDraft) => {
    setDraftOpenError(null)
    if (draft.mockEditorId) {
      onOpenMockPrePublishDraft(draft.classId)
      return
    }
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
    aiGeneratePath={teacherAssignmentAiGeneratePath(selectedClassId ?? undefined)}
    onClassChange={onClassChange}
    onOpenDraft={(draft) => void openDraft(draft)}
    onRestoreAssignment={(assignmentId) => {
      void confirmDialog({
        type: 'primary',
        title: 'Khôi phục bài tập',
        content: 'Bài tập sẽ trở thành bản nháp để bạn chỉnh sửa trước khi xuất bản lại.',
        confirmText: 'Khôi phục bài tập',
        onConfirm: () => {
          restoreMockAssignment(assignmentId)
          void message.success('Đã khôi phục bài tập thành công.')
          const assignment = deletedAssignments.find((item) => item.assignmentId === assignmentId)
          if (assignment) onOpenRestoredEditor(assignmentId, assignment.classId)
        },
      })
    }}
    openingDraftId={reopen.isPending ? reopen.variables?.jobId ?? null : null}
    draftOpenError={draftOpenError}
    onRetry={() => { void classesQuery.refetch(); void assignmentsQuery.refetch(); void draftsQuery.refetch() }}
  />
}
