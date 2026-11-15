import { useNavigate, useSearchParams } from 'react-router-dom'
import { studentAssignmentPath } from '@/shared/constants/routes'
import { StudentLearningPathScreen } from '../components/student/StudentLearningPathScreen'
import { useStudentLearningPath } from '../hooks/useStudentLearningPath'
import './learning-path-map.css'
import './learning-path-stage.css'
import './student-learning-path.css'
import './student-learning-path-quiz.css'
import './student-learning-path-quiz-banner.css'
import './student-learning-path-quiz-nav.css'
import './student-learning-path-map.css'
import './student-learning-path-switcher.css'

/** /student/learning-path?classId= — sample game screens until the learning-path API exists. */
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
