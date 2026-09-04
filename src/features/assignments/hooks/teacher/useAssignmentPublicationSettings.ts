import dayjs from 'dayjs'
import { useEffect, useMemo, useState } from 'react'
import { useScheduleCalendar } from '@/features/schedules'
import {
  getAssignmentPublicationDraft,
  saveAssignmentPublicationDraft,
} from '../../services/assignmentPublicationDraftStorage'
import type { AssignmentPublicationDraft } from '../../types/assignmentPublication.types'
import {
  getAvailablePublicationSessions,
  toPublishAssignmentInput,
  validateAssignmentPublicationDraft,
} from '../../utils/assignmentPublicationValidation'

interface UseAssignmentPublicationSettingsOptions {
  jobId: string
  classId: string
  initialSessionId: string
  initialDurationMinutes: number | null
}

export function useAssignmentPublicationSettings(options: UseAssignmentPublicationSettingsOptions) {
  const rangeStart = useMemo(() => dayjs().toISOString(), [])
  const rangeEnd = useMemo(() => dayjs().add(180, 'day').endOf('day').toISOString(), [])
  const sessionsQuery = useScheduleCalendar(rangeStart, rangeEnd, options.classId, Boolean(options.classId))
  const [draft, setDraft] = useState<AssignmentPublicationDraft>(() => getAssignmentPublicationDraft(options.jobId) ?? {
    sessionId: options.initialSessionId,
    deadline: null,
    durationMinutes: options.initialDurationMinutes,
  })
  const availableSessions = useMemo(() => getAvailablePublicationSessions(
    sessionsQuery.data?.sessions ?? [],
    options.classId,
  ), [options.classId, sessionsQuery.data?.sessions])

  useEffect(() => {
    if (sessionsQuery.isLoading || sessionsQuery.isError) return
    setDraft((current) => {
      const selected = availableSessions.find((session) => session.sessionId === current.sessionId)
      if (!selected) return { ...current, sessionId: '', deadline: null }
      return current.deadline ? current : { ...current, deadline: selected.endDateTime }
    })
  }, [availableSessions, sessionsQuery.isError, sessionsQuery.isLoading])

  useEffect(() => {
    saveAssignmentPublicationDraft(options.jobId, draft)
  }, [draft, options.jobId])

  const errors = useMemo(() => validateAssignmentPublicationDraft(draft, availableSessions), [availableSessions, draft])
  const isValid = Object.keys(errors).length === 0

  const selectSession = (sessionId: string) => {
    const session = availableSessions.find((item) => item.sessionId === sessionId)
    setDraft((current) => ({ ...current, sessionId, deadline: session?.endDateTime ?? null }))
  }

  return {
    draft,
    availableSessions,
    selectedSession: availableSessions.find((session) => session.sessionId === draft.sessionId),
    errors,
    isValid,
    isLoading: sessionsQuery.isLoading,
    error: sessionsQuery.error,
    selectSession,
    setDeadline: (deadline: string | null) => setDraft((current) => ({ ...current, deadline })),
    setDurationMinutes: (durationMinutes: number | null) => setDraft((current) => ({ ...current, durationMinutes })),
    publishInput: isValid ? toPublishAssignmentInput(draft) : null,
  }
}
