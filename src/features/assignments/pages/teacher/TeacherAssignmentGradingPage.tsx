import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AssignmentGradingContainer } from '../../components/teacher/grading/AssignmentGradingContainer'
import { teacherAssignmentWorkflowPath, teacherAssignmentsPath, teacherRestoredAssignmentEditorPath } from '@/shared/constants/routes'
import { useMockAssignmentLifecycles } from '@/mocks/assignments/assignmentSoftDelete.mock-store'

export default function TeacherAssignmentGradingPage() {
  const navigate = useNavigate()
  const { assignmentId } = useParams()
  const [searchParams] = useSearchParams()
  const classId = searchParams.get('classId')
  const assignmentLifecycles = useMockAssignmentLifecycles()

  if (!assignmentId) return null
  if (assignmentLifecycles.get(assignmentId) === 'restored_draft') return <Navigate replace to={teacherRestoredAssignmentEditorPath(assignmentId, classId ?? undefined)} />

  return <AssignmentGradingContainer
    assignmentId={assignmentId}
    onBack={() => navigate(teacherAssignmentsPath(classId ?? undefined))}
    onRestoreToEditor={() => navigate(teacherRestoredAssignmentEditorPath(assignmentId, classId ?? undefined))}
    onUnpublishToEditor={(jobId, unpublishedClassId) => navigate(teacherAssignmentWorkflowPath(jobId, unpublishedClassId || classId || undefined, 'editor'))}
  />
}
