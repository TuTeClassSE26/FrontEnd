import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AssignmentGradingContainer } from '../../components/teacher/grading/AssignmentGradingContainer'
import { teacherAssignmentsPath } from '@/shared/constants/routes'

export default function TeacherAssignmentGradingPage() {
  const navigate = useNavigate()
  const { assignmentId } = useParams()
  const [searchParams] = useSearchParams()
  const classId = searchParams.get('classId')

  if (!assignmentId) return null

  return <AssignmentGradingContainer
    assignmentId={assignmentId}
    onBack={() => navigate(teacherAssignmentsPath(classId ?? undefined))}
  />
}
