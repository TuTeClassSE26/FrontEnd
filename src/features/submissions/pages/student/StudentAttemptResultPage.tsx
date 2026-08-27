import { useParams, useSearchParams } from 'react-router-dom'
import { StudentAttemptResultContainer } from '../../components/student/result/StudentAttemptResultContainer'

export default function StudentAttemptResultPage() {
  const { attemptId = '' } = useParams<{ attemptId: string }>()
  const [searchParams] = useSearchParams()
  const classId = searchParams.get('classId') ?? ''

  return <StudentAttemptResultContainer attemptId={attemptId} classId={classId} />
}
