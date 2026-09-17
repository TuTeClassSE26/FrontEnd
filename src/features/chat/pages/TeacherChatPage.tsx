import { useSearchParams } from 'react-router-dom'
import { TeacherChatScreen } from '../components/teacher/TeacherChatScreen'
import { useTeacherChat } from '../hooks/useTeacherChat'

export default function TeacherChatPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const flow = useTeacherChat({
    requestedClassId: searchParams.get('classId'),
    requestedConversationId: searchParams.get('conversationId'),
    requestedMessageId: searchParams.get('messageId'),
    onClassChange: (classId, replace) => {
      setSearchParams(current => {
        const next = new URLSearchParams(current)
        next.set('classId', classId)
        if (!replace) {
          next.delete('conversationId')
          next.delete('messageId')
        }
        return next
      }, { replace })
    },
    onConversationChange: (conversationId, replace) => {
      setSearchParams(current => {
        const next = new URLSearchParams(current)
        if (conversationId) next.set('conversationId', conversationId)
        else next.delete('conversationId')
        if (!conversationId || !replace) next.delete('messageId')
        return next
      }, { replace })
    },
    onRequestedMessageConsumed: () => {
      setSearchParams(current => {
        const next = new URLSearchParams(current)
        next.delete('messageId')
        return next
      }, { replace: true })
    },
  })
  return <TeacherChatScreen flow={flow} />
}
