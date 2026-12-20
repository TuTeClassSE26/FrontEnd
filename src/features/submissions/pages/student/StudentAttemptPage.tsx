import { useParams } from 'react-router-dom'
import { useStudentFocusMode } from '@/shared/layouts/StudentLayout/StudentFocusModeContext'
import { StudentAttemptContainer } from '../../components/student/attempt/StudentAttemptContainer'
export default function StudentAttemptPage() {
  const { attemptId } = useParams()
  // Doing an assignment: the workspace header (and its navigation) is hidden until the student leaves this page.
  useStudentFocusMode(true)
  return <StudentAttemptContainer key={attemptId} />
}
