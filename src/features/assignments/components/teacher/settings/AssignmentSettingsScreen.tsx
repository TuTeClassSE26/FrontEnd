import { ArrowLeftOutlined, CalendarOutlined, ClockCircleOutlined, SendOutlined } from '@ant-design/icons'
import { Alert, Button, DatePicker, InputNumber, Select, Skeleton } from 'antd'
import dayjs from 'dayjs'
import type { ScheduleSessionDto } from '@/features/schedules'
import type { AssignmentImportStatus } from '../../../types/assignmentImport.types'
import type { AssignmentPublicationDraft } from '../../../types/assignmentPublication.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import type { AssignmentPublicationErrors } from '../../../utils/assignmentPublicationValidation'
import { AssignmentValidationSummary } from './AssignmentValidationSummary'
import { ConfirmAssignmentPublishDialog } from './ConfirmAssignmentPublishDialog'

interface AssignmentSettingsScreenProps {
  status: AssignmentImportStatus
  review: AssignmentReview
  className: string
  subjectName: string
  sessions: ScheduleSessionDto[]
  draft: AssignmentPublicationDraft
  errors: AssignmentPublicationErrors
  sessionLoading: boolean
  sessionError: string | null
  blockingCount: number
  submitError: boolean
  dialogOpen: boolean
  isSubmitting: boolean
  onSessionChange: (sessionId: string) => void
  onDeadlineChange: (deadline: string | null) => void
  onDurationChange: (durationMinutes: number | null) => void
  onCancelDialog: () => void
  onConfirm: () => void
}

interface AssignmentSettingsBackActionProps { status: AssignmentImportStatus; onBackToEditor: () => void }
interface AssignmentSettingsPublishActionProps {
  status: AssignmentImportStatus
  blockingCount: number
  settingsValid: boolean
  isSubmitting: boolean
  onPublishRequest: () => void
}

export function AssignmentSettingsBackAction(props: AssignmentSettingsBackActionProps) {
  if (props.status !== 'REVIEW_REQUIRED') return null
  return <Button icon={<ArrowLeftOutlined />} onClick={props.onBackToEditor}>Quay lại chỉnh sửa</Button>
}

export function AssignmentSettingsPublishAction(props: AssignmentSettingsPublishActionProps) {
  return <Button
    className="teacher-assignment-workflow__publish-cta"
    type="primary"
    icon={<SendOutlined />}
    loading={props.isSubmitting}
    disabled={props.isSubmitting || props.blockingCount > 0 || !props.settingsValid}
    onClick={props.onPublishRequest}
  >
    {props.status === 'VERIFIED' ? 'Thử xuất bản lại' : 'Xác nhận và xuất bản'}
  </Button>
}

function sessionLabel(session: ScheduleSessionDto) {
  const start = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(session.startDateTime))
  return `${start} · ${session.subjectName ?? session.className}`
}

export function AssignmentSettingsScreen(props: AssignmentSettingsScreenProps) {
  return <section className="teacher-assignment-workflow__settings-step">
    <header><span>THIẾT LẬP & XUẤT BẢN</span><h2>Xác nhận thông tin bài kiểm tra</h2><p>Chọn buổi học, hạn làm bài và thời lượng trước khi phát hành cho học sinh.</p></header>
    <div className="teacher-assignment-workflow__settings-layout">
      <section className="teacher-assignment-workflow__settings-summary">
        {props.sessionLoading ? <Skeleton active paragraph={{ rows: 6 }} /> : <dl>
          <div><dt>Loại bài</dt><dd>Kiểm tra</dd></div>
          <div><dt>Tiêu đề</dt><dd title={props.review.job.examName}>{props.review.job.examName}</dd></div>
          <div><dt>Lớp áp dụng</dt><dd>{props.className}</dd></div>
          <div><dt>Môn học</dt><dd>{props.subjectName}</dd></div>
          <div className="is-editable"><dt><CalendarOutlined /> Buổi học</dt><dd>
            <Select
              aria-label="Buổi học"
              value={props.draft.sessionId || undefined}
              placeholder="Chọn buổi học"
              status={props.errors.sessionId ? 'error' : undefined}
              options={props.sessions.map((session) => ({ value: session.sessionId, label: sessionLabel(session) }))}
              onChange={props.onSessionChange}
            />
            {props.errors.sessionId && <small className="teacher-assignment-workflow__field-error">{props.errors.sessionId}</small>}
          </dd></div>
          <div className="is-editable"><dt>Hạn làm bài</dt><dd>
            <DatePicker
              aria-label="Hạn làm bài"
              showTime={{ format: 'HH:mm' }}
              format="DD/MM/YYYY HH:mm"
              value={props.draft.deadline ? dayjs(props.draft.deadline) : null}
              status={props.errors.deadline ? 'error' : undefined}
              placeholder="Chọn hạn làm bài"
              onChange={(value) => props.onDeadlineChange(value?.toISOString() ?? null)}
            />
            {props.errors.deadline && <small className="teacher-assignment-workflow__field-error">{props.errors.deadline}</small>}
          </dd></div>
          <div className="is-editable"><dt><ClockCircleOutlined /> Thời lượng</dt><dd>
            <div className="teacher-assignment-workflow__duration-input">
              <InputNumber
                aria-label="Thời lượng làm bài"
                min={1}
                precision={0}
                value={props.draft.durationMinutes}
                status={props.errors.durationMinutes ? 'error' : undefined}
                placeholder="Không giới hạn"
                onChange={(value) => props.onDurationChange(typeof value === 'number' ? value : null)}
              />
              <span>phút</span>
            </div>
            <small className={props.errors.durationMinutes ? 'teacher-assignment-workflow__field-error' : 'teacher-assignment-workflow__field-note'}>
              {props.errors.durationMinutes ?? 'Để trống nếu bài kiểm tra không giới hạn thời gian.'}
            </small>
          </dd></div>
        </dl>}
        {props.sessionError && <Alert showIcon type="error" message="Không thể tải danh sách buổi học" description={props.sessionError} />}
      </section>
      <AssignmentValidationSummary review={props.review} />
    </div>
    {props.blockingCount > 0 && <Alert showIcon type="error" message={`${props.blockingCount} lỗi đang khóa xuất bản`} description="Vui lòng quay lại chỉnh sửa những câu hỏi chưa hợp lệ trước khi xuất bản." />}
    {props.submitError && <Alert showIcon type="error" message="Chưa thể xuất bản bài kiểm tra" description={props.status === 'VERIFIED' ? 'Đề đã được xác nhận. Bạn có thể điều chỉnh thiết lập và thử xuất bản lại.' : 'Vui lòng kiểm tra kết nối và thử lại.'} />}
    <ConfirmAssignmentPublishDialog open={props.dialogOpen} loading={props.isSubmitting} examName={props.review.job.examName} warningCount={props.review.reviewIssues.filter((issue) => issue.severity !== 'ERROR').length} requiresVerification={props.status === 'REVIEW_REQUIRED'} onCancel={props.onCancelDialog} onConfirm={props.onConfirm} />
  </section>
}
