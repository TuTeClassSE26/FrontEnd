import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Alert, App, Button, Checkbox, DatePicker, Empty, Input, InputNumber, Segmented, Select, Skeleton, Switch, Tag, Tooltip, Tree } from 'antd'
import type { TreeDataNode as DataNode } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { curriculumApi } from '@/features/curriculum/curriculum.api'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { useCreateLearningPath, useLearningPathSuggestion } from '../../hooks/useLearningPathQueries'
import type { LearningPathGoal, LessonSuggestion } from '../../types/learningPathApi.types'
import { DEFAULT_SESSION_MINUTES, lessonEvidence, lessonLevelLabel, scoreLevel, strategyColor, strategyLabel, tierColor, tomorrowIso, weekdayOptions } from '../../utils/learningPathPresentation'

interface Props {
  classId: string
  studentId: string
  studentName: string
  /** Opened from "Chọn các em khá giỏi": start on the strong lessons with the advanced goal. */
  advanced?: boolean
  onCreated: (learningPathId: string) => void
  onCancel: () => void
}

/** Lessons the assessment page marks as needing work (Bổ trợ / Củng cố). */
export function weakLessons(lessons: LessonSuggestion[]): LessonSuggestion[] {
  return lessons.filter((l) => l.strategy === 'REMEDIATE' || l.strategy === 'CONSOLIDATE')
}

