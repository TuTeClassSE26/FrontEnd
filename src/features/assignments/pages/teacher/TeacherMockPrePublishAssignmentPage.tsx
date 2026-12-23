import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTeacherClasses } from '@/features/classes'
import { teacherAssignmentsPath } from '@/shared/constants/routes'
import { MockPrePublishAssignmentEditorContainer } from '../../components/teacher/restored-editor/MockPrePublishAssignmentEditorContainer'

export default function TeacherMockPrePublishAssignmentPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const classId = searchParams.get('classId')?.trim() || ''
  const classesQuery = useTeacherClasses()
  const className = classesQuery.data?.find((item) => item.classId === classId)?.className

  return <MockPrePublishAssignmentEditorContainer
    classId={classId || 'mock-class'}
    className={className}
    onBack={() => navigate(teacherAssignmentsPath(classId || undefined))}
  />
}
