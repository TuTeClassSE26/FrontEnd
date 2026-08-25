import { Alert, Button, Input, Select, Spin } from 'antd'
import { ArrowLeftOutlined, CheckCircleFilled, CloudUploadOutlined, FileTextOutlined, LockOutlined } from '@ant-design/icons'
import { useRef, useState } from 'react'
import type { ClassSettingsDetail, TeacherOwnedClass } from '@/features/classes'
import type { CreateExamImportInput } from '../../types/examImport.types'
import { validateExamImportFile } from '../../utils/examImportValidation'

interface ExamImportUploadFormProps {
  classes: TeacherOwnedClass[]
  selectedClassId: string | null
  classDetail?: ClassSettingsDetail
  maxSizeMb: number
  isLoadingClasses: boolean
  isLoadingClassDetail: boolean
  isSubmitting: boolean
  errorMessage: string | null
  onClassChange: (classId: string) => void
  onSubmit: (input: CreateExamImportInput) => Promise<void>
  onBack: () => void
}

export function ExamImportUploadForm(props: ExamImportUploadFormProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [examName, setExamName] = useState('')
  const [fileError, setFileError] = useState<string | null>(null)

  const selectFile = (next: File | undefined) => {
    if (!next) return
    const error = validateExamImportFile(next, props.maxSizeMb)
    setFileError(error?.message ?? null)
    setFile(error ? null : next)
    if (!examName && !error) setExamName(next.name.replace(/\.(pdf|docx)$/i, ''))
  }

  const submit = async () => {
    if (!file || !examName.trim() || !props.selectedClassId || !props.classDetail) return
    await props.onSubmit({
      file,
      examName: examName.trim(),
      classId: props.selectedClassId,
      subjectId: props.classDetail.subject.subjectId,
      gradeLevel: props.classDetail.gradeLevel,
    })
  }

  return (
    <main className="teacher-exam-import teacher-exam-import--upload">
      <header className="teacher-exam-import__page-head">
        <button type="button" onClick={props.onBack} aria-label="Quay lại"><ArrowLeftOutlined /></button>
        <div><span>TẠO ĐỀ VỚI AI</span><h1>Tạo bài tập từ tài liệu</h1><p>Tải PDF hoặc DOCX, hệ thống sẽ trích xuất câu hỏi để bạn kiểm tra trước khi giao bài.</p></div>
      </header>
      <div className="teacher-exam-import__upload-layout">
        <section className="teacher-exam-import__upload-card">
          <header><span>1</span><div><h2>Chọn tài liệu</h2><p>Đề gốc dùng để tạo câu hỏi và bản xem trước.</p></div></header>
          <button
            type="button"
            className={`teacher-exam-import__dropzone${file ? ' has-file' : ''}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => { event.preventDefault(); selectFile(event.dataTransfer.files[0]) }}
          >
            <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden onChange={(event) => selectFile(event.target.files?.[0])} />
            <CloudUploadOutlined />
            <strong>{file ? 'Đổi tài liệu khác' : 'Kéo thả hoặc chọn tài liệu'}</strong>
            <span>PDF, DOCX · Tối đa {props.maxSizeMb} MB</span>
          </button>
          {file && <div className="teacher-exam-import__file-card">
            <span><FileTextOutlined /></span>
            <div><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(2)} MB · Sẵn sàng tải lên</small></div>
            <CheckCircleFilled />
          </div>}
          {fileError && <Alert type="error" showIcon message={fileError} />}
          <div className="teacher-exam-import__privacy"><LockOutlined /><div><strong>Tài liệu được xử lý an toàn</strong><span>File chỉ được dùng để tạo đề và không được gửi trực tiếp từ FE tới dịch vụ AI.</span></div></div>
        </section>
        <section className="teacher-exam-import__settings-card">
          <header><span>2</span><div><h2>Thông tin bài tập</h2><p>Thông tin môn và khối được lấy theo lớp đã chọn.</p></div></header>
          <label>Tên bài tập<Input value={examName} maxLength={200} placeholder="Ví dụ: Kiểm tra chương 3" onChange={(event) => setExamName(event.target.value)} /></label>
          <label>Lớp áp dụng<Select loading={props.isLoadingClasses} value={props.selectedClassId ?? undefined} placeholder="Chọn lớp học" options={props.classes.map((item) => ({ value: item.classId, label: item.className }))} onChange={props.onClassChange} /></label>
          <div className="teacher-exam-import__readonly-grid">
            <label>Môn học<Input value={props.classDetail?.subject.subjectName ?? ''} readOnly placeholder={props.isLoadingClassDetail ? 'Đang tải...' : 'Chọn lớp trước'} /></label>
            <label>Khối<Input value={props.classDetail?.gradeLevel ?? ''} readOnly placeholder={props.isLoadingClassDetail ? 'Đang tải...' : 'Chọn lớp trước'} /></label>
          </div>
          {props.errorMessage && <Alert type="error" showIcon message="Không thể tải và phân tích đề" description={props.errorMessage} />}
          <Button type="primary" size="large" icon={props.isSubmitting ? <Spin size="small" /> : <CloudUploadOutlined />} disabled={!file || !examName.trim() || !props.selectedClassId || !props.classDetail || props.isSubmitting} onClick={() => void submit()}>
            {props.isSubmitting ? 'Đang tải lên...' : 'Tải lên và phân tích'}
          </Button>
          <small className="teacher-exam-import__submit-note">Sau khi tải lên, bạn có thể làm việc ở trang khác trong lúc hệ thống tạo đề.</small>
        </section>
      </div>
    </main>
  )
}
