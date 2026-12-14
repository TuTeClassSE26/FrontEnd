import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { useClassSettingsQuery, useCreateClassOptions, useTeacherClasses, pickDefaultTeacherClass } from '@/features/classes'
import { curriculumApi } from '@/features/curriculum/curriculum.api'
import { useScheduleCalendar } from '@/features/schedules'
import { useQuery } from '@tanstack/react-query'
import { env } from '@/config/env.config'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useAssignmentUpload } from '../../../hooks/teacher/useAssignmentUpload'
import type { CreateAssignmentImportInput } from '../../../types/assignmentImport.types'
import { AssignmentUploadScreen } from './AssignmentUploadScreen'

interface AssignmentUploadContainerProps {
  requestedClassId: string | null
  requestedSessionId: string | null
  onClassChange: (classId: string, replace?: boolean) => void
  onUploaded: (jobId: string, classId: string) => void
  onBack: (classId?: string) => void
}

export function AssignmentUploadContainer(props: AssignmentUploadContainerProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [textbookSeriesId, setTextbookSeriesId] = useState<string | null>(null)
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
  const upload = useAssignmentUpload()
  const subjectId = classDetailQuery.data?.subject.subjectId
  const gradeId = classDetailQuery.data?.gradeLevel
  const seriesQuery = useQuery({
    queryKey: ['curriculum-series', subjectId, gradeId],
    queryFn: () => curriculumApi.listSeries(subjectId!, gradeId!),
    enabled: Boolean(subjectId && gradeId),
  })
  useEffect(() => {
    const series = seriesQuery.data ?? []
    if (series.length === 0) {
      setTextbookSeriesId(null)
      return
    }
    setTextbookSeriesId((current) => current && series.some((item) => item.textbookSeriesId === current)
      ? current
      : series[0].textbookSeriesId)
  }, [seriesQuery.data])

  useEffect(() => {
    if (selectedClassId && props.requestedClassId !== selectedClassId) props.onClassChange(selectedClassId, true)
  }, [props.onClassChange, props.requestedClassId, selectedClassId])

  const submit = async (input: CreateAssignmentImportInput) => {
    try {
      setErrorMessage(null)
      const result = await upload.mutateAsync(input)
      props.onUploaded(result.jobId, input.classId)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Không thể tải tài liệu lên.'))
    }
  }

  return <AssignmentUploadScreen
    classes={classesQuery.data ?? []}
    selectedClassId={selectedClassId}
    classDetail={classDetailQuery.data}
    gradeLevelLabel={gradeLevelLabel}
    sessions={sessions}
    initialSessionId={initialSessionId}
    sessionErrorMessage={initialSessionError}
    maxSizeMb={env.examMaxUploadMb}
    isLoadingClasses={classesQuery.isLoading}
    isLoadingClassDetail={classDetailQuery.isLoading}
    isLoadingGradeLevels={classOptionsQuery.isLoading && !gradeLevelLabel}
    isLoadingSessions={sessionsQuery.isLoading}
    series={seriesQuery.data ?? []}
    selectedSeriesId={textbookSeriesId}
    isLoadingSeries={seriesQuery.isLoading}
    isSubmitting={upload.isPending}
    errorMessage={errorMessage
      ?? (classDetailQuery.error ? getApiErrorMessage(classDetailQuery.error, 'Không thể tải thông tin lớp.') : null)
      ?? (sessionsQuery.error ? getApiErrorMessage(sessionsQuery.error, 'Không thể tải danh sách buổi học.') : null)}
    gradeLevelError={gradeLevelError}
    onClassChange={props.onClassChange}
    onSeriesChange={setTextbookSeriesId}
    onSubmit={submit}
    onBack={() => props.onBack(selectedClassId ?? undefined)}
  />
}
