import { useEffect, useState } from 'react'
import { useClassSettingsQuery, useTeacherClasses } from '@/features/classes'
import { env } from '@/config/env.config'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useAssignmentUpload } from '../../../hooks/teacher/useAssignmentUpload'
import type { CreateAssignmentImportInput } from '../../../types/assignmentImport.types'
import { AssignmentUploadScreen } from './AssignmentUploadScreen'

interface AssignmentUploadContainerProps {
  requestedClassId: string | null
  onClassChange: (classId: string, replace?: boolean) => void
  onUploaded: (jobId: string, classId: string) => void
  onBack: (classId?: string) => void
}

export function AssignmentUploadContainer(props: AssignmentUploadContainerProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const classesQuery = useTeacherClasses()
  const selectedClassId = classesQuery.data?.some((item) => item.classId === props.requestedClassId)
    ? props.requestedClassId
    : classesQuery.data?.[0]?.classId ?? null
  const classDetailQuery = useClassSettingsQuery(selectedClassId ?? undefined)
  const upload = useAssignmentUpload()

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
    maxSizeMb={env.examMaxUploadMb}
    isLoadingClasses={classesQuery.isLoading}
    isLoadingClassDetail={classDetailQuery.isLoading}
    isSubmitting={upload.isPending}
    errorMessage={errorMessage ?? (classDetailQuery.error ? getApiErrorMessage(classDetailQuery.error, 'Không thể tải thông tin lớp.') : null)}
    onClassChange={props.onClassChange}
    onSubmit={submit}
    onBack={() => props.onBack(selectedClassId ?? undefined)}
  />
}
