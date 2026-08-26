import { CheckCircleFilled, ClockCircleOutlined, LoadingOutlined } from '@ant-design/icons'
import { Progress } from 'antd'
import type { AssignmentImportJob, AssignmentImportStage } from '../../../types/assignmentImport.types'

const steps: Array<{ stage: AssignmentImportStage; label: string }> = [
  { stage: 'UPLOAD', label: 'Tải tài liệu lên' },
  { stage: 'QUEUED', label: 'Đưa vào hàng đợi' },
  { stage: 'PREVIEW', label: 'Tạo bản xem trước' },
  { stage: 'EXTRACTION', label: 'Trích xuất nội dung' },
  { stage: 'AI_PROCESSING', label: 'AI phân tích câu hỏi' },
  { stage: 'VALIDATION', label: 'Kiểm tra kết quả' },
]
const order: AssignmentImportStage[] = [...steps.map((item) => item.stage), 'COMPLETED']

export function ProcessingProgress({ job }: { job: AssignmentImportJob }) {
  const current = order.indexOf(job.currentStage)
  return <>
    <div className="teacher-exam-import__progress-copy"><strong>{steps[Math.max(0, Math.min(current, steps.length - 1))]?.label}</strong><b>{job.progress}%</b></div>
    <Progress percent={job.progress} showInfo={false} strokeColor="#ff5d13" trailColor="#f2e3cf" />
    <ol>{steps.map((step, index) => {
      const done = current > index
      const active = current === index
      return <li className={done ? 'is-done' : active ? 'is-active' : ''} key={step.stage}>
        {done ? <CheckCircleFilled /> : active ? <LoadingOutlined spin /> : <ClockCircleOutlined />}<span>{step.label}</span>
      </li>
    })}</ol>
  </>
}
