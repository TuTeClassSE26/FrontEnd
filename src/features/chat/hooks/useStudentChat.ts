import { useStudentClassSelection } from '@/features/enrollments'
import { useProfileDetails } from '@/features/profile'
import { useClassChat } from './useClassChat'

export function useStudentChat() {
  const profile = useProfileDetails()
  const selection = useStudentClassSelection()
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
  })

  return { thread: chat.thread, selection }
}

export type StudentChatFlow = ReturnType<typeof useStudentChat>
