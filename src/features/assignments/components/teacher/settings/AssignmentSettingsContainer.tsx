import { message } from 'antd'
import dayjs from 'dayjs'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useScheduleCalendar } from '@/features/schedules'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { usePublishAssignment } from '../../../hooks/teacher/usePublishAssignment'
import { useVerifyAssignment } from '../../../hooks/teacher/useVerifyAssignment'
import { getAssignmentPublicationDraft, removeAssignmentPublicationDraft, saveAssignmentPublicationDraft } from '../../../services/assignmentPublicationDraftStorage'
import type { AssignmentImportStatus } from '../../../types/assignmentImport.types'
import type { AssignmentPublicationFormValue, PublishAssignmentInput } from '../../../types/assignmentPublication.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { isAssignmentQuestionValid, validatePublication } from '../../../utils/assignmentValidation'
import { AssignmentSettingsBackAction, AssignmentSettingsPublishAction, AssignmentSettingsScreen } from './AssignmentSettingsScreen'

interface AssignmentSettingsContainerProps {
  jobId: string
  status: AssignmentImportStatus
  review: AssignmentReview
  className: string
  onBackToEditor: () => void
  onPublished: () => void
  render: (screen: ReactNode, actions: { leading: ReactNode; trailing: ReactNode }) => ReactNode
}

function initialValue(jobId: string, review: AssignmentReview): AssignmentPublicationFormValue {
  return getAssignmentPublicationDraft(jobId) ?? {
    assignmentType: 'EXAM',
    title: review.job.examName,
    description: '',
    sessionId: null,
    durationMinutes: 45,
    deadline: null,
    allowLateSubmission: false,
  }
}

export function AssignmentSettingsContainer({ jobId, status, review, className, onBackToEditor, onPublished, render }: AssignmentSettingsContainerProps) {
  const [value, setValue] = useState(() => initialValue(jobId, review))
  const [submitted, setSubmitted] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitError, setSubmitError] = useState(false)
  const startDate = useMemo(() => dayjs().subtract(30, 'day').startOf('day').toISOString(), [])
  const endDate = useMemo(() => dayjs().add(180, 'day').endOf('day').toISOString(), [])
  const sessionsQuery = useScheduleCalendar(startDate, endDate, review.job.classId)
  const verify = useVerifyAssignment(jobId)
  const publish = usePublishAssignment(jobId, review.job.classId)
  const errors = validatePublication(value)
  const blockingCount = useMemo(() => review.questions.filter((question) => !isAssignmentQuestionValid(question)).length
    + review.reviewIssues.filter((issue) => issue.severity === 'ERROR').length, [review.questions, review.reviewIssues])
  const isSubmitting = verify.isPending || publish.isPending
  const sessions = useMemo(() => (sessionsQuery.data?.sessions ?? [])
    .filter((session) => session.classId === review.job.classId && session.status !== 'Cancelled')
    .sort((left, right) => new Date(left.startDateTime).getTime() - new Date(right.startDateTime).getTime()), [review.job.classId, sessionsQuery.data?.sessions])

  useEffect(() => saveAssignmentPublicationDraft(jobId, value), [jobId, value])

  const submit = async (input: PublishAssignmentInput) => {
    try {
      if (status === 'REVIEW_REQUIRED') await verify.mutateAsync()
      await publish.mutateAsync(input)
      removeAssignmentPublicationDraft(jobId)
      void message.success('Đã xác nhận và xuất bản bài tập.')
      onPublished()
    } catch (error) {
      void message.error(getApiErrorMessage(error, status === 'REVIEW_REQUIRED' && !verify.isSuccess
        ? 'Không thể xác nhận đề.'
        : 'Không thể xuất bản bài tập. Bạn có thể thử lại mà không cần xác nhận đề lần nữa.'))
      throw error
    }
  }

  const openDialog = () => {
    setSubmitted(true)
    setSubmitError(false)
    if (Object.keys(errors).length === 0 && blockingCount === 0) setDialogOpen(true)
  }
  const confirm = async () => {
    try {
      await submit({
        classId: review.job.classId,
        assignmentType: value.assignmentType,
        title: value.title.trim(),
        description: value.description.trim() || null,
        sessionId: value.sessionId,
        durationMinutes: value.assignmentType === 'EXAM' ? value.durationMinutes : null,
        deadline: value.deadline,
        allowLateSubmission: Boolean(value.deadline) && value.allowLateSubmission,
      })
      setDialogOpen(false)
    } catch {
      setDialogOpen(false)
      setSubmitError(true)
    }
  }

  const screen = <AssignmentSettingsScreen
    status={status}
    review={review}
    className={className}
    sessions={sessions}
    sessionsLoading={sessionsQuery.isLoading}
    sessionsError={sessionsQuery.isError ? getApiErrorMessage(sessionsQuery.error, 'Không thể tải danh sách buổi học.') : null}
    value={value}
    errors={submitted ? errors : {}}
    blockingCount={blockingCount}
    submitError={submitError}
    dialogOpen={dialogOpen}
    isSubmitting={isSubmitting}
    onChange={setValue}
    onCancelDialog={() => setDialogOpen(false)}
    onConfirm={() => void confirm()}
  />
  const actions = {
    leading: <AssignmentSettingsBackAction status={status} onBackToEditor={onBackToEditor} />,
    trailing: <AssignmentSettingsPublishAction status={status} blockingCount={blockingCount} isSubmitting={isSubmitting} onPublishRequest={openDialog} />,
  }
  return render(screen, actions)
}
