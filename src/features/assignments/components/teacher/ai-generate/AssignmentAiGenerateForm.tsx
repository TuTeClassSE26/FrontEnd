import { Alert, Button, Input, InputNumber, Select, Spin } from 'antd'
import { ArrowLeftOutlined, RobotOutlined } from '@ant-design/icons'
import { useEffect, useState } from 'react'
import type { ClassSettingsDetail, TeacherOwnedClass } from '@/features/classes'
import type { ScheduleSessionDto } from '@/features/schedules'
import type { CreateAssignmentAiGenerateInput } from '../../../types/assignmentImport.types'
import { DifficultyDistributionSlider, type DifficultyDistributionValue } from './DifficultyDistributionSlider'
import '../assignment-workflow.css'

const DEFAULT_TOTAL_SCORE = 10
const DEFAULT_DIFFICULTY: DifficultyDistributionValue = {
  easy: 0.2,
  medium: 0.6,
  hard: 0.2,
}

export interface AssignmentAiGenerateFormProps {
  classes: TeacherOwnedClass[]
  selectedClassId: string | null
  classDetail?: ClassSettingsDetail
  gradeLevelLabel: string
  sessions: ScheduleSessionDto[]
  initialSessionId: string | null
  sessionErrorMessage: string | null
  isLoadingClasses: boolean
  isLoadingClassDetail: boolean
  isLoadingGradeLevels: boolean
  isLoadingSessions: boolean
  isSubmitting: boolean
  errorMessage: string | null
  gradeLevelError: string | null
  onClassChange: (classId: string) => void
  onSubmit: (input: CreateAssignmentAiGenerateInput) => Promise<void>
  onBack: () => void
}

