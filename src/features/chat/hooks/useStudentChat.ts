import { useSearchParams } from 'react-router-dom'
import { useStudentClassSelection } from '@/features/enrollments'
import { useProfileDetails } from '@/features/profile'
import { useClassChat } from './useClassChat'

export function useStudentChat() {
  const profile = useProfileDetails()
  const selection = useStudentClassSelection()
  const [params, setParams] = useSearchParams()
  const chat = useClassChat({
    classId: selection.selectedClass?.classId ?? null,
    className: selection.selectedClass?.className ?? '',
    subject: selection.selectedClass?.subjectName ?? '',
    viewer: 'student',
    userId: profile.data?.userId,
    senderName: profile.data?.fullName ?? '',
    extraLoading: selection.query.isLoading || profile.isLoading,
    extraError: selection.query.error instanceof Error ? selection.query.error.message : null,
    onRetry: () => { void selection.query.refetch() },
    requestedConversationId: params.get('conversationId'),
    requestedMessageId: params.get('messageId'),
    onConversationChange: (conversationId, replace) => {
      setParams(current => {
        const next = new URLSearchParams(current)
        if (conversationId) next.set('conversationId', conversationId)
        else next.delete('conversationId')
        if (!conversationId || !replace) next.delete('messageId')
        return next
      }, { replace })
    },
    onRequestedMessageConsumed: () => {
      setParams(current => {
        const next = new URLSearchParams(current)
        next.delete('messageId')
        return next
      }, { replace: true })
    },
  })

  return { thread: chat.thread, selection }
}

export type StudentChatFlow = ReturnType<typeof useStudentChat>
