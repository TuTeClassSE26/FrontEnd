import { StudentChatScreen } from '../components/student/StudentChatScreen'
import { useStudentChat } from '../hooks/useStudentChat'

export default function StudentChatPage() {
  return <StudentChatScreen flow={useStudentChat()} />
}
