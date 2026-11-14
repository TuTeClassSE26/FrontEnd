import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, App, Button, Checkbox, DatePicker, Empty, Input, InputNumber, Segmented, Select, Skeleton, Switch, Tag, Tree } from 'antd'
import type { TreeDataNode as DataNode } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { curriculumApi } from '@/features/curriculum/curriculum.api'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useCreateLearningPath, useLearningPathSuggestion } from '../../hooks/useLearningPathQueries'
import type { LearningPathGoal, LessonSuggestion } from '../../types/learningPathApi.types'
import { formatPercent, strategyColor, strategyLabel, tierColor, tomorrowIso, weekdayOptions } from '../../utils/learningPathPresentation'

interface Props {
  classId: string
  studentId: string
  studentName: string
  onCreated: (learningPathId: string) => void
  onCancel: () => void
}

const goalOptions: { label: string; value: LearningPathGoal }[] = [
  { label: 'Tự động theo dữ liệu', value: 'AUTO' },
  { label: 'Ưu tiên củng cố', value: 'REINFORCE' },
  { label: 'Ưu tiên nâng cao', value: 'ADVANCE' },
]

export function TeacherLearningPathCreateForm({ classId, studentId, studentName, onCreated, onCancel }: Props) {
  const { message } = App.useApp()
  const suggestion = useLearningPathSuggestion(classId, studentId)
  const subjectId = suggestion.data?.subjectId
  const gradeLevel = suggestion.data?.gradeLevel

  const [seriesId, setSeriesId] = useState<string | undefined>()
  const [lessonIds, setLessonIds] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [goal, setGoal] = useState<LearningPathGoal>('AUTO')
  const [startDate, setStartDate] = useState<Dayjs>(dayjs(tomorrowIso()))
  const [weeks, setWeeks] = useState(4)
  const [weekdays, setWeekdays] = useState<number[]>([2, 4, 6])
  const [minutes, setMinutes] = useState(45)
  const [includePreTest, setIncludePreTest] = useState(true)
  const create = useCreateLearningPath(classId, studentId)

  const series = useQuery({
    queryKey: ['curriculum-series', subjectId, gradeLevel],
    queryFn: () => curriculumApi.listSeries(subjectId!, gradeLevel!),
    enabled: Boolean(subjectId && gradeLevel),
  })
  const activeSeriesId = seriesId ?? series.data?.[0]?.textbookSeriesId
  const tree = useQuery({
    queryKey: ['curriculum-tree', subjectId, gradeLevel, activeSeriesId],
    queryFn: () => curriculumApi.getTree(subjectId!, gradeLevel!, activeSeriesId!),
    enabled: Boolean(subjectId && gradeLevel && activeSeriesId),
  })

  const suggestionByLesson = useMemo(
    () => new Map<string, LessonSuggestion>((suggestion.data?.lessons ?? []).map((l) => [l.lessonNodeId, l])),
    [suggestion.data],
  )

  const treeData: DataNode[] = useMemo(
    () =>
      (tree.data?.chapters ?? []).map((chapter) => ({
        key: `chapter:${chapter.nodeId}`,
        title: chapter.name,
        children: chapter.lessons.map((lesson) => {
          const hint = suggestionByLesson.get(lesson.nodeId)
          return {
            key: lesson.nodeId,
            title: (
              <span className="lp-live-tree-lesson">
                <span>{lesson.name}</span>
                {hint && (
                  <Tag color={strategyColor[hint.strategy]} title={hint.reason}>
                    {strategyLabel[hint.strategy]} · {formatPercent(hint.percent)}
                  </Tag>
                )}
              </span>
            ),
          }
        }),
      })),
    [tree.data, suggestionByLesson],
  )

  const totalSessions = weeks * weekdays.length
  const neededSessions = lessonIds.length + 1 + (includePreTest ? 1 : 0)
  const scheduleTooShort = lessonIds.length > 0 && totalSessions < lessonIds.length + 1
  const preTestDropped = includePreTest && lessonIds.length > 0 && !scheduleTooShort && totalSessions < neededSessions

  function pickSuggested() {
    const weak = (suggestion.data?.lessons ?? []).filter((l) => l.strategy !== 'EXTEND').map((l) => l.lessonNodeId)
    const inTree = new Set((tree.data?.chapters ?? []).flatMap((c) => c.lessons.map((l) => l.nodeId)))
    setLessonIds(weak.filter((id) => inTree.has(id)))
  }

  async function submit() {
    try {
      const detail = await create.mutateAsync({
        title: title.trim() || null,
        nodeIds: lessonIds,
        goal,
        startDate: startDate.format('YYYY-MM-DD'),
        weeks,
        weekdays: [...weekdays].sort((a, b) => a - b),
        sessionMinutes: minutes,
        includePreTest,
      })
      message.success('Đã tạo lộ trình nháp.')
      onCreated(detail.summary.learningPathId)
    } catch (error) {
      message.error(getApiErrorMessage(error, 'Không tạo được lộ trình.'))
    }
  }

  if (suggestion.isLoading) return <Skeleton active />
  if (suggestion.isError)
    return <Alert type="error" showIcon message={getApiErrorMessage(suggestion.error, 'Không tải được dữ liệu học sinh.')} />

  const data = suggestion.data!
  return (
    <div className="lp-live-form">
      <div className="lp-live-form-head">
        <h3>Tạo lộ trình cho {studentName}</h3>
        <span className="lp-live-tags">
          <Tag color={tierColor[data.learnerTier]}>Học lực: {data.learnerTierLabel}</Tag>
          <span className="lp-live-muted">
            {data.averageScoreOn10 !== null
              ? `Điểm TB ${data.averageScoreOn10.toFixed(1)}/10 trên ${data.gradedAssignmentCount} bài`
              : 'Chưa có bài đã chấm, nên bật kiểm tra đầu vào'}
          </span>
        </span>
      </div>

      <section className="lp-live-form-section" aria-labelledby="lp-step-content">
        <h4 id="lp-step-content">1. Chọn bài học</h4>
        <div className="lp-live-row">
          <Select
            id="lp-series"
            aria-label="Bộ sách"
            className="lp-live-grow"
            loading={series.isLoading}
            value={activeSeriesId}
            onChange={(value) => {
              setSeriesId(value)
              setLessonIds([])
            }}
            options={(series.data ?? []).map((s) => ({ value: s.textbookSeriesId, label: s.name }))}
            placeholder="Chọn bộ sách"
          />
          <Button onClick={pickSuggested} disabled={!data.lessons.length || !tree.data}>
            Chọn các bài cần cải thiện
          </Button>
        </div>
        {tree.isLoading ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : treeData.length === 0 ? (
          <Empty description="Chưa có chương trình cho môn và khối này." />
        ) : (
          <div className="lp-live-tree">
            <Tree
              checkable
              selectable={false}
              defaultExpandAll
              treeData={treeData}
              checkedKeys={lessonIds}
              onCheck={(checked) => {
                const keys = (Array.isArray(checked) ? checked : checked.checked).map(String)
                setLessonIds(keys.filter((key) => !key.startsWith('chapter:')))
              }}
            />
          </div>
        )}
        <p className="lp-live-muted">Nhãn bên cạnh bài là đề xuất từ điểm đã chấm. Bài chưa có nhãn sẽ được phân loại theo học lực chung hoặc bài đầu vào.</p>
      </section>

      <section className="lp-live-form-section" aria-labelledby="lp-step-schedule">
        <h4 id="lp-step-schedule">2. Lịch học</h4>
        <div className="lp-live-grid">
          <label className="lp-live-field" htmlFor="lp-start">
            <span>Ngày bắt đầu</span>
            <DatePicker id="lp-start" value={startDate} format="DD/MM/YYYY" allowClear={false} onChange={(v) => v && setStartDate(v)} />
          </label>
          <label className="lp-live-field" htmlFor="lp-weeks">
            <span>Số tuần</span>
            <InputNumber id="lp-weeks" min={1} max={26} value={weeks} onChange={(v) => setWeeks(v ?? 1)} />
          </label>
          <label className="lp-live-field" htmlFor="lp-minutes">
            <span>Phút mỗi buổi</span>
            <InputNumber id="lp-minutes" min={15} max={180} step={5} value={minutes} onChange={(v) => setMinutes(v ?? 45)} />
          </label>
        </div>
        <div className="lp-live-field">
          <span>Học vào các ngày</span>
          <Checkbox.Group
            options={weekdayOptions.map((o) => ({ label: o.label, value: o.value }))}
            value={weekdays}
            onChange={(values) => setWeekdays(values as number[])}
          />
        </div>
        <p className="lp-live-muted">
          Tổng {totalSessions} buổi. Cần ít nhất {lessonIds.length + 1} buổi ({lessonIds.length} bài + 1 buổi tổng kết)
          {includePreTest ? ', thêm 1 buổi nếu có kiểm tra đầu vào' : ''}.
        </p>
        {scheduleTooShort && <Alert type="warning" showIcon message="Lịch chưa đủ buổi cho số bài đã chọn. Tăng số tuần/ngày học hoặc bớt bài." />}
        {preTestDropped && <Alert type="info" showIcon message="Lịch không đủ chỗ cho kiểm tra đầu vào, hệ thống sẽ bỏ bài này." />}
      </section>

      <section className="lp-live-form-section" aria-labelledby="lp-step-goal">
        <h4 id="lp-step-goal">3. Mục tiêu</h4>
        <Segmented<LearningPathGoal> options={goalOptions} value={goal} onChange={setGoal} />
        <label className="lp-live-switch" htmlFor="lp-pretest">
          <Switch id="lp-pretest" checked={includePreTest} onChange={setIncludePreTest} />
          <span>Kiểm tra đầu vào (cùng ma trận với bài tổng kết, hệ thống tự điều chỉnh theo kết quả)</span>
        </label>
        <label className="lp-live-field" htmlFor="lp-title">
          <span>Tên lộ trình (không bắt buộc)</span>
          <Input id="lp-title" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Để trống để hệ thống tự đặt tên" />
        </label>
      </section>

      <div className="lp-live-actions">
        <Button onClick={onCancel}>Huỷ</Button>
        <Button
          type="primary"
          loading={create.isPending}
          disabled={lessonIds.length === 0 || weekdays.length === 0 || scheduleTooShort}
          onClick={() => void submit()}
        >
          Tạo lộ trình nháp
        </Button>
      </div>
    </div>
  )
}
