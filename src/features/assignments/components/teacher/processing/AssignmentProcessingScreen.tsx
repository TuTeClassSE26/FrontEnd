import { AppstoreOutlined, LoadingOutlined } from '@ant-design/icons'
import { Button, Spin } from 'antd'
import type { AssignmentImportJob } from '../../../types/assignmentImport.types'
import { ProcessingErrorPanel } from './ProcessingErrorPanel'
import { ProcessingProgress } from './ProcessingProgress'

interface AssignmentProcessingScreenProps { job: AssignmentImportJob; onBack: () => void; onContinue: () => void }

export function AssignmentProcessingScreen({ job, onBack, onContinue }: AssignmentProcessingScreenProps) {
  return <main className="teacher-assignment-workflow teacher-exam-import teacher-exam-import--state">
    {job.status === 'FAILED' ? <ProcessingErrorPanel job={job} onBack={onBack} onContinue={onContinue} /> : <section className="teacher-exam-import__processing">
      <div className="teacher-exam-import__processing-icon"><Spin indicator={<LoadingOutlined spin />} /></div>
      <p>AI đang xử lý tài liệu</p><h1 title={job.examName}>{job.examName}</h1>
      <span>Bạn có thể chuyển sang trang khác. Tiến độ vẫn được cập nhật trong nền.</span>
      <ProcessingProgress job={job} />
      <div className="teacher-exam-import__processing-actions"><Button icon={<AppstoreOutlined />} onClick={onContinue}>Tiếp tục công việc khác</Button><small>Thanh theo dõi sẽ báo khi đề sẵn sàng.</small></div>
    </section>}
  </main>
}
