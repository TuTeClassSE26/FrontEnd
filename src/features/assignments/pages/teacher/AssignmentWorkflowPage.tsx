import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AssignmentWorkflowContainer, type AssignmentWorkflowStep } from '../../components/teacher/AssignmentWorkflowContainer'
import { teacherAssignmentsPath, teacherAssignmentImportPath } from '@/shared/constants/routes'

export default function AssignmentWorkflowPage() {
  const { jobId = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const classId = searchParams.get('classId')?.trim() || undefined
  const setStep = (step: AssignmentWorkflowStep, replace = false) => {
    const next = new URLSearchParams(searchParams); next.set('step', step); if (classId) next.set('classId', classId)
    setSearchParams(next, { replace })
  }
  return <AssignmentWorkflowContainer
    jobId={jobId}
    requestedClassId={classId}
    requestedStep={searchParams.get('step')}
    onStepChange={setStep}
    onBackToUpload={(targetClassId) => navigate(teacherAssignmentImportPath(targetClassId?.trim() || classId))}
    onBackToAssignments={(targetClassId) => navigate(teacherAssignmentsPath(targetClassId?.trim() || classId))}
  />
}
