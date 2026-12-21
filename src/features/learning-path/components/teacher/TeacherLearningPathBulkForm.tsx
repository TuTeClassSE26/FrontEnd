import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircleFilled, CloseCircleFilled, LoadingOutlined, MinusCircleOutlined } from '@ant-design/icons'
import { Alert, Button, Checkbox, DatePicker, Empty, InputNumber, Progress, Segmented, Select, Skeleton, Switch, Table, Tag, Tree } from 'antd'
import type { TreeDataNode as DataNode } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs, { type Dayjs } from 'dayjs'
import { curriculumApi } from '@/features/curriculum/curriculum.api'
import { getApiErrorMessage } from '@/services/api/getApiErrorMessage'
import { learningPathApi } from '../../api/learningPath.api'
import { learningPathKeys, useClassSuggestions } from '../../hooks/useLearningPathQueries'
import type { LearningPathGoal, LearningPathSuggestion } from '../../types/learningPathApi.types'
import { bulkSkipLabel, planBulk, type BulkLessonMode } from '../../utils/bulkLearningPath'
import type { PickIntent } from './TeacherLearningPathStudentPicker'
import { DEFAULT_SESSION_MINUTES, scoreLevel, tomorrowIso, weekdayOptions } from '../../utils/learningPathPresentation'

interface Props {
  classId: string
  studentIds: string[]
  names: Record<string, string>
  intent?: PickIntent
  onOpen: (pathId: string, studentId: string) => void
  onBack: () => void
  onDone: () => void
}

type RunState = { status: 'pending' | 'running' | 'done' | 'failed' | 'skipped'; pathId?: string; error?: string; note?: string }

const goalOptions: { label: string; value: LearningPathGoal }[] = [
  { label: 'Tự động theo dữ liệu', value: 'AUTO' },
  { label: 'Ưu tiên củng cố', value: 'REINFORCE' },
  { label: 'Ưu tiên nâng cao', value: 'ADVANCE' },
]

/**
 * "Tạo lộ trình" for several students: one schedule and goal for everyone, lessons either each student's own lessons to
 * improve or a common set. Each path is still planned from that student's scores. Paths are created one by one (draft),
 * then the teacher may publish them all.
 */
