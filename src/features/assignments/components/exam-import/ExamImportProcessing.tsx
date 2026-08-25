import { Alert, Button, Progress, Spin } from 'antd'
import { AppstoreOutlined, CheckCircleFilled, ClockCircleOutlined, CloseCircleFilled, LoadingOutlined } from '@ant-design/icons'
import type { ExamImportJob, ExamImportStage } from '../../types/examImport.types'

const steps: Array<{ stage: ExamImportStage; label: string }> = [
  { stage: 'UPLOAD', label: 'Tải tài liệu lên' },
  { stage: 'QUEUED', label: 'Đưa vào hàng đợi' },
  { stage: 'PREVIEW', label: 'Tạo bản xem trước' },
  { stage: 'EXTRACTION', label: 'Trích xuất nội dung' },
  { stage: 'AI_PROCESSING', label: 'AI phân tích câu hỏi' },
  { stage: 'VALIDATION', label: 'Kiểm tra kết quả' },
]

const stageOrder: ExamImportStage[] = ['UPLOAD', 'QUEUED', 'PREVIEW', 'EXTRACTION', 'AI_PROCESSING', 'VALIDATION', 'COMPLETED']

interface ExamImportProcessingProps {
  job: ExamImportJob
  onBack: () => void
  onContinue: () => void
}

export function ExamImportProcessing({ job, onBack, onContinue }: ExamImportProcessingProps) {
  const currentIndex = stageOrder.indexOf(job.currentStage)
  if (job.status === 'FAILED') {
    return (
      <main className="teacher-exam-import teacher-exam-import--state">
        <section className="teacher-exam-import__failure">
          <CloseCircleFilled />
          <span className="teacher-exam-import__eyebrow">XỬ LÝ KHÔNG THÀNH CÔNG</span>
          <h1>Không thể phân tích tài liệu</h1>
          <Alert type="error" showIcon message={job.errorMessage ?? 'Quá trình xử lý đã thất bại.'} description={job.errorCode} />
          <div className="teacher-exam-import__failure-actions">
            <Button type="primary" onClick={onBack}>Chọn tài liệu khác</Button>
            <Button onClick={onContinue}>Quay về bài tập</Button>
          </div>
        </section>
      </main>
    )
  }
  return (
    <main className="teacher-exam-import teacher-exam-import--state">
      <section className="teacher-exam-import__processing">
        <div className="teacher-exam-import__processing-icon"><Spin indicator={<LoadingOutlined spin />} /></div>
        <p>AI đang xử lý tài liệu</p>
        <h1>{job.examName}</h1>
        <span>Bạn không cần chờ tại đây. Tiến độ sẽ tiếp tục được cập nhật khi chuyển sang trang khác.</span>
        <div className="teacher-exam-import__progress-copy"><strong>{steps[Math.max(0, Math.min(currentIndex, steps.length - 1))]?.label}</strong><b>{job.progress}%</b></div>
        <Progress percent={job.progress} showInfo={false} strokeColor="#ff5d13" trailColor="#f2e3cf" />
        <ol>
          {steps.map((step, index) => {
            const done = job.status === 'REVIEW_REQUIRED' || currentIndex > index
            const active = currentIndex === index
            return <li className={done ? 'is-done' : active ? 'is-active' : ''} key={step.stage}>{done ? <CheckCircleFilled /> : active ? <LoadingOutlined spin /> : <ClockCircleOutlined />}<span>{step.label}</span></li>
          })}
        </ol>
        <div className="teacher-exam-import__processing-actions">
          <Button icon={<AppstoreOutlined />} onClick={onContinue}>Tiếp tục công việc khác</Button>
          <small>Thanh theo dõi sẽ báo cho bạn ngay khi đề sẵn sàng.</small>
        </div>
      </section>
    </main>
  )
}
