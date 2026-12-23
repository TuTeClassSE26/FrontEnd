import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { useClassSettingsQuery, useCreateClassOptions, useTeacherClasses, pickDefaultTeacherClass } from '@/features/classes'
import { useScheduleCalendar } from '@/features/schedules'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useAssignmentAiGenerate } from '../../../hooks/teacher/useAssignmentAiGenerate'
import type { CreateAssignmentAiGenerateInput } from '../../../types/assignmentImport.types'
import { AssignmentAiGenerateForm } from './AssignmentAiGenerateForm'

interface AssignmentAiGenerateContainerProps {
  requestedClassId: string | null
  requestedSessionId: string | null
  onClassChange: (classId: string, replace?: boolean) => void
  onSubmitted: (jobId: string, classId: string) => void
  onBack: (classId?: string) => void
}

export function AssignmentAiGenerateContainer(props: AssignmentAiGenerateContainerProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const classesQuery = useTeacherClasses()
  const selectedClassId = classesQuery.data?.some((item) => item.classId === props.requestedClassId)
    ? props.requestedClassId
    : pickDefaultTeacherClass(classesQuery.data)?.classId ?? null
  const classDetailQuery = useClassSettingsQuery(selectedClassId ?? undefined)
  const classOptionsQuery = useCreateClassOptions(Boolean(selectedClassId))
  const gradeLevelLabel = useMemo(() => {
    const gradeLevel = classDetailQuery.data?.gradeLevel
    if (!gradeLevel) return ''
    const option = classOptionsQuery.data?.gradeLevels.find((item) => item.value === gradeLevel)
    return option?.displayLabel || option?.label || ''
  }, [classDetailQuery.data?.gradeLevel, classOptionsQuery.data?.gradeLevels])
  const gradeLevelError = selectedClassId && !classOptionsQuery.isLoading && !gradeLevelLabel
    ? classOptionsQuery.error
      ? 'Không thể tải tên khối lớp.'
      : 'Không tìm thấy khối lớp tương ứng.'
    : null
  const startDate = useMemo(() => dayjs().startOf('day').toISOString(), [])
  const endDate = useMemo(() => dayjs().add(180, 'day').endOf('day').toISOString(), [])
  const sessionsQuery = useScheduleCalendar(startDate, endDate, selectedClassId ?? undefined, Boolean(selectedClassId))
  const sessions = useMemo(() => (sessionsQuery.data?.sessions ?? []).filter((session) =>
    session.classId === selectedClassId
    && session.status === 'Scheduled'
    && new Date(session.startDateTime).getTime() > Date.now()
  ), [selectedClassId, sessionsQuery.data?.sessions])
  const initialSessionId = useMemo(() => {
    if (!props.requestedSessionId) return null
    if (sessionsQuery.isLoading) return props.requestedSessionId
    return sessions.some((session) => session.sessionId === props.requestedSessionId)
      ? props.requestedSessionId
      : null
  }, [props.requestedSessionId, sessions, sessionsQuery.isLoading])
  const initialSessionError = props.requestedSessionId
    && !sessionsQuery.isLoading
    && !initialSessionId
    ? 'Buổi học được chọn không còn khả dụng. Vui lòng chọn buổi học tương lai khác.'
    : null
  const generate = useAssignmentAiGenerate()

  useEffect(() => {
    if (selectedClassId && props.requestedClassId !== selectedClassId) props.onClassChange(selectedClassId, true)
  }, [props.onClassChange, props.requestedClassId, selectedClassId])

  const submit = async (input: CreateAssignmentAiGenerateInput) => {
    try {
      setErrorMessage(null)
      const result = await generate.mutateAsync(input)
      props.onSubmitted(result.jobId, input.classId)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Không thể tạo đề bằng AI.'))
    }
  }

  return (
    <AssignmentAiGenerateForm
      classes={classesQuery.data ?? []}
      selectedClassId={selectedClassId}
      classDetail={classDetailQuery.data}
      gradeLevelLabel={gradeLevelLabel}
      sessions={sessions}
      initialSessionId={initialSessionId}
      sessionErrorMessage={initialSessionError}
      isLoadingClasses={classesQuery.isLoading}
      isLoadingClassDetail={classDetailQuery.isLoading}
      isLoadingGradeLevels={classOptionsQuery.isLoading && !gradeLevelLabel}
      isLoadingSessions={sessionsQuery.isLoading}
      isSubmitting={generate.isPending}
      errorMessage={errorMessage
        ?? (classDetailQuery.error ? getApiErrorMessage(classDetailQuery.error, 'Không thể tải thông tin lớp.') : null)
        ?? (sessionsQuery.error ? getApiErrorMessage(sessionsQuery.error, 'Không thể tải danh sách buổi học.') : null)}
      gradeLevelError={gradeLevelError}
      onClassChange={props.onClassChange}
      onSubmit={submit}
      onBack={() => props.onBack(selectedClassId ?? undefined)}
    />
  )
}