/** The series holding most weak lessons, so the form opens on the book the student actually studied. */
export function seriesOfWeakLessons(lessons: LessonSuggestion[]): string | undefined {
  const counts = new Map<string, number>()
  for (const lesson of weakLessons(lessons))
    if (lesson.textbookSeriesId) counts.set(lesson.textbookSeriesId, (counts.get(lesson.textbookSeriesId) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
}

const goalOptions: { label: string; value: LearningPathGoal }[] = [
  { label: 'Tự động theo dữ liệu', value: 'AUTO' },
  { label: 'Ưu tiên củng cố', value: 'REINFORCE' },
  { label: 'Ưu tiên nâng cao', value: 'ADVANCE' },
]

export function TeacherLearningPathCreateForm({ classId, studentId, advanced = false, onCreated, onCancel }: Props) {
  const { message } = App.useApp()
  const suggestion = useLearningPathSuggestion(classId, studentId)
  const subjectId = suggestion.data?.subjectId
  const gradeLevel = suggestion.data?.gradeLevel

  const [seriesId, setSeriesId] = useState<string | undefined>()
  const [lessonIds, setLessonIds] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const [goal, setGoal] = useState<LearningPathGoal>(advanced ? 'ADVANCE' : 'AUTO')
  const [startDate, setStartDate] = useState<Dayjs>(dayjs(tomorrowIso()))
  const [weeks, setWeeks] = useState(4)
  const [weekdays, setWeekdays] = useState<number[]>([2, 4, 6])
  const [minutes, setMinutes] = useState(DEFAULT_SESSION_MINUTES)
  const [includePreTest, setIncludePreTest] = useState(true)
  const create = useCreateLearningPath(classId, studentId)

  const series = useQuery({
    queryKey: ['curriculum-series', subjectId, gradeLevel],
    queryFn: () => curriculumApi.listSeries(subjectId!, gradeLevel!),
    enabled: Boolean(subjectId && gradeLevel),
  })
  const suggestedSeriesId = seriesOfWeakLessons(suggestion.data?.lessons ?? [])
  const activeSeriesId =
    seriesId ??
    (suggestedSeriesId && series.data?.some((s) => s.textbookSeriesId === suggestedSeriesId) ? suggestedSeriesId : series.data?.[0]?.textbookSeriesId)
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
                  <span className="lp-live-tree-hint" title={hint.reason}>
                    <Tag color={strategyColor[hint.strategy]}>{lessonLevelLabel[hint.strategy] ?? strategyLabel[hint.strategy]}</Tag>
                    <span className="lp-live-muted">{lessonEvidence(hint.percent, hint.questionCount)}</span>
                  </span>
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

  const weak = useMemo(() => weakLessons(suggestion.data?.lessons ?? []), [suggestion.data])
  const weakInTree = useMemo(() => {
    const inTree = new Set((tree.data?.chapters ?? []).flatMap((c) => c.lessons.map((l) => l.nodeId)))
    return weak.filter((l) => inTree.has(l.lessonNodeId))
  }, [weak, tree.data])
  const weakElsewhere = weak.length - weakInTree.length
  const strongInTree = useMemo(() => {
    const inTree = new Set((tree.data?.chapters ?? []).flatMap((c) => c.lessons.map((l) => l.nodeId)))
    return (suggestion.data?.lessons ?? []).filter((l) => l.strategy === 'EXTEND' && inTree.has(l.lessonNodeId))
  }, [suggestion.data, tree.data])

  // Chapters holding weak lessons open by default; without any, every chapter opens.
  const [expanded, setExpanded] = useState<string[] | null>(null)
  const weakChapters = useMemo(
    () =>
      (tree.data?.chapters ?? [])
        .filter((c) => c.lessons.some((l) => weakInTree.some((w) => w.lessonNodeId === l.nodeId)))
        .map((c) => `chapter:${c.nodeId}`),
    [tree.data, weakInTree],
  )
  const allChapters = useMemo(() => (tree.data?.chapters ?? []).map((c) => `chapter:${c.nodeId}`), [tree.data])
  const expandedKeys = expanded ?? (weakChapters.length ? weakChapters : allChapters)

  function pickSuggested() {
    setLessonIds(weakInTree.map((l) => l.lessonNodeId))
    setExpanded(null)
  }

  // Opening the form (or another book) pre-ticks the lessons to improve, once per tree.
  const [autoPickedFor, setAutoPickedFor] = useState<string | null>(null)
  useEffect(() => {
    if (!tree.data || !activeSeriesId || autoPickedFor === activeSeriesId) return
    setAutoPickedFor(activeSeriesId)
    setLessonIds((advanced && strongInTree.length > 0 ? strongInTree : weakInTree).map((l) => l.lessonNodeId))
  }, [tree.data, activeSeriesId, autoPickedFor, weakInTree, strongInTree, advanced])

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
        {/* The dialog title already says who the path is for: the head starts with the name field instead. */}
        <label className="lp-live-field" htmlFor="lp-title">
          <span>Tên lộ trình (không bắt buộc)</span>
          <Input id="lp-title" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Để trống để hệ thống tự đặt tên" />
        </label>
        <span className="lp-live-tags">
          {data.averageScoreOn10 !== null ? (
            <span className={`lp-picker-level lp-picker-level--${scoreLevel(data.averageScoreOn10).modifier}`}>
              Học lực: {scoreLevel(data.averageScoreOn10).label}
            </span>
          ) : (
            <Tag color={tierColor[data.learnerTier]}>Học lực: {data.learnerTierLabel}</Tag>
          )}
          <span className="lp-live-muted">
            {data.averageScoreOn10 !== null
              ? `Điểm TB ${data.averageScoreOn10.toFixed(1)} trên ${data.gradedAssignmentCount} bài`
              : 'Chưa có bài đã chấm, nên bật kiểm tra đầu vào'}
          </span>
        </span>
      </div>

      {/* Lessons on the left, schedule / goal / actions on the right: the dialog fits the screen. */}
      <div className="lp-live-split">
        <div className="lp-live-split-main">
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
                  setExpanded(null)
                }}
                options={(series.data ?? []).map((s) => ({ value: s.textbookSeriesId, label: s.name }))}
                placeholder="Chọn bộ sách"
              />
              <Tooltip
                title={
                  weak.length === 0
                    ? 'Trang Đánh giá học sinh chưa có bài nào cần cải thiện (chưa có câu đã chấm gắn bài học).'
                    : 'Chọn lại đúng các bài cần cải thiện theo trang Đánh giá học sinh'
                }
              >
                <Button onClick={pickSuggested} disabled={weakInTree.length === 0 || !tree.data}>
                  Chọn các bài cần cải thiện{weakInTree.length > 0 ? ` (${weakInTree.length})` : ''}
                </Button>
              </Tooltip>
            </div>
            {/* Lessons are ticked for the teacher (lessons to improve, or the strong ones on an advanced path); a note only
                when nothing could be picked. */}
            {weakInTree.length === 0 && !(advanced && strongInTree.length > 0) && tree.data && (
              <Alert
                type="warning"
                showIcon
                message={
                  weak.length > 0
                    ? `${weak.length} bài cần cải thiện thuộc bộ sách khác. Đổi bộ sách để thấy các bài đó.`
                    : 'Chưa có dữ liệu đánh giá theo bài học. Hãy tự chọn bài và bật kiểm tra đầu vào để hệ thống điều chỉnh.'
                }
              />
            )}
            {weakInTree.length > 0 && weakElsewhere > 0 && (
              <p className="lp-live-muted">Còn {weakElsewhere} bài cần cải thiện thuộc bộ sách khác.</p>
            )}
            {tree.isLoading ? (
              <Skeleton active paragraph={{ rows: 4 }} />
            ) : treeData.length === 0 ? (
              <Empty description="Chưa có chương trình cho môn và khối này." />
            ) : (
              <div className="lp-live-tree">
                <Tree
                  checkable
                  selectable={false}
                  expandedKeys={expandedKeys}
                  onExpand={(keys) => setExpanded(keys.map(String))}
                  treeData={treeData}
                  checkedKeys={lessonIds}
                  onCheck={(checked) => {
                    const keys = (Array.isArray(checked) ? checked : checked.checked).map(String)
                    setLessonIds(keys.filter((key) => !key.startsWith('chapter:')))
                  }}
                />
              </div>
            )}
          </section>
        </div>
        <div className="lp-live-split-side">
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
                <InputNumber id="lp-minutes" min={15} max={180} step={5} value={minutes} onChange={(v) => setMinutes(v ?? DEFAULT_SESSION_MINUTES)} />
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
              <span>Kiểm tra đầu vào</span>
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
      </div>
    </div>
  )
}
