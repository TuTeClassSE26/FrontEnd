import { useNavigate, useSearchParams } from 'react-router-dom'
import { AssignmentAiGenerateContainer } from '../../components/teacher/ai-generate/AssignmentAiGenerateContainer'
import { teacherAssignmentsPath } from '@/shared/constants/routes'

export default function AssignmentAiGeneratePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  return (
    <AssignmentAiGenerateContainer
      requestedClassId={searchParams.get('classId')}
      requestedSessionId={searchParams.get('sessionId')}
      onClassChange={(classId, replace) => setSearchParams({ classId }, { replace })}
      onSubmitted={(_jobId, classId) => navigate(teacherAssignmentsPath(classId), { replace: true })}
      onBack={(classId) => navigate(teacherAssignmentsPath(classId))}
    />
  )
}
