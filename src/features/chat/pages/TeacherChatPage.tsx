import { useSearchParams } from 'react-router-dom'
import { TeacherChatScreen } from '../components/teacher/TeacherChatScreen'
import { useTeacherChat } from '../hooks/useTeacherChat'

export default function TeacherChatPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const flow = useTeacherChat({
    requestedClassId: searchParams.get('classId'),
    onClassChange: (classId, replace) => {
      setSearchParams(current => {
        const next = new URLSearchParams(current)
        next.set('classId', classId)
        return next
      }, { replace })
    },
  })
  return <TeacherChatScreen flow={flow} />
}
