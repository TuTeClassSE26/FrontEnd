import { useEffect, useState } from 'react'
import { pickDefaultTeacherClass, useTeacherClassFilter, useTeacherClasses } from '@/features/classes'
import { useProfileDetails } from '@/features/profile'
import { useClassChat } from './useClassChat'

interface UseTeacherChatOptions {
  requestedClassId: string | null
  requestedConversationId?: string | null
  requestedMessageId?: string | null
  onClassChange: (classId: string, replace?: boolean) => void
  onConversationChange?: (conversationId: string | null, replace?: boolean) => void
  onRequestedMessageConsumed?: () => void
}

export function useTeacherChat({
  requestedClassId,
  requestedConversationId,
  requestedMessageId,
  onClassChange,
  onConversationChange,
  onRequestedMessageConsumed,
}: UseTeacherChatOptions) {
  const profile = useProfileDetails()
  const classesQuery = useTeacherClasses()
  const classFilter = useTeacherClassFilter()
  const [isClassDrawerOpen, setClassDrawerOpen] = useState(false)

  const selectedClass = classesQuery.data?.find(item => item.classId === requestedClassId)
    ?? pickDefaultTeacherClass(classesQuery.data)
    ?? null

  useEffect(() => {
    if (selectedClass && requestedClassId !== selectedClass.classId) onClassChange(selectedClass.classId, true)
  }, [onClassChange, requestedClassId, selectedClass])

  const chat = useClassChat({
    classId: selectedClass?.classId ?? null,
    className: selectedClass?.className ?? '',
    subject: selectedClass?.className ?? '',
    viewer: 'teacher',
    userId: profile.data?.userId,
    senderName: profile.data?.fullName ?? '',
    extraLoading: classesQuery.isLoading || profile.isLoading,
    extraError: classesQuery.error instanceof Error ? classesQuery.error.message : null,
    onRetry: () => { void classesQuery.refetch() },
    requestedConversationId,
    requestedMessageId,
    onConversationChange,
    onRequestedMessageConsumed,
  })

  return {
    thread: chat.thread,
    classes: classesQuery.data ?? [],
    selectedClass,
    classFilter,
    isClassDrawerOpen,
    openClassDrawer: () => setClassDrawerOpen(true),
    closeClassDrawer: () => setClassDrawerOpen(false),
    selectClass: (classId: string) => {
      onClassChange(classId)
      setClassDrawerOpen(false)
    },
  }
}

export type TeacherChatFlow = ReturnType<typeof useTeacherChat>
