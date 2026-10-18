import { Alert, Button, Input, InputNumber, Select, Spin, Tree } from 'antd'
import { ArrowLeftOutlined, RobotOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import type { Key } from 'react'
import type { ClassSettingsDetail, TeacherOwnedClass } from '@/features/classes'
import { curriculumApi } from '@/features/curriculum/curriculum.api'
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

function checkedKeysOf(keys: Key[] | { checked: Key[]; halfChecked: Key[] }) {
  const list = Array.isArray(keys) ? keys : keys.checked
  return list.map(String)
}

export function AssignmentAiGenerateForm(props: AssignmentAiGenerateFormProps) {
  const [examName, setExamName] = useState('')
  const [sessionId, setSessionId] = useState<string | null>(props.initialSessionId)
  const [textbookSeriesId, setTextbookSeriesId] = useState<string | null>(null)
  const [checkedKeys, setCheckedKeys] = useState<string[]>([])
  const [mcqCount, setMcqCount] = useState(5)
  const [trueFalseCount, setTrueFalseCount] = useState(0)
  const [essayCount, setEssayCount] = useState(1)
  const [difficulty, setDifficulty] = useState<DifficultyDistributionValue>(DEFAULT_DIFFICULTY)

  const subjectId = props.classDetail?.subject.subjectId
  const gradeId = props.classDetail?.gradeLevel

  useEffect(() => {
    setSessionId(props.initialSessionId)
  }, [props.initialSessionId, props.selectedClassId])

  useEffect(() => {
    setTextbookSeriesId(null)
    setCheckedKeys([])
  }, [props.selectedClassId, subjectId, gradeId])

  const seriesQuery = useQuery({
    queryKey: ['curriculum-series', subjectId, gradeId],
    queryFn: () => curriculumApi.listSeries(subjectId!, gradeId!),
    enabled: Boolean(subjectId && gradeId),
  })

  useEffect(() => {
    const series = seriesQuery.data ?? []
    if (series.length === 0) {
      setTextbookSeriesId(null)
      return
    }
    setTextbookSeriesId((current) => current && series.some((item) => item.textbookSeriesId === current)
      ? current
      : series[0].textbookSeriesId)
  }, [seriesQuery.data])

  const treeQuery = useQuery({
    queryKey: ['curriculum-tree', subjectId, gradeId, textbookSeriesId],
    queryFn: () => curriculumApi.getTree(subjectId!, gradeId!, textbookSeriesId!),
    enabled: Boolean(subjectId && gradeId && textbookSeriesId),
  })

  const knowledgeIds = useMemo(() => {
    const ids = new Set<string>()
    for (const chapter of treeQuery.data?.chapters ?? []) {
      for (const lesson of chapter.lessons) {
        for (const item of lesson.knowledge) ids.add(item.nodeId)
      }
    }
    return ids
  }, [treeQuery.data])

  const selectedKnowledgeIds = checkedKeys.filter((key) => knowledgeIds.has(key))
  const treeData = useMemo(() => (treeQuery.data?.chapters ?? []).map((chapter) => ({
    key: chapter.nodeId,
    title: chapter.name,
    children: chapter.lessons.map((lesson) => ({
      key: lesson.nodeId,
      title: lesson.name,
      children: lesson.knowledge.map((item) => ({
        key: item.nodeId,
        title: item.requirement ? `${item.name} — ${item.requirement}` : item.name,
      })),
    })),
  })), [treeQuery.data])

  const totalQuestions = mcqCount + trueFalseCount + essayCount
  const canSubmit = Boolean(
    examName.trim()
    && selectedKnowledgeIds.length > 0
    && textbookSeriesId
    && props.selectedClassId
    && props.classDetail
    && sessionId
    && totalQuestions >= 1
    && !props.isSubmitting,
  )

  const submit = async () => {
    if (!canSubmit || !props.selectedClassId || !props.classDetail || !sessionId || !textbookSeriesId) return
    await props.onSubmit({
      examName: examName.trim(),
      classId: props.selectedClassId,
      subjectId: props.classDetail.subject.subjectId,
      gradeId: props.classDetail.gradeLevel,
      sessionId,
      textbookSeriesId,
      knowledgeNodeIds: selectedKnowledgeIds,
      mcqCount,
      trueFalseCount,
      essayCount,
      totalScore: DEFAULT_TOTAL_SCORE,
      difficultyDistribution: difficulty,
    })
  }

  const curriculumNote = seriesQuery.isSuccess && (seriesQuery.data?.length ?? 0) === 0
    ? 'Chưa có cây kiến thức cho môn và khối của lớp này.'
    : null

  return (
    <main className="teacher-exam-import teacher-exam-import--upload">
      <header className="teacher-exam-import__page-head">
        <button type="button" onClick={props.onBack} aria-label="Quay lại"><ArrowLeftOutlined /></button>
        <div>
          <span>TẠO ĐỀ BẰNG AI</span>
          <h1>Soạn bài tập từ cây kiến thức</h1>
          <p>Chọn bộ sách, chương và kiến thức. Hệ thống tạo đề trắc nghiệm, đúng/sai và tự luận để bạn kiểm tra trước khi giao.</p>
        </div>
      </header>
      <div className="teacher-exam-import__upload-layout">
        <section className="teacher-exam-import__upload-card">
          <header><span>1</span><div><h2>Nội dung đề</h2><p>Trắc nghiệm (TN), đúng/sai (DS) và tự luận (TL). Tổng điểm mặc định 10.</p></div></header>
          <label>Tên bài tập
            <Input value={examName} maxLength={255} placeholder="Ví dụ: Kiểm tra chương 1" onChange={(event) => setExamName(event.target.value)} />
          </label>
          <label>Bộ sách
            <Select
              loading={seriesQuery.isLoading}
              value={textbookSeriesId ?? undefined}
              placeholder={subjectId ? 'Chọn bộ sách' : 'Chọn lớp trước'}
              disabled={!subjectId || seriesQuery.isLoading || (seriesQuery.data?.length ?? 0) === 0}
              options={(seriesQuery.data ?? []).map((item) => ({ value: item.textbookSeriesId, label: item.name }))}
              onChange={(value) => {
                setTextbookSeriesId(value)
                setCheckedKeys([])
              }}
            />
          </label>
          {treeQuery.data?.programLabel && <small className="teacher-exam-import__field-note">Chương trình: {treeQuery.data.programLabel}</small>}
          <label>Chương, bài và kiến thức
            <div className="teacher-exam-import__curriculum-tree">
              {treeQuery.isLoading && <Spin size="small" />}
              {!treeQuery.isLoading && treeData.length > 0 && (
                <Tree
                  key={textbookSeriesId ?? 'curriculum'}
                  checkable
                  selectable={false}
                  defaultExpandAll
                  treeData={treeData}
                  checkedKeys={checkedKeys}
                  onCheck={(keys) => setCheckedKeys(checkedKeysOf(keys))}
                />
              )}
              {!treeQuery.isLoading && treeData.length === 0 && (
                <small className="teacher-exam-import__field-note">{curriculumNote ?? 'Chọn bộ sách để xem chương và kiến thức.'}</small>
              )}
            </div>
          </label>
          {selectedKnowledgeIds.length === 0 && textbookSeriesId && treeData.length > 0 && (
            <small className="teacher-exam-import__field-note">Chọn ít nhất một nội dung kiến thức.</small>
          )}
          <div className="teacher-exam-import__count-grid">
            <label>Trắc nghiệm (TN)
              <InputNumber min={0} max={40} value={mcqCount} onChange={(value) => setMcqCount(Number(value ?? 0))} style={{ width: '100%' }} />
            </label>
            <label>Đúng/sai (DS)
              <InputNumber min={0} max={20} value={trueFalseCount} onChange={(value) => setTrueFalseCount(Number(value ?? 0))} style={{ width: '100%' }} />
            </label>
            <label>Tự luận (TL)
              <InputNumber min={0} max={10} value={essayCount} onChange={(value) => setEssayCount(Number(value ?? 0))} style={{ width: '100%' }} />
            </label>
          </div>
          <div className="teacher-exam-import__difficulty-field">
            <strong>Mức độ nhận thức</strong>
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
