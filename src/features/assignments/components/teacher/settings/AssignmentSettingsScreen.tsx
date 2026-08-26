import { ArrowLeftOutlined, SendOutlined } from '@ant-design/icons'
import { Alert, Button } from 'antd'
import type { ScheduleSessionDto } from '@/features/schedules'
import type { AssignmentImportStatus } from '../../../types/assignmentImport.types'
import type { AssignmentPublicationFormValue } from '../../../types/assignmentPublication.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { AssignmentSettingsForm } from './AssignmentSettingsForm'
import { AssignmentValidationSummary } from './AssignmentValidationSummary'
import { ConfirmAssignmentPublishDialog } from './ConfirmAssignmentPublishDialog'

interface AssignmentSettingsScreenProps {
  status: AssignmentImportStatus
  review: AssignmentReview
  className: string
  sessions: ScheduleSessionDto[]
  sessionsLoading: boolean
  sessionsError: string | null
  value: AssignmentPublicationFormValue
  errors: Partial<Record<keyof AssignmentPublicationFormValue, string>>
  blockingCount: number
  submitError: boolean
  dialogOpen: boolean
  isSubmitting: boolean
  onChange: (value: AssignmentPublicationFormValue) => void
  onCancelDialog: () => void
  onConfirm: () => void
}

interface AssignmentSettingsBackActionProps {
  status: AssignmentImportStatus
  onBackToEditor: () => void
}

interface AssignmentSettingsPublishActionProps {
  status: AssignmentImportStatus
  blockingCount: number
  isSubmitting: boolean
  onPublishRequest: () => void
}

export function AssignmentSettingsBackAction(props: AssignmentSettingsBackActionProps) {
  if (props.status !== 'REVIEW_REQUIRED') return null
  return <Button icon={<ArrowLeftOutlined />} onClick={props.onBackToEditor}>Quay lại chỉnh sửa</Button>
}

export function AssignmentSettingsPublishAction(props: AssignmentSettingsPublishActionProps) {
  return <>
    <Button className="teacher-assignment-workflow__publish-cta" type="primary" icon={<SendOutlined />} loading={props.isSubmitting} disabled={props.isSubmitting || props.blockingCount > 0} onClick={props.onPublishRequest}>
      {props.status === 'VERIFIED' ? 'Thử xuất bản lại' : 'Xác nhận và xuất bản'}
    </Button>
  </>
}

export function AssignmentSettingsScreen(props: AssignmentSettingsScreenProps) {
  return <section className="teacher-assignment-workflow__settings-step">
    <header><span>THIẾT LẬP & XUẤT BẢN</span><h2>Thiết lập bài tập</h2><p>Điền thông tin học sinh sẽ thấy trước khi phát hành.</p></header>
    <div className="teacher-assignment-workflow__settings-layout">
      <AssignmentSettingsForm
        className={props.className}
        originalFileName={props.review.originalFileName}
        sessions={props.sessions}
        sessionsLoading={props.sessionsLoading}
        sessionsError={props.sessionsError}
        value={props.value}
        errors={props.errors}
        onChange={props.onChange}
      />
      <AssignmentValidationSummary review={props.review} />
    </div>
    {props.blockingCount > 0 && <Alert showIcon type="error" message={`${props.blockingCount} lỗi đang khóa xuất bản`} description="Quay lại bước chỉnh sửa và xử lý các lỗi này trước khi xuất bản." />}
    {props.submitError && <Alert showIcon type="error" message="Chưa thể xuất bản bài tập" description={props.status === 'VERIFIED' ? 'Đề đã được xác nhận. Bạn có thể bấm Thử xuất bản lại mà không cần xác nhận lần nữa.' : 'Vui lòng kiểm tra kết nối và thử lại.'} />}
    <ConfirmAssignmentPublishDialog open={props.dialogOpen} loading={props.isSubmitting} value={props.value} warningCount={props.review.reviewIssues.filter((issue) => issue.severity !== 'ERROR').length} requiresVerification={props.status === 'REVIEW_REQUIRED'} onCancel={props.onCancelDialog} onConfirm={props.onConfirm} />
  </section>
}
