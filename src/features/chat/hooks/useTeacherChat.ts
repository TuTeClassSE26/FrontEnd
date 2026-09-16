import { useEffect, useState } from 'react'
import { useTeacherClassFilter, useTeacherClasses } from '@/features/classes'
import { useProfileDetails } from '@/features/profile'
import { useClassChat } from './useClassChat'

interface UseTeacherChatOptions {
  requestedClassId: string | null
  onClassChange: (classId: string, replace?: boolean) => void
}

export function useTeacherChat({ requestedClassId, onClassChange }: UseTeacherChatOptions) {
  const profile = useProfileDetails()
  const classesQuery = useTeacherClasses()
  const classFilter = useTeacherClassFilter()
  const [isClassDrawerOpen, setClassDrawerOpen] = useState(false)

  const selectedClass = classesQuery.data?.find(item => item.classId === requestedClassId)
    ?? classesQuery.data?.[0]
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
