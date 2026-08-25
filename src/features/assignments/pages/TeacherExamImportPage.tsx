import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useClassSettingsQuery, useTeacherClasses } from '@/features/classes'
import { env } from '@/config/env.config'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { ROUTES, teacherExamImportJobPath } from '@/shared/constants/routes'
import { ExamImportUploadForm } from '../components/exam-import/ExamImportUploadForm'
import { useCreateExamImport } from '../hooks/useExamImport'
import type { CreateExamImportInput } from '../types/examImport.types'
import '../components/exam-import/exam-import.css'

export default function TeacherExamImportPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const classesQuery = useTeacherClasses()
  const requestedClassId = searchParams.get('classId')
  const selectedClassId = classesQuery.data?.some((item) => item.classId === requestedClassId)
    ? requestedClassId
    : classesQuery.data?.[0]?.classId ?? null
  const classDetailQuery = useClassSettingsQuery(selectedClassId ?? undefined)
  const createMutation = useCreateExamImport()

  useEffect(() => {
    if (selectedClassId && requestedClassId !== selectedClassId) setSearchParams({ classId: selectedClassId }, { replace: true })
  }, [requestedClassId, selectedClassId, setSearchParams])

  const submit = async (input: CreateExamImportInput) => {
    try {
      setErrorMessage(null)
      const result = await createMutation.mutateAsync(input)
      navigate(teacherExamImportJobPath(result.jobId, input.classId))
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Không thể tải tài liệu lên.'))
    }
  }

  return (
    <ExamImportUploadForm
      classes={classesQuery.data ?? []}
      selectedClassId={selectedClassId}
      classDetail={classDetailQuery.data}
      maxSizeMb={env.examMaxUploadMb}
      isLoadingClasses={classesQuery.isLoading}
      isLoadingClassDetail={classDetailQuery.isLoading}
      isSubmitting={createMutation.isPending}
      errorMessage={errorMessage ?? (classDetailQuery.error ? getApiErrorMessage(classDetailQuery.error, 'Không thể tải thông tin lớp.') : null)}
      onClassChange={(classId) => setSearchParams({ classId })}
      onSubmit={submit}
      onBack={() => navigate(`${ROUTES.teacherAssignments}${selectedClassId ? `?classId=${encodeURIComponent(selectedClassId)}` : ''}`)}
    />
  )
}