export function TeacherLearningPathBulkForm({ classId, studentIds, names, intent, onOpen, onBack, onDone }: Props) {
  const queryClient = useQueryClient()
  const suggestionQueries = useClassSuggestions(classId, studentIds)
  const suggestions = useMemo(
    () => new Map<string, LearningPathSuggestion | undefined>(studentIds.map((id, i) => [id, suggestionQueries[i]?.data])),
    [studentIds, suggestionQueries],
  )
  const loadingSuggestions = suggestionQueries.some((q) => q.isLoading)
  const anySuggestion = suggestionQueries.find((q) => q.data)?.data

  const [mode, setMode] = useState<BulkLessonMode>(intent === 'ADVANCE' ? 'STRONG' : 'WEAK')
  const [seriesId, setSeriesId] = useState<string | undefined>()
  const [commonIds, setCommonIds] = useState<string[]>([])
  const [goal, setGoal] = useState<LearningPathGoal>(intent === 'ADVANCE' ? 'ADVANCE' : 'AUTO')

  function changeMode(next: BulkLessonMode) {
    setMode(next)
    // Strong lessons are for going further; leaving them returns to the data-driven goal.
    if (next === 'STRONG' && goal === 'AUTO') setGoal('ADVANCE')
    if (next !== 'STRONG' && goal === 'ADVANCE') setGoal('AUTO')
  }
  const [startDate, setStartDate] = useState<Dayjs>(dayjs(tomorrowIso()))
  const [weeks, setWeeks] = useState(4)
  const [weekdays, setWeekdays] = useState<number[]>([2, 4, 6])
  const [minutes, setMinutes] = useState(DEFAULT_SESSION_MINUTES)
  const [includePreTest, setIncludePreTest] = useState(true)
  const [run, setRun] = useState<Record<string, RunState> | null>(null)
  const [phase, setPhase] = useState<'setup' | 'creating' | 'created' | 'publishing' | 'published'>('setup')

  const subjectId = anySuggestion?.subjectId
  const gradeLevel = anySuggestion?.gradeLevel
  const series = useQuery({
    queryKey: ['curriculum-series', subjectId, gradeLevel],
    queryFn: () => curriculumApi.listSeries(subjectId!, gradeLevel!),
    enabled: mode === 'COMMON' && Boolean(subjectId && gradeLevel),
  })
  const activeSeriesId = seriesId ?? series.data?.[0]?.textbookSeriesId
  const tree = useQuery({
    queryKey: ['curriculum-tree', subjectId, gradeLevel, activeSeriesId],
    queryFn: () => curriculumApi.getTree(subjectId!, gradeLevel!, activeSeriesId!),
    enabled: mode === 'COMMON' && Boolean(subjectId && gradeLevel && activeSeriesId),
  })
  const treeData: DataNode[] = useMemo(
    () =>
      (tree.data?.chapters ?? []).map((chapter) => ({
        key: `chapter:${chapter.nodeId}`,
        title: chapter.name,
        children: chapter.lessons.map((lesson) => ({ key: lesson.nodeId, title: lesson.name })),
      })),
    [tree.data],
  )

  const totalSessions = weeks * weekdays.length
  const plans = planBulk(studentIds, suggestions, mode, commonIds, totalSessions)
  const ready = plans.filter((p) => !p.skip)
  const busy = phase === 'creating' || phase === 'publishing'

  /** Creates the drafts; with `retry`, only those students again (the others keep their result). */
  async function createAll(retry?: string[]) {
    const state: Record<string, RunState> = retry && run
      ? { ...run, ...Object.fromEntries(retry.map((id) => [id, { status: 'pending' } as RunState])) }
      : Object.fromEntries(
          plans.map((p) => [p.studentId, p.skip ? { status: 'skipped', note: bulkSkipLabel[p.skip] } : { status: 'pending' }]),
        )
    setRun({ ...state })
    setPhase('creating')
    // One by one: each create reads the student's grades and plans the path; parallel calls only load the server.
    for (const plan of ready.filter((p) => !retry || retry.includes(p.studentId))) {
      state[plan.studentId] = { status: 'running' }
      setRun({ ...state })
      try {
        const detail = await learningPathApi.create(classId, plan.studentId, {
          title: null,
          nodeIds: plan.nodeIds,
          goal,
          startDate: startDate.format('YYYY-MM-DD'),
          weeks,
          weekdays: [...weekdays].sort((a, b) => a - b),
          sessionMinutes: minutes,
          includePreTest,
        })
        queryClient.setQueryData(learningPathKeys.teacherDetail(detail.summary.learningPathId), detail)
        state[plan.studentId] = { status: 'done', pathId: detail.summary.learningPathId }
      } catch (error) {
        state[plan.studentId] = { status: 'failed', error: getApiErrorMessage(error, 'Không tạo được lộ trình.') }
      }
      setRun({ ...state })
    }
    await queryClient.invalidateQueries({ queryKey: learningPathKeys.teacherLists })
    setPhase('created')
  }

  async function publishAll() {
    if (!run) return
    const state = { ...run }
    setPhase('publishing')
    for (const [studentId, item] of Object.entries(state)) {
      if (item.status !== 'done' || !item.pathId) continue
      state[studentId] = { ...item, status: 'running', note: 'Đang công bố…' }
      setRun({ ...state })
      try {
        // Same as "Tự bổ sung và công bố": bank, then AI for what is still missing.
        const result = await learningPathApi.publish(item.pathId, true)
        state[studentId] = {
          ...item,
          status: 'done',
          note: result.warnings.length > 0 ? `Đã công bố · ${result.warnings.length} nhiệm vụ ít câu hơn dự kiến` : 'Đã công bố',
        }
      } catch (error) {
        state[studentId] = { ...item, status: 'failed', error: getApiErrorMessage(error, 'Không công bố được.') }
      }
      setRun({ ...state })
    }
    await queryClient.invalidateQueries({ queryKey: learningPathKeys.teacherLists })
    setPhase('published')
  }

  if (run) {
    const items = Object.values(run)
    const finished = items.filter((i) => i.status !== 'pending' && i.status !== 'running').length
    const created = items.filter((i) => i.pathId).length
    const failed = items.filter((i) => i.status === 'failed').length
    const failedIds = studentIds.filter((id) => run[id]?.status === 'failed' && !run[id]?.pathId)
    const rows = studentIds.map((id) => ({ studentId: id, name: names[id] ?? id, ...run[id] }))
    const columns: ColumnsType<(typeof rows)[number]> = [
      { title: 'Học sinh', dataIndex: 'name', key: 'name', render: (name: string) => <b>{name}</b> },
      {
        title: 'Kết quả',
        key: 'status',
        render: (_, r) =>
          r.status === 'running' ? (
            <span className="lp-bulk-state"><LoadingOutlined /> {r.note ?? 'Đang tạo…'}</span>
          ) : r.status === 'pending' ? (
            <span className="lp-live-muted">Chờ</span>
          ) : r.status === 'skipped' ? (
            <span className="lp-bulk-state lp-live-muted"><MinusCircleOutlined /> Bỏ qua · {r.note}</span>
          ) : r.status === 'failed' ? (
            <span className="lp-bulk-state is-failed"><CloseCircleFilled /> {r.error}</span>
          ) : (
            <span className="lp-bulk-state is-done"><CheckCircleFilled /> {r.note ?? 'Đã tạo nháp'}</span>
          ),
      },
      {
        title: '',
        key: 'open',
        width: 90,
        render: (_, r) =>
          r.pathId && !busy ? (
            <Button size="small" type="link" onClick={() => onOpen(r.pathId!, r.studentId)}>
              Mở
            </Button>
          ) : null,
      },
    ]
    return (
      <div className="lp-live-form">
        <Progress percent={Math.round((finished / Math.max(1, items.length)) * 100)} status={busy ? 'active' : failed ? 'exception' : 'success'} />
        <p className="lp-live-muted">
          {phase === 'creating'
            ? 'Đang tạo lộ trình nháp cho từng em, mỗi lộ trình theo điểm riêng của em đó…'
            : phase === 'publishing'
              ? 'Đang công bố: hệ thống bổ sung câu từ kho rồi nhờ AI sinh phần còn thiếu, có thể mất vài phút mỗi lộ trình…'
              : phase === 'published'
                ? 'Đã công bố xong. Học sinh đã nhận thông báo.'
                : created === 0
                  ? 'Chưa tạo được lộ trình nào. Kiểm tra lỗi của từng em rồi thử lại.'
                  : `Đã tạo ${created} lộ trình nháp${failed ? `, ${failed} lỗi` : ''}. Bạn có thể mở từng lộ trình để xem lại, hoặc công bố tất cả.`}
        </p>
        <Table size="small" rowKey="studentId" columns={columns} dataSource={rows} pagination={false} scroll={{ y: 360 }} />
        <div className="lp-live-actions">
          <Button disabled={busy} onClick={onDone}>
            {phase === 'created' && created > 0 ? 'Để nháp, xem lại sau' : 'Đóng'}
          </Button>
          {phase === 'created' && failedIds.length > 0 && (
            <Button onClick={() => void createAll(failedIds)}>Thử lại {failedIds.length} em bị lỗi</Button>
          )}
          {phase === 'created' && created > 0 && (
            <Button type="primary" onClick={() => void publishAll()}>
              Công bố tất cả ({created})
            </Button>
          )}
        </div>
      </div>
    )
  }

  const previewColumns: ColumnsType<(typeof plans)[number]> = [
    { title: 'Học sinh', key: 'name', render: (_, p) => <b>{names[p.studentId] ?? p.studentId}</b> },
    {
      title: 'Học lực',
      key: 'tier',
      render: (_, p) => {
        const s = suggestions.get(p.studentId)
        if (!s) return null
        if (s.averageScoreOn10 === null) return <Tag>{s.learnerTierLabel}</Tag>
        const level = scoreLevel(s.averageScoreOn10)
        return <span className={`lp-picker-level lp-picker-level--${level.modifier}`}>{level.label}</span>
      },
    },
    { title: 'Số bài', key: 'count', width: 80, render: (_, p) => p.nodeIds.length || '—' },
    {
      title: 'Sẽ tạo',
      key: 'skip',
      render: (_, p) =>
        p.skip ? <Tag color="warning">{bulkSkipLabel[p.skip]}</Tag> : <Tag color="success">Có</Tag>,
    },
  ]

  return (
    <div className="lp-live-form lp-bulk">
      {/* Two columns so the dialog fits the window: lessons + preview on the left, schedule + goal + actions on the right. */}
      <div className="lp-live-split">
        <div className="lp-live-split-main">
          <section className="lp-live-form-section" aria-labelledby="lp-bulk-lessons">
            <h4 id="lp-bulk-lessons">1. Bài học</h4>
            <Segmented<BulkLessonMode>
              value={mode}
              onChange={changeMode}
              options={[
                { value: 'WEAK', label: 'Bài cần cải thiện của từng em' },
                { value: 'STRONG', label: 'Bài thế mạnh để nâng cao' },
                { value: 'COMMON', label: 'Chọn chung cho cả nhóm' },
              ]}
            />
            <p className="lp-live-muted">
              {mode === 'WEAK'
                ? 'Mỗi em nhận đúng các bài cần cải thiện theo phần đã đánh giá. Em chưa có bài cần cải thiện sẽ được bỏ qua.'
                : mode === 'STRONG'
                  ? 'Mỗi em nhận các bài đã vững để đi xa hơn.'
                  : 'Mỗi em học sinh cùng học các bài này.'}
            </p>
            {mode === 'COMMON' &&
              (!subjectId ? (
                <Skeleton active paragraph={{ rows: 2 }} />
              ) : (
                <>
                  <Select
                    aria-label="Bộ sách"
                    loading={series.isLoading}
                    value={activeSeriesId}
                    onChange={(value) => {
                      setSeriesId(value)
                      setCommonIds([])
                    }}
                    options={(series.data ?? []).map((s) => ({ value: s.textbookSeriesId, label: s.name }))}
                    placeholder="Chọn bộ sách"
                  />
                  {tree.isLoading ? (
                    <Skeleton active paragraph={{ rows: 4 }} />
                  ) : treeData.length === 0 ? (
                    <Empty description="Chưa có chương trình cho môn và khối này." />
                  ) : (
                    <div className="lp-live-tree">
                      <Tree
                        checkable
                        selectable={false}
                        treeData={treeData}
                        checkedKeys={commonIds}
                        onCheck={(checked) => {
                          const keys = (Array.isArray(checked) ? checked : checked.checked).map(String)
                          setCommonIds(keys.filter((key) => !key.startsWith('chapter:')))
                        }}
                      />
                    </div>
                  )}
                </>
              ))}
          </section>

          <section className="lp-live-form-section" aria-labelledby="lp-bulk-preview">
            <h4 id="lp-bulk-preview">
              Xem trước: tạo {ready.length}/{studentIds.length} lộ trình
            </h4>
            {loadingSuggestions && <Alert type="info" showIcon message="Đang tải dữ liệu học sinh…" />}
            <Table size="small" rowKey="studentId" columns={previewColumns} dataSource={plans} pagination={false} scroll={{ y: mode === 'COMMON' ? 'max(100px, calc(100vh - 640px))' : 'max(140px, calc(100vh - 400px))' }} />
          </section>
        </div>
        <div className="lp-live-split-side">
          <section className="lp-live-form-section" aria-labelledby="lp-bulk-schedule">
            <h4 id="lp-bulk-schedule">2. Lịch học (chung)</h4>
            <div className="lp-live-grid">
              <label className="lp-live-field" htmlFor="lp-bulk-start">
                <span>Ngày bắt đầu</span>
                <DatePicker id="lp-bulk-start" value={startDate} format="DD/MM/YYYY" allowClear={false} onChange={(v) => v && setStartDate(v)} />
              </label>
              <label className="lp-live-field" htmlFor="lp-bulk-weeks">
                <span>Số tuần</span>
                <InputNumber id="lp-bulk-weeks" min={1} max={26} value={weeks} onChange={(v) => setWeeks(v ?? 1)} />
              </label>
              <label className="lp-live-field" htmlFor="lp-bulk-minutes">
                <span>Phút mỗi buổi</span>
                <InputNumber id="lp-bulk-minutes" min={15} max={180} step={5} value={minutes} onChange={(v) => setMinutes(v ?? DEFAULT_SESSION_MINUTES)} />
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
            <p className="lp-live-muted">Tổng {totalSessions} buổi. Mỗi em cần ít nhất (số bài + 1) buổi.</p>
          </section>

          <section className="lp-live-form-section" aria-labelledby="lp-bulk-goal">
            <h4 id="lp-bulk-goal">3. Mục tiêu</h4>
            <Segmented<LearningPathGoal> options={goalOptions} value={goal} onChange={setGoal} />
            <label className="lp-live-switch" htmlFor="lp-bulk-pretest">
              <Switch id="lp-bulk-pretest" checked={includePreTest} onChange={setIncludePreTest} />
              <span>Kiểm tra đầu vào (hệ thống tự điều chỉnh theo kết quả của từng em)</span>
            </label>
          </section>

          <div className="lp-live-actions">
            <Button onClick={onBack}>Chọn lại học sinh</Button>
            <Button
              type="primary"
              disabled={ready.length === 0 || weekdays.length === 0 || loadingSuggestions}
              onClick={() => void createAll()}
            >
              Tạo {ready.length} lộ trình nháp
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
