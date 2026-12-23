import { useQueryClient } from '@tanstack/react-query'
import { message } from 'antd'
import axios from 'axios'
import { useMemo, useState, type ReactNode } from 'react'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useAssignmentPublicationSettings } from '../../../hooks/teacher/useAssignmentPublicationSettings'
import { usePublishAssignment } from '../../../hooks/teacher/usePublishAssignment'
import { useUnconfirmedQuestions } from '../../../hooks/teacher/useUnconfirmedQuestions'
import { essaysWithoutRubric } from '../../../utils/essayRubricPresence'
import { useVerifyAssignment } from '../../../hooks/teacher/useVerifyAssignment'
import { useReopenAssignmentReview } from '../../../hooks/teacher/useReopenAssignmentReview'
import type { AssignmentImportStatus } from '../../../types/assignmentImport.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { assignmentQueryKeys } from '../../../hooks/assignmentQueryKeys'
import { isAssignmentQuestionValid, listTeacherReviewIssues } from '../../../utils/assignmentValidation'
import { isAssignmentScoreDistributionValid } from '../../../utils/assignmentScoreDistribution'
import { AssignmentSettingsBackAction, AssignmentSettingsPublishAction, AssignmentSettingsScreen } from './AssignmentSettingsScreen'

interface AssignmentSettingsContainerProps {
  jobId: string
  status: AssignmentImportStatus
  review: AssignmentReview
  classId: string
  className: string
  subjectName: string
  onBackToEditor: () => void
  onReopened?: () => void
  onPublished: (classId: string) => void
  render: (screen: ReactNode, actions: { leading: ReactNode; trailing: ReactNode }) => ReactNode
}

export function AssignmentSettingsContainer(props: AssignmentSettingsContainerProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitError, setSubmitError] = useState<{ message: string; code?: string } | null>(null)
  const queryClient = useQueryClient()
  const settings = useAssignmentPublicationSettings({
    jobId: props.jobId,
    classId: props.classId,
    initialSessionId: props.review.sessionId,
    initialDurationMinutes: props.review.durationMinutes,
    initialExamName: props.review.job.examName,
  })
  const setExamName = (examName: string) => {
    settings.setExamName(examName)
    queryClient.setQueryData<AssignmentReview>(assignmentQueryKeys.importReview(props.jobId), (current) =>
      current ? { ...current, job: { ...current.job, examName } } : current)
  }
  const verify = useVerifyAssignment(props.jobId)
  const publish = usePublishAssignment(props.jobId)
  const reopen = useReopenAssignmentReview()
  const issueCount = useMemo(() => props.review.questions.filter((question) => !isAssignmentQuestionValid(question)).length
    + listTeacherReviewIssues(props.review.reviewIssues, props.review.questions).length, [props.review.questions, props.review.reviewIssues])
  const scoreContractValid = useMemo(() => isAssignmentScoreDistributionValid(props.review.questions.map((question) => ({
    questionId: question.questionId,
    orderIndex: question.orderIndex ?? 0,
    score: question.score ?? 0,
  }))), [props.review.questions])
  const isSubmitting = verify.isPending || publish.isPending
  const essayWithoutRubricNumbers = useMemo(() => essaysWithoutRubric(props.review.questions), [props.review.questions])
  const { unconfirmedQuestionNumbers } = useUnconfirmedQuestions(
    props.jobId,
    props.review.questions,
    props.status === 'REVIEW_REQUIRED' || props.status === 'VERIFIED',
  )

  const reopenForEditing = async () => {
    try {
      await reopen.mutateAsync({ jobId: props.jobId, classId: props.classId })
      props.onReopened?.()
    } catch (error) {
      void message.error(getApiErrorMessage(error, 'Không thể mở lại đề để chỉnh sửa.'))
    }
  }

  const confirm = async () => {
    if (!settings.publishInput) return
    try {
      if (props.status === 'REVIEW_REQUIRED') await verify.mutateAsync()
      const published = await publish.mutateAsync(settings.publishInput)
      try {
        localStorage.removeItem(`tuteclass_assignment_draft_${props.jobId}`)
      } catch {
        // Ignore errors
      }
      setDialogOpen(false)
      void message.success('Đã xác nhận và xuất bản bài kiểm tra.')
      props.onPublished(published.classId)
    } catch (error) {
      await settings.applyPublishError(error)
      setDialogOpen(false)
      const errorMessage = getApiErrorMessage(error, props.status === 'REVIEW_REQUIRED' && !verify.isSuccess
        ? 'Không thể xác nhận đề.'
        : 'Không thể xuất bản bài kiểm tra. Bạn có thể thử lại mà không cần xác nhận đề lần nữa.')
      const errorCode = axios.isAxiosError<{ code?: string }>(error) ? error.response?.data?.code : undefined
      setSubmitError({ message: errorMessage, code: errorCode })
      void message.error(errorMessage)
    }
  }

  const screen = <AssignmentSettingsScreen
    status={props.status}
    review={props.review}
    className={props.className}
    subjectName={props.subjectName}
    sessions={settings.availableSessions}
    draft={settings.draft}
    examName={settings.draft.examName ?? ''}
    onExamNameChange={setExamName}
    errors={settings.errors}
    sessionLoading={settings.isLoading}
    sessionError={settings.error ? getApiErrorMessage(settings.error, 'Không thể tải danh sách buổi học.') : null}
    issueCount={issueCount}
    submitError={submitError}
    unconfirmedQuestionNumbers={unconfirmedQuestionNumbers}
    essayWithoutRubricNumbers={essayWithoutRubricNumbers}
    dialogOpen={dialogOpen}
    isSubmitting={isSubmitting}
    onSessionChange={settings.selectSession}
    onDeadlineChange={settings.setDeadline}
    onDurationChange={settings.setDurationMinutes}
    onCancelDialog={() => setDialogOpen(false)}
    onConfirm={() => void confirm()}
  />

  return props.render(screen, {
    leading: <AssignmentSettingsBackAction status={props.status} onBackToEditor={props.onBackToEditor} onReopenReview={() => void reopenForEditing()} reopening={reopen.isPending} />,
    trailing: <AssignmentSettingsPublishAction
      status={props.status}
      settingsValid={settings.isValid && scoreContractValid}
      isSubmitting={isSubmitting}
      onPublishRequest={() => { setSubmitError(null); setDialogOpen(true) }}
    />,
  })
}
