import { message } from 'antd'
import { useMemo, useState, type ReactNode } from 'react'
import { useScheduleSessionDetail } from '@/features/schedules'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { usePublishAssignment } from '../../../hooks/teacher/usePublishAssignment'
import { useVerifyAssignment } from '../../../hooks/teacher/useVerifyAssignment'
import type { AssignmentImportStatus } from '../../../types/assignmentImport.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { isAssignmentQuestionValid } from '../../../utils/assignmentValidation'
import { AssignmentSettingsBackAction, AssignmentSettingsPublishAction, AssignmentSettingsScreen } from './AssignmentSettingsScreen'

interface AssignmentSettingsContainerProps {
  jobId: string
  status: AssignmentImportStatus
  review: AssignmentReview
  className: string
  subjectName: string
  onBackToEditor: () => void
  onPublished: (classId: string) => void
  render: (screen: ReactNode, actions: { leading: ReactNode; trailing: ReactNode }) => ReactNode
}

export function AssignmentSettingsContainer(props: AssignmentSettingsContainerProps) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitError, setSubmitError] = useState(false)
  const sessionQuery = useScheduleSessionDetail(props.review.sessionId)
  const verify = useVerifyAssignment(props.jobId)
  const publish = usePublishAssignment(props.jobId)
  const blockingCount = useMemo(() => props.review.questions.filter((question) => !isAssignmentQuestionValid(question)).length
    + props.review.reviewIssues.filter((issue) => issue.severity === 'ERROR').length, [props.review.questions, props.review.reviewIssues])
  const isSubmitting = verify.isPending || publish.isPending

  const confirm = async () => {
    try {
      if (props.status === 'REVIEW_REQUIRED') await verify.mutateAsync()
      const published = await publish.mutateAsync()
      setDialogOpen(false)
      void message.success('Đã xác nhận và xuất bản bài kiểm tra.')
      props.onPublished(published.classId)
    } catch (error) {
      setDialogOpen(false)
      setSubmitError(true)
      void message.error(getApiErrorMessage(error, props.status === 'REVIEW_REQUIRED' && !verify.isSuccess
        ? 'Không thể xác nhận đề.'
        : 'Không thể xuất bản bài kiểm tra. Bạn có thể thử lại mà không cần xác nhận đề lần nữa.'))
    }
  }

  const screen = <AssignmentSettingsScreen
    status={props.status} review={props.review} className={props.className} subjectName={props.subjectName}
    session={sessionQuery.data} sessionLoading={sessionQuery.isLoading}
    sessionError={sessionQuery.isError ? getApiErrorMessage(sessionQuery.error, 'Không thể tải thông tin buổi học.') : null}
    blockingCount={blockingCount} submitError={submitError} dialogOpen={dialogOpen} isSubmitting={isSubmitting}
    onCancelDialog={() => setDialogOpen(false)} onConfirm={() => void confirm()}
  />
  return props.render(screen, {
    leading: <AssignmentSettingsBackAction status={props.status} onBackToEditor={props.onBackToEditor} />,
    trailing: <AssignmentSettingsPublishAction status={props.status} blockingCount={blockingCount} isSubmitting={isSubmitting} onPublishRequest={() => { setSubmitError(false); setDialogOpen(true) }} />,
  })
}
