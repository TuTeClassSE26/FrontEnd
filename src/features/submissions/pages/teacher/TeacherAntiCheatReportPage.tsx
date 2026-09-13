import { useParams } from 'react-router-dom'
import { TeacherAntiCheatReportContainer } from '../../components/teacher/anti-cheat/TeacherAntiCheatReportContainer'
export default function TeacherAntiCheatReportPage() {
  const { assignmentId = '' } = useParams()
  return <TeacherAntiCheatReportContainer key={assignmentId} assignmentId={assignmentId} />
}
