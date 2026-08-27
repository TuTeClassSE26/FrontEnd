import { ArrowLeftOutlined, CalendarOutlined, ClockCircleOutlined, FileTextOutlined, SendOutlined } from '@ant-design/icons'
import { Alert, Button, Skeleton } from 'antd'
import type { ScheduleSessionDetailDto } from '@/features/schedules'
import type { AssignmentImportStatus } from '../../../types/assignmentImport.types'
import type { AssignmentReview } from '../../../types/assignmentReview.types'
import { AssignmentValidationSummary } from './AssignmentValidationSummary'
import { ConfirmAssignmentPublishDialog } from './ConfirmAssignmentPublishDialog'

interface AssignmentSettingsScreenProps {
  status: AssignmentImportStatus
  review: AssignmentReview
  className: string
  subjectName: string
  session?: ScheduleSessionDetailDto
  sessionLoading: boolean
  sessionError: string | null
  blockingCount: number
  submitError: boolean
  dialogOpen: boolean
  isSubmitting: boolean
  onCancelDialog: () => void
  onConfirm: () => void
}

interface AssignmentSettingsBackActionProps { status: AssignmentImportStatus; onBackToEditor: () => void }
interface AssignmentSettingsPublishActionProps { status: AssignmentImportStatus; blockingCount: number; isSubmitting: boolean; onPublishRequest: () => void }

export function AssignmentSettingsBackAction(props: AssignmentSettingsBackActionProps) {
  if (props.status !== 'REVIEW_REQUIRED') return null
  return <Button icon={<ArrowLeftOutlined />} onClick={props.onBackToEditor}>Quay lại chỉnh sửa</Button>
}

export function AssignmentSettingsPublishAction(props: AssignmentSettingsPublishActionProps) {
  return <Button className="teacher-assignment-workflow__publish-cta" type="primary" icon={<SendOutlined />} loading={props.isSubmitting} disabled={props.isSubmitting || props.blockingCount > 0} onClick={props.onPublishRequest}>
    {props.status === 'VERIFIED' ? 'Thử xuất bản lại' : 'Xác nhận và xuất bản'}
  </Button>
}

function formatDate(value?: string | null) {
  return value ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : 'Chưa có dữ liệu'
}

export function AssignmentSettingsScreen(props: AssignmentSettingsScreenProps) {
  return <section className="teacher-assignment-workflow__settings-step">
    <header><span>THIẾT LẬP & XUẤT BẢN</span><h2>Xác nhận thông tin bài kiểm tra</h2><p>Thông tin dưới đây do Backend áp dụng theo buổi học đã chọn khi tải đề.</p></header>
    <div className="teacher-assignment-workflow__settings-layout">
      <section className="teacher-assignment-workflow__settings-summary">
        {props.sessionLoading ? <Skeleton active paragraph={{ rows: 6 }} /> : <>
          <dl>
            <div><dt>Loại bài</dt><dd>Kiểm tra</dd></div>
            <div><dt>Tiêu đề</dt><dd title={props.review.job.examName}>{props.review.job.examName}</dd></div>
            <div><dt>Lớp áp dụng</dt><dd>{props.session?.className ?? props.className}</dd></div>
            <div><dt>Môn học</dt><dd>{props.session?.subjectName ?? props.subjectName}</dd></div>
            <div><dt><CalendarOutlined /> Buổi học</dt><dd>{formatDate(props.session?.startDateTime)}</dd></div>
            <div><dt>Hạn làm bài</dt><dd>{formatDate(props.session?.endDateTime)}</dd></div>
            <div><dt><ClockCircleOutlined /> Thời lượng</dt><dd>Backend lấy từ đề AI, mặc định 45 phút nếu không có</dd></div>
            <div><dt>Nộp muộn</dt><dd>Không cho phép</dd></div>
          </dl>
          <div className="teacher-assignment-workflow__attachment"><FileTextOutlined /><span><small>Tệp đề gốc</small><strong title={props.review.originalFileName}>{props.review.originalFileName || 'Không có trong status API'}</strong></span></div>
        </>}
        {props.sessionError && <Alert showIcon type="error" message="Không thể tải thông tin buổi học" description={props.sessionError} />}
      </section>
      <AssignmentValidationSummary review={props.review} />
    </div>
    {props.blockingCount > 0 && <Alert showIcon type="error" message={`${props.blockingCount} lỗi đang khóa xuất bản`} description="Backend chỉ hỗ trợ câu hỏi MCQ có đúng một đáp án đúng. Quay lại chỉnh sửa các câu có thể sửa trước khi xuất bản." />}
    {props.submitError && <Alert showIcon type="error" message="Chưa thể xuất bản bài kiểm tra" description={props.status === 'VERIFIED' ? 'Đề đã được xác nhận. Bạn có thể thử xuất bản lại mà không cần xác nhận lần nữa.' : 'Vui lòng kiểm tra kết nối và thử lại.'} />}
    <ConfirmAssignmentPublishDialog open={props.dialogOpen} loading={props.isSubmitting} examName={props.review.job.examName} warningCount={props.review.reviewIssues.filter((issue) => issue.severity !== 'ERROR').length} requiresVerification={props.status === 'REVIEW_REQUIRED'} onCancel={props.onCancelDialog} onConfirm={props.onConfirm} />
  </section>
}
