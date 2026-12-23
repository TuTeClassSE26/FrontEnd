import { Alert, Button, Input, Select, Spin } from 'antd'
import { ArrowLeftOutlined, CloudUploadOutlined, LockOutlined } from '@ant-design/icons'
import { useEffect, useRef, useState } from 'react'
import type { ClassSettingsDetail, TeacherOwnedClass } from '@/features/classes'
import type { TextbookSeriesItem } from '@/features/curriculum/curriculum.types'
import type { ScheduleSessionDto } from '@/features/schedules'
import type { CreateAssignmentImportInput } from '../../../types/assignmentImport.types'
import { validateAssignmentFile } from '../../../utils/assignmentValidation'
import { UploadedFileSummary } from './UploadedFileSummary'

export interface AssignmentUploadFormProps {
  classes: TeacherOwnedClass[]
  selectedClassId: string | null
  classDetail?: ClassSettingsDetail
  gradeLevelLabel: string
  sessions: ScheduleSessionDto[]
  initialSessionId: string | null
  sessionErrorMessage: string | null
  maxSizeMb: number
  isLoadingClasses: boolean
  isLoadingClassDetail: boolean
  isLoadingGradeLevels: boolean
  isLoadingSessions: boolean
  series: TextbookSeriesItem[]
  selectedSeriesId: string | null
  isLoadingSeries: boolean
  isSubmitting: boolean
  errorMessage: string | null
  gradeLevelError: string | null
  onClassChange: (classId: string) => void
  onSeriesChange: (seriesId: string) => void
  onSubmit: (input: CreateAssignmentImportInput) => Promise<void>
  onBack: () => void
}

export function AssignmentUploadForm(props: AssignmentUploadFormProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [examName, setExamName] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(props.initialSessionId)
  const [fileError, setFileError] = useState<string | null>(null)

  useEffect(() => {
    setSessionId(props.initialSessionId)
  }, [props.initialSessionId, props.selectedClassId])

  const selectFile = (next: File | undefined) => {
    if (!next) return
    const error = validateAssignmentFile(next, props.maxSizeMb)
    setFileError(error?.message ?? null)
    setFile(error ? null : next)
    if (!examName && !error) setExamName(next.name.replace(/\.(pdf|docx)$/i, ''))
  }

  const submit = async () => {
    if (!file || !examName.trim() || !props.selectedClassId || !props.classDetail || !sessionId || !props.selectedSeriesId) return
    await props.onSubmit({
      file,
      examName: examName.trim(),
      classId: props.selectedClassId,
      subjectId: props.classDetail.subject.subjectId,
      gradeId: props.classDetail.gradeLevel,
      sessionId,
      textbookSeriesId: props.selectedSeriesId,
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
          {file && <UploadedFileSummary file={file} />}
          {fileError && <Alert type="error" showIcon message={fileError} />}
          <div className="teacher-exam-import__privacy"><LockOutlined /><div><strong>Tài liệu được xử lý an toàn</strong><span>File chỉ được dùng để tạo đề và không được gửi trực tiếp từ FE tới dịch vụ AI.</span></div></div>
        </section>
        <section className="teacher-exam-import__settings-card">
          <header><span>2</span><div><h2>Thông tin bài tập</h2><p>Thông tin môn và khối được lấy theo lớp đã chọn.</p></div></header>
          <label>Tên bài tập<Input value={examName} maxLength={255} placeholder="Ví dụ: Kiểm tra chương 3" onChange={(event) => setExamName(event.target.value)} /></label>
          <label>Lớp áp dụng<Select loading={props.isLoadingClasses} value={props.selectedClassId ?? undefined} placeholder="Chọn lớp học" options={props.classes.map((item) => ({ value: item.classId, label: item.className }))} onChange={props.onClassChange} /></label>
          <label>Buổi học<Select
            loading={props.isLoadingSessions}
            value={sessionId ?? undefined}
            placeholder={props.selectedClassId ? 'Chọn buổi học tương lai' : 'Chọn lớp trước'}
            disabled={!props.selectedClassId || props.isLoadingSessions}
            options={props.sessions.map((session) => ({
              value: session.sessionId,
              label: `${new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(session.startDateTime))} · ${session.subjectName ?? session.className}`,
            }))}
            onChange={setSessionId}
          /></label>
          <label>Bộ sách<Select
            loading={props.isLoadingSeries}
            value={props.selectedSeriesId ?? undefined}
            placeholder={props.selectedClassId ? 'Chọn bộ sách' : 'Chọn lớp trước'}
            disabled={!props.selectedClassId || props.isLoadingSeries || props.series.length === 0}
            options={props.series.map((item) => ({ value: item.textbookSeriesId, label: item.name }))}
            onChange={props.onSeriesChange}
          /></label>
          {props.sessionErrorMessage && <small className="teacher-exam-import__field-error">{props.sessionErrorMessage}</small>}
          {props.selectedClassId && !props.isLoadingSessions && props.sessions.length === 0 && <small className="teacher-exam-import__field-note">Lớp này chưa có buổi học tương lai để tạo đề.</small>}
          <div className="teacher-exam-import__readonly-grid">
            <label>Môn học<Input value={props.classDetail?.subject.subjectName ?? ''} readOnly placeholder={props.isLoadingClassDetail ? 'Đang tải...' : 'Chọn lớp trước'} /></label>
            <label>Khối<Input
              value={props.gradeLevelLabel}
              readOnly
              status={props.gradeLevelError ? 'error' : undefined}
              placeholder={props.isLoadingClassDetail || props.isLoadingGradeLevels
                ? 'Đang tải...'
                : props.selectedClassId
                  ? 'Không xác định khối lớp'
                  : 'Chọn lớp trước'}
            />{props.gradeLevelError && <small className="teacher-exam-import__field-error">{props.gradeLevelError}</small>}</label>
          </div>
          {props.errorMessage && <Alert type="error" showIcon message="Không thể tải và phân tích đề" description={props.errorMessage} />}
          <Button type="primary" size="large" icon={props.isSubmitting ? <Spin size="small" /> : <CloudUploadOutlined />} disabled={!file || !examName.trim() || !props.selectedClassId || !props.classDetail || !sessionId || !props.selectedSeriesId || props.isSubmitting} onClick={() => void submit()}>
            {props.isSubmitting ? 'Đang tải lên...' : 'Tải lên và phân tích'}
          </Button>
          <small className="teacher-exam-import__submit-note">Sau khi tải lên, bạn có thể làm việc ở trang khác trong lúc hệ thống tạo đề.</small>
        </section>
      </div>
    </main>
  )
}