export function AssignmentAiGenerateForm(props: AssignmentAiGenerateFormProps) {
  const [examName, setExamName] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(props.initialSessionId)
  const [chapter, setChapter] = useState('')
  const [topic, setTopic] = useState('')
  const [mcqCount, setMcqCount] = useState(5)
  const [trueFalseCount, setTrueFalseCount] = useState(0)
  const [essayCount, setEssayCount] = useState(1)
  const [difficulty, setDifficulty] = useState<DifficultyDistributionValue>(DEFAULT_DIFFICULTY)

  useEffect(() => {
    setSessionId(props.initialSessionId)
  }, [props.initialSessionId, props.selectedClassId])

  const totalQuestions = mcqCount + trueFalseCount + essayCount
  const canSubmit = Boolean(
    examName.trim()
    && topic.trim()
    && props.selectedClassId
    && props.classDetail
    && sessionId
    && totalQuestions >= 1
    && !props.isSubmitting,
  )

  const submit = async () => {
    if (!canSubmit || !props.selectedClassId || !props.classDetail || !sessionId) return
    await props.onSubmit({
      examName: examName.trim(),
      classId: props.selectedClassId,
      subjectId: props.classDetail.subject.subjectId,
      gradeId: props.classDetail.gradeLevel,
      sessionId,
      chapter: chapter.trim() || undefined,
      topics: topic
        .split(/[,;]/)
        .map((part) => part.trim())
        .filter((part) => part.length > 0),
      mcqCount,
      trueFalseCount,
      essayCount,
      totalScore: DEFAULT_TOTAL_SCORE,
      difficultyDistribution: difficulty,
    })
  }

  return (
    <main className="teacher-exam-import teacher-exam-import--upload">
      <header className="teacher-exam-import__page-head">
        <button type="button" onClick={props.onBack} aria-label="Quay lại"><ArrowLeftOutlined /></button>
        <div>
          <span>TẠO ĐỀ BẰNG AI</span>
          <h1>Soạn bài tập từ chủ đề</h1>
          <p>Chọn lớp, chủ đề và số câu. Hệ thống tạo đề trắc nghiệm, đúng/sai và tự luận để bạn kiểm tra trước khi giao.</p>
        </div>
      </header>
      <div className="teacher-exam-import__upload-layout">
        <section className="teacher-exam-import__upload-card">
          <header><span>1</span><div><h2>Nội dung đề</h2><p>Trắc nghiệm, đúng/sai nhiều mệnh đề và tự luận. Tổng điểm mặc định 10.</p></div></header>
          <label>Tên bài tập
            <Input value={examName} maxLength={255} placeholder="Ví dụ: Kiểm tra chương 6" onChange={(event) => setExamName(event.target.value)} />
          </label>
          <label>Chương (tuỳ chọn)
            <Input value={chapter} maxLength={255} placeholder="Ví dụ: Chương 6" onChange={(event) => setChapter(event.target.value)} />
          </label>
          <label>Chủ đề
            <Input
              value={topic}
              maxLength={255}
              placeholder="Ví dụ: Hàm số, Phương pháp tọa độ, Đại số tổ hợp"
              onChange={(event) => setTopic(event.target.value)}
            />
          </label>
          <div className="teacher-exam-import__count-grid">
            <label>Số câu trắc nghiệm
              <InputNumber min={0} max={40} value={mcqCount} onChange={(value) => setMcqCount(Number(value ?? 0))} style={{ width: '100%' }} />
            </label>
            <label>Số câu đúng/sai
              <InputNumber min={0} max={20} value={trueFalseCount} onChange={(value) => setTrueFalseCount(Number(value ?? 0))} style={{ width: '100%' }} />
            </label>
            <label>Số câu tự luận
              <InputNumber min={0} max={10} value={essayCount} onChange={(value) => setEssayCount(Number(value ?? 0))} style={{ width: '100%' }} />
            </label>
          </div>
          <div className="teacher-exam-import__difficulty-field">
            <strong>Phân bố độ khó</strong>
            <DifficultyDistributionSlider
              totalQuestions={totalQuestions}
              value={difficulty}
              onChange={setDifficulty}
            />
          </div>
        </section>
        <section className="teacher-exam-import__settings-card">
          <header><span>2</span><div><h2>Thông tin bài tập</h2><p>Thông tin môn và khối được lấy theo lớp đã chọn.</p></div></header>
          <label>Lớp áp dụng
            <Select
              loading={props.isLoadingClasses}
              value={props.selectedClassId ?? undefined}
              placeholder="Chọn lớp học"
              options={props.classes.map((item) => ({ value: item.classId, label: item.className }))}
              onChange={props.onClassChange}
            />
          </label>
          <label>Buổi học
            <Select
              loading={props.isLoadingSessions}
              value={sessionId ?? undefined}
              placeholder={props.selectedClassId ? 'Chọn buổi học tương lai' : 'Chọn lớp trước'}
              disabled={!props.selectedClassId || props.isLoadingSessions}
              options={props.sessions.map((session) => ({
                value: session.sessionId,
                label: `${new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(session.startDateTime))} · ${session.subjectName ?? session.className}`,
              }))}
              onChange={setSessionId}
            />
          </label>
          {props.sessionErrorMessage && <small className="teacher-exam-import__field-error">{props.sessionErrorMessage}</small>}
          {props.selectedClassId && !props.isLoadingSessions && props.sessions.length === 0 && (
            <small className="teacher-exam-import__field-note">Lớp này chưa có buổi học tương lai để tạo đề.</small>
          )}
          <div className="teacher-exam-import__readonly-grid">
            <label>Môn học
              <Input value={props.classDetail?.subject.subjectName ?? ''} readOnly placeholder={props.isLoadingClassDetail ? 'Đang tải...' : 'Chọn lớp trước'} />
            </label>
            <label>Khối
              <Input
                value={props.gradeLevelLabel}
                readOnly
                status={props.gradeLevelError ? 'error' : undefined}
                placeholder={props.isLoadingClassDetail || props.isLoadingGradeLevels
                  ? 'Đang tải...'
                  : props.selectedClassId
                    ? 'Không xác định khối lớp'
                    : 'Chọn lớp trước'}
              />
              {props.gradeLevelError && <small className="teacher-exam-import__field-error">{props.gradeLevelError}</small>}
            </label>
          </div>
          {props.errorMessage && (
            <Alert type="error" showIcon message="Không thể tạo đề bằng AI" description={props.errorMessage} />
          )}
          <Button
            type="primary"
            size="large"
            icon={props.isSubmitting ? <Spin size="small" /> : <RobotOutlined />}
            disabled={!canSubmit}
            onClick={() => void submit()}
          >
            {props.isSubmitting ? 'Đang gửi yêu cầu...' : 'Tạo đề bằng AI'}
          </Button>
        </section>
      </div>
    </main>
  )
}
