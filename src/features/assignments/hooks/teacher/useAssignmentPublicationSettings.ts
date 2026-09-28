import dayjs from 'dayjs'
import { useEffect, useMemo, useState } from 'react'
import { useScheduleCalendar } from '@/features/schedules'
import { mapAssignmentPublicationError } from '../../services/assignmentPublicationErrorMapper'
import {
  getAssignmentPublicationDraft,
  saveAssignmentPublicationDraft,
} from '../../services/assignmentPublicationDraftStorage'
import type { AssignmentPublicationDraft } from '../../types/assignmentPublication.types'
import type { AssignmentPublicationErrors } from '../../types/assignmentPublication.types'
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
  initialExamName?: string
}

function omitServerErrors(
  current: AssignmentPublicationErrors,
  fields: Array<keyof AssignmentPublicationErrors>,
) {
  const next = { ...current }
  fields.forEach((field) => delete next[field])
  return next
}

export function useAssignmentPublicationSettings(options: UseAssignmentPublicationSettingsOptions) {
  const rangeStart = useMemo(() => dayjs().toISOString(), [])
  const rangeEnd = useMemo(() => dayjs().add(180, 'day').endOf('day').toISOString(), [])
  const sessionsQuery = useScheduleCalendar(rangeStart, rangeEnd, options.classId, Boolean(options.classId))
  const [draft, setDraft] = useState<AssignmentPublicationDraft>(() => {
    const stored = getAssignmentPublicationDraft(options.jobId)
    return {
      sessionId: stored?.sessionId ?? options.initialSessionId,
      deadline: stored?.deadline ?? null,
      durationMinutes: stored ? stored.durationMinutes : options.initialDurationMinutes,
      examName: stored?.examName?.trim() || options.initialExamName?.trim() || '',
    }
  })
  const [serverErrors, setServerErrors] = useState<AssignmentPublicationErrors>({})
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

  const clientErrors = useMemo(() => validateAssignmentPublicationDraft(draft, availableSessions), [availableSessions, draft])
  const errors = useMemo(() => ({ ...clientErrors, ...serverErrors }), [clientErrors, serverErrors])
  const isValid = !Object.values(errors).some(Boolean)

  const selectSession = (sessionId: string) => {
    const session = availableSessions.find((item) => item.sessionId === sessionId)
    setServerErrors((current) => omitServerErrors(current, ['sessionId', 'deadline']))
    setDraft((current) => ({ ...current, sessionId, deadline: session?.endDateTime ?? null }))
  }

  const applyPublishError = async (error: unknown) => {
    const mapped = mapAssignmentPublicationError(error)
    if (!mapped) return false
    setServerErrors(mapped.fieldErrors)
    if (mapped.clearSelectedSession) {
      setDraft((current) => ({ ...current, sessionId: '', deadline: null }))
    }
    if (mapped.refreshSessions) await sessionsQuery.refetch()
    return true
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
    setDeadline: (deadline: string | null) => {
      setServerErrors((current) => omitServerErrors(current, ['deadline']))
      setDraft((current) => ({ ...current, deadline }))
    },
    setDurationMinutes: (durationMinutes: number | null) => {
      setServerErrors((current) => omitServerErrors(current, ['durationMinutes']))
      setDraft((current) => ({ ...current, durationMinutes }))
    },
    setExamName: (examName: string) => {
      setServerErrors((current) => omitServerErrors(current, ['examName']))
      setDraft((current) => ({ ...current, examName }))
    },
    applyPublishError,
    publishInput: isValid ? toPublishAssignmentInput(draft) : null,
  }
}
