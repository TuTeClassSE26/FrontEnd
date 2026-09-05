import { useEffect } from 'react'
import { useTeacherClasses, useTeacherClassFilter } from '@/features/classes'
import { teacherAssignmentImportPath } from '@/shared/constants/routes'
import { useTeacherAssignments, useTeacherExamImportDrafts } from '../../../hooks/teacher/useTeacherAssignments'
import { TeacherAssignmentListScreen } from './TeacherAssignmentListScreen'

interface TeacherAssignmentListContainerProps {
  requestedClassId: string | null
  onClassChange: (classId: string, replace?: boolean) => void
}

export function TeacherAssignmentListContainer({ requestedClassId, onClassChange }: TeacherAssignmentListContainerProps) {
  const classesQuery = useTeacherClasses()
  const classFilter = useTeacherClassFilter()
  const selectedClassId = classesQuery.data?.some((item) => item.classId === requestedClassId)
    ? requestedClassId
    : classesQuery.data?.[0]?.classId ?? null
  const assignmentsQuery = useTeacherAssignments(selectedClassId)
  const draftsQuery = useTeacherExamImportDrafts(selectedClassId)

  useEffect(() => {
    if (selectedClassId && requestedClassId !== selectedClassId) onClassChange(selectedClassId, true)
  }, [onClassChange, requestedClassId, selectedClassId])

  return <TeacherAssignmentListScreen
    classes={classesQuery.data ?? []}
    selectedClassId={selectedClassId}
    assignments={assignmentsQuery.data ?? []}
    drafts={draftsQuery.data ?? []}
    classFilter={classFilter}
    isAssignmentsLoading={assignmentsQuery.isLoading || draftsQuery.isLoading}
    error={(classesQuery.error ?? assignmentsQuery.error ?? draftsQuery.error) as Error | null}
    importPath={teacherAssignmentImportPath(selectedClassId ?? undefined)}
    onClassChange={onClassChange}
    onRetry={() => { void classesQuery.refetch(); void assignmentsQuery.refetch(); void draftsQuery.refetch() }}
  />
}
