import { useNavigate, useSearchParams } from 'react-router-dom'
import { studentAssignmentPath } from '@/shared/constants/routes'
import { StudentLearningPathScreen } from '../components/student/StudentLearningPathScreen'
import { useStudentLearningPath } from '../hooks/useStudentLearningPath'
import './student-learning-path.css'

export default function StudentLearningPathPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const classId = searchParams.get('classId') ?? undefined
  const flow = useStudentLearningPath()

  return (
    <StudentLearningPathScreen
      flow={flow}
      onNavigateAssignments={() => navigate(studentAssignmentPath(classId))}
    />
  )
}
