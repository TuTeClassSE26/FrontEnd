import { Alert, Button, Spin } from 'antd'
import { useNavigate } from 'react-router-dom'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { studentAssignmentPath } from '@/shared/constants/routes'
import { useSubmissionResult } from '../../../hooks/student/useSubmissionResult'
import { StudentAttemptResultScreen } from './StudentAttemptResultScreen'
import '../../../submissions.css'

interface Props {
  attemptId: string
  classId?: string
}

export function StudentAttemptResultContainer({ attemptId, classId = '' }: Props) {
  const navigate = useNavigate()
  const query = useSubmissionResult(attemptId)

  if (query.isLoading) {
    return (
      <main className="student-attempt-error">
        <Spin size="large" />
      </main>
    )
  }

  if (query.isError || !query.data) {
    return (
      <main className="student-attempt-error">
        <Alert
          type="error"
          showIcon
          title="Không thể tải kết quả"
          description={getApiErrorMessage(query.error)}
          action={<Button onClick={() => void query.refetch()}>Thử lại</Button>}
        />
      </main>
    )
  }

  return (
    <StudentAttemptResultScreen
      result={query.data}
      onBack={() => navigate(studentAssignmentPath(classId))}
    />
  )
}
