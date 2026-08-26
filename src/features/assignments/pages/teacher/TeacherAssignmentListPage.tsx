import { useSearchParams } from 'react-router-dom'
import { TeacherAssignmentListContainer } from '../../components/teacher/list/TeacherAssignmentListContainer'

export default function TeacherAssignmentListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  return <TeacherAssignmentListContainer requestedClassId={searchParams.get('classId')} onClassChange={(classId, replace) => setSearchParams({ classId }, { replace })} />
}
