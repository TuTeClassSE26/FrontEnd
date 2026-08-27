import { CloseCircleFilled } from '@ant-design/icons'
import { Alert, Button } from 'antd'
import type { AssignmentImportJob } from '../../../types/assignmentImport.types'

export function ProcessingErrorPanel({ job, onBack, onContinue }: { job: AssignmentImportJob; onBack: () => void; onContinue: () => void }) {
  return <section className="teacher-exam-import__failure">
    <CloseCircleFilled />
    <span className="teacher-exam-import__eyebrow">XỬ LÝ KHÔNG THÀNH CÔNG</span>
    <h1>Không thể phân tích tài liệu</h1>
    <Alert type="error" showIcon message={job.errorMessage ?? 'Quá trình xử lý đã thất bại.'} description={job.errorCode} />
    <div className="teacher-exam-import__failure-actions"><Button type="primary" onClick={onBack}>Chọn tài liệu khác</Button><Button onClick={onContinue}>Quay về bài tập</Button></div>
  </section>
}
