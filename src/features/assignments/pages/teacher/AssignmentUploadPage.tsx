import { useNavigate, useSearchParams } from 'react-router-dom'
import { AssignmentUploadContainer } from '../../components/teacher/upload/AssignmentUploadContainer'
import { teacherAssignmentsPath, teacherAssignmentWorkflowPath } from '@/shared/constants/routes'

export default function AssignmentUploadPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  return <AssignmentUploadContainer
    requestedClassId={searchParams.get('classId')}
    onClassChange={(classId, replace) => setSearchParams({ classId }, { replace })}
    onUploaded={(jobId, classId) => navigate(teacherAssignmentWorkflowPath(jobId, classId))}
    onBack={(classId) => navigate(teacherAssignmentsPath(classId))}
  />
}
