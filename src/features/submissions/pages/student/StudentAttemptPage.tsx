import { useParams } from 'react-router-dom'
import { StudentAttemptContainer } from '../../components/student/attempt/StudentAttemptContainer'
export default function StudentAttemptPage() {
  const { attemptId } = useParams()
  return <StudentAttemptContainer key={attemptId} />
}
