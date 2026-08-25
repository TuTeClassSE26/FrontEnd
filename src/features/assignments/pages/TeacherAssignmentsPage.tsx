import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTeacherClasses } from '@/features/classes'
import { ROUTES, teacherAssignmentImportPath } from '@/shared/constants/routes'
import { TeacherAssignmentOverview } from '../components/assignment-list/TeacherAssignmentOverview'
import { useTeacherAssignments } from '../hooks/useTeacherAssignments'

export default function TeacherAssignmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const classesQuery = useTeacherClasses()
  const requestedClassId = searchParams.get('classId')
  const selectedClassId = classesQuery.data?.some((item) => item.classId === requestedClassId)
    ? requestedClassId
    : classesQuery.data?.[0]?.classId ?? null
  const assignmentsQuery = useTeacherAssignments(selectedClassId)

  useEffect(() => {
    if (selectedClassId && requestedClassId !== selectedClassId) setSearchParams({ classId: selectedClassId }, { replace: true })
  }, [requestedClassId, selectedClassId, setSearchParams])

  return (
    <TeacherAssignmentOverview
      classes={classesQuery.data ?? []}
      selectedClassId={selectedClassId}
      assignments={assignmentsQuery.data ?? []}
      isClassesLoading={classesQuery.isLoading}
      classesError={classesQuery.error instanceof Error ? classesQuery.error : null}
      isAssignmentsLoading={assignmentsQuery.isLoading}
      error={(classesQuery.error ?? assignmentsQuery.error) as Error | null}
      importPath={teacherAssignmentImportPath(selectedClassId ?? undefined)}
      createClassPath={ROUTES.teacherCreateClass}
      onClassChange={(classId) => setSearchParams({ classId })}
      onRetry={() => { void classesQuery.refetch(); void assignmentsQuery.refetch() }}
    />
  )
}
