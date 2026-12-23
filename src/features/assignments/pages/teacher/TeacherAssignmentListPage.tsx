import { useNavigate, useSearchParams } from 'react-router-dom'
import { TeacherAssignmentListContainer } from '../../components/teacher/list/TeacherAssignmentListContainer'
import { teacherAssignmentWorkflowPath, teacherMockPrePublishAssignmentPath, teacherRestoredAssignmentEditorPath } from '@/shared/constants/routes'

export default function TeacherAssignmentListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  return <TeacherAssignmentListContainer requestedClassId={searchParams.get('classId')} onClassChange={(classId, replace) => setSearchParams({ classId }, { replace })} onOpenWorkflow={(jobId, classId) => navigate(teacherAssignmentWorkflowPath(jobId, classId, 'editor'))} onOpenRestoredEditor={(assignmentId, classId) => navigate(teacherRestoredAssignmentEditorPath(assignmentId, classId))} onOpenMockPrePublishDraft={(classId) => navigate(teacherMockPrePublishAssignmentPath(classId))} />
}
