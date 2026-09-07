import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useMockAssignmentLifecycles } from '@/mocks/assignments/assignmentSoftDelete.mock-store'
import { teacherAssignmentsPath } from '@/shared/constants/routes'
import { RestoredAssignmentEditorContainer } from '../../components/teacher/restored-editor/RestoredAssignmentEditorContainer'

export default function TeacherRestoredAssignmentEditorPage() {
  const { assignmentId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const classId = searchParams.get('classId')?.trim() || undefined
  const assignmentLifecycles = useMockAssignmentLifecycles()

  if (!assignmentId) return <Navigate replace to={teacherAssignmentsPath(classId)} />
  if (assignmentLifecycles.get(assignmentId) !== 'restored_draft') return <Navigate replace to={teacherAssignmentsPath(classId)} />

  return <RestoredAssignmentEditorContainer
    assignmentId={assignmentId}
    onBack={() => navigate(teacherAssignmentsPath(classId))}
    onPublished={() => navigate(teacherAssignmentsPath(classId))}
  />
}
