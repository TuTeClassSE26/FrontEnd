import { useTeacherClasses } from '@/features/classes'
import { ROUTES, teacherAssignmentImportPath } from '@/shared/constants/routes'
import { useTeacherAssignments } from '../../../hooks/teacher/useTeacherAssignments'
import { TeacherAssignmentListScreen } from './TeacherAssignmentListScreen'

interface TeacherAssignmentListContainerProps {
  requestedClassId: string | null
  onClassChange: (classId: string, replace?: boolean) => void
}

export function TeacherAssignmentListContainer({ requestedClassId, onClassChange }: TeacherAssignmentListContainerProps) {
  const classesQuery = useTeacherClasses()
  const selectedClassId = classesQuery.data?.some((item) => item.classId === requestedClassId)
    ? requestedClassId
    : classesQuery.data?.[0]?.classId ?? null
  const assignmentsQuery = useTeacherAssignments(selectedClassId)

  useEffect(() => {
    if (selectedClassId && requestedClassId !== selectedClassId) onClassChange(selectedClassId, true)
  }, [onClassChange, requestedClassId, selectedClassId])

  return <TeacherAssignmentListScreen
    classes={classesQuery.data ?? []}
    selectedClassId={selectedClassId}
    assignments={assignmentsQuery.data ?? []}
    isClassesLoading={classesQuery.isLoading}
    classesError={classesQuery.error instanceof Error ? classesQuery.error : null}
    isAssignmentsLoading={assignmentsQuery.isLoading}
    error={(classesQuery.error ?? assignmentsQuery.error) as Error | null}
    importPath={teacherAssignmentImportPath(selectedClassId ?? undefined)}
    createClassPath={ROUTES.teacherCreateClass}
    onClassChange={onClassChange}
    onRetry={() => { void classesQuery.refetch(); void assignmentsQuery.refetch() }}
  />
}
import { useEffect } from 'react'
