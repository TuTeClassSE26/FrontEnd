import { useNavigate, useSearchParams } from 'react-router-dom'
import { AssignmentUploadContainer } from '../../components/teacher/upload/AssignmentUploadContainer'
import { teacherAssignmentsPath } from '@/shared/constants/routes'

export default function AssignmentUploadPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  return <AssignmentUploadContainer
    requestedClassId={searchParams.get('classId')}
    requestedSessionId={searchParams.get('sessionId')}
    onClassChange={(classId, replace) => setSearchParams({ classId }, { replace })}
    onUploaded={(_jobId, classId) => navigate(teacherAssignmentsPath(classId), { replace: true })}
    onBack={(classId) => navigate(teacherAssignmentsPath(classId))}
  />
}
