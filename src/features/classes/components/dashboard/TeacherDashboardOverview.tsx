import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQueries } from '@tanstack/react-query'
import { Alert, Button, Input, Pagination, Select, Spin, Table } from 'antd'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  DollarOutlined,
  FileDoneOutlined,
  ReadOutlined,
  SearchOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { ROUTES, teacherOverviewPath } from '@/shared/constants/routes'
import { TeacherSessionAttendancePanel } from '@/features/attendance'
import { useScheduleCalendar } from '@/features/schedules'
import { teacherStudentListApi } from '../../api/classStudents.api'
import { useTeacherClasses } from '../../hooks/useTeacherClasses'
import {
  useTeacherClassSituation,
  type ExamScorePoint,
} from '../../hooks/useTeacherClassSituation'
import type { TeacherOwnedClass } from '../../types/class.types'
import type { StudentListStatusFilter } from '../../types/classStudent.types'
import { academicLevelCssModifier, formatAssessmentScore } from '../../utils/studentAssessmentPresentation'
import { getTaughtSessionsRange, mapTaughtClassSessions } from '../../utils/teacherOverviewPresentation'
import { scoreBandCounts } from '../../utils/teacherDashboardScores'
import './teacher-dashboard-overview.css'

type ClassView = {
  classId: string
  className: string
  tone: TeacherOwnedClass['tone']
  status: TeacherOwnedClass['status']
  studentCount: number
  metaLabel: string | null
  metaError: boolean
  tuitionAmount: string
  tuitionLoading: boolean
  tuitionError: boolean
  tuitionIssues: number
  gradingCount: number
  gradingLoading: boolean
  gradingError: boolean
  pendingCount: number
  pendingLoading: boolean
  pendingError: boolean
  scheduleLoading: boolean
  scheduleError: boolean
  nextSession: string | null
  sessions: Array<{ sessionId: string; day: string; weekday: string; title: string; detail: string }>
  examsLoading: boolean
  examsError: boolean
  exams: ExamScorePoint[]
  ready: boolean
  error: boolean
}

type IssueFilter = 'all' | 'issues' | 'grading' | 'tuition' | 'pending'

function OwnedClasses({ children }: { children: (classes: TeacherOwnedClass[]) => ReactNode }) {
  const classes = useTeacherClasses()
  if (classes.isLoading) return <div className="teacher-situation-state"><Spin /> Đang tải danh sách lớp…</div>
  if (classes.isError) {
    return <Alert type="error" showIcon title="Không thể tải danh sách lớp" action={<Button onClick={() => void classes.refetch()}>Thử lại</Button>} />
  }
  const owned = classes.data ?? []
  if (owned.length === 0) return <Alert type="info" showIcon title="Bạn chưa có lớp nào." />
  return children(owned)
}

function toClassView(classItem: TeacherOwnedClass, situation: ReturnType<typeof useTeacherClassSituation>): ClassView {
  const next = situation.schedule.items[0]
  return {
    classId: situation.classId,
    className: situation.className,
    tone: classItem.tone,
    status: classItem.status,
    studentCount: situation.studentCount,
    metaLabel: situation.metaLabel,
    metaError: situation.metaError,
    tuitionAmount: situation.tuition.amount,
    tuitionLoading: situation.tuition.loading,
    tuitionError: situation.tuition.error,
    tuitionIssues: situation.attention.filter(item => item.id.startsWith('review-') || item.id.startsWith('overdue-')).length,
    gradingCount: situation.gradingCount,
    gradingLoading: situation.gradingLoading,
    gradingError: situation.gradingError,
    pendingCount: situation.pendingCount ?? 0,
    pendingLoading: situation.pendingLoading,
    pendingError: situation.pendingError,
    scheduleLoading: situation.schedule.loading,
    scheduleError: situation.schedule.error,
    nextSession: next ? `${next.day} ${next.weekday} · ${next.title} · ${next.detail}` : null,
    sessions: situation.schedule.items.map(item => ({
      sessionId: item.sessionId,
      day: item.day,
      weekday: item.weekday,
      title: item.title,
      detail: item.detail,
    })),
    examsLoading: situation.exams.loading,
    examsError: situation.exams.error,
    exams: situation.exams.points,
    ready: situation.ready,
    error: situation.tuition.error || situation.gradingError || situation.pendingError,
  }
}

function SituationProbe({
  classItem,
  exams,
  retries,
  onView,
}: {
  classItem: TeacherOwnedClass
  exams: boolean
  retries: { current: Record<string, () => void> }
  onView: (classId: string, view: ClassView | null) => void
}) {
  const situation = useTeacherClassSituation(classItem, exams)
  const onViewRef = useRef(onView)
  onViewRef.current = onView
  retries.current[classItem.classId] = situation.retry
  const serialized = JSON.stringify(toClassView(classItem, situation))
  useEffect(() => {
    onViewRef.current(classItem.classId, JSON.parse(serialized) as ClassView)
  }, [classItem.classId, serialized])
  useEffect(() => () => onViewRef.current(classItem.classId, null), [classItem.classId])
  return null
}

function useClassViews(owned: TeacherOwnedClass[], exams: boolean) {
  const [views, setViews] = useState<Record<string, ClassView>>({})
  const retries = useRef<Record<string, () => void>>({})
  const onView = useCallback((classId: string, view: ClassView | null) => {
    setViews(current => {
      if (view == null) {
        if (!(classId in current)) return current
        const next = { ...current }
        delete next[classId]
        return next
      }
      if (JSON.stringify(current[classId]) === JSON.stringify(view)) return current
      return { ...current, [classId]: view }
    })
  }, [])
  const probes = owned.map(item => (
    <SituationProbe key={item.classId} classItem={item} exams={exams} retries={retries} onView={onView} />
  ))
  return { views, retries, probes }
}

function useDebounced(value: string) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), 300)
    return () => window.clearTimeout(timer)
  }, [value])
  return debounced
}

function usePaged<T>(items: T[], pageSize: number, resetKey: string) {
  const [page, setPage] = useState(1)
  const [seenKey, setSeenKey] = useState(resetKey)
  if (seenKey !== resetKey) {
    setSeenKey(resetKey)
    setPage(1)
  }
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  if (page > pageCount) setPage(pageCount)
  const safePage = Math.min(page, pageCount)
  const start = (safePage - 1) * pageSize
  return { page: safePage, setPage, slice: items.slice(start, start + pageSize), total: items.length }
}

function readHash(prefix: string) {
  const id = window.location.hash.replace('#', '')
  if (!id.startsWith(prefix)) return ''
  return decodeURIComponent(id.slice(prefix.length))
}

function Toolbar({
  search,
  onSearch,
  placeholder,
  total,
  extra,
}: {
  search: string
  onSearch: (value: string) => void
  placeholder: string
  total?: number
  extra?: ReactNode
}) {
  return (
    <div className="teacher-dashboard-toolbar">
      <Input allowClear prefix={<SearchOutlined />} placeholder={placeholder} value={search} onChange={event => onSearch(event.target.value)} />
      {extra}
      {total == null ? null : <span className="teacher-dashboard-toolbar__count">{total} kết quả</span>}
    </div>
  )
}

function Pager({ page, total, pageSize, onChange }: { page: number; total: number; pageSize: number; onChange: (page: number) => void }) {
  if (total <= pageSize) return null
  return (
    <div className="teacher-dashboard-pager">
      <Pagination current={page} total={total} pageSize={pageSize} showSizeChanger={false} onChange={onChange} />
    </div>
  )
}

function countText(loading: boolean, error: boolean, value: number) {
  if (loading) return 'Đang tải…'
  if (error) return 'Không thể tải'
  return String(value)
}

function matchesIssue(view: ClassView | undefined, filter: IssueFilter) {
  if (!view?.ready) return false
  if (filter === 'grading') return !view.gradingError && view.gradingCount > 0
  if (filter === 'tuition') return !view.tuitionError && view.tuitionIssues > 0
  if (filter === 'pending') return !view.pendingError && view.pendingCount > 0
  if (filter === 'issues') {
    return (!view.tuitionError && view.tuitionIssues > 0)
      || (!view.gradingError && view.gradingCount > 0)
      || (!view.pendingError && view.pendingCount > 0)
  }
  return true
}

export function DashboardSummary() {
  return (
    <OwnedClasses>
      {owned => <SummaryBoard owned={owned} />}
    </OwnedClasses>
  )
}

function SummaryBoard({ owned }: { owned: TeacherOwnedClass[] }) {
  const navigate = useNavigate()
  const { views, probes } = useClassViews(owned, false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'issues'>('all')
  const query = search.trim().toLowerCase()
  const named = owned.filter(item => item.className.toLowerCase().includes(query))
  const filtered = filter === 'all' ? named : named.filter(item => matchesIssue(views[item.classId], 'issues'))
  const waiting = owned.some(item => !views[item.classId]?.ready)
  const hasError = owned.some(item => views[item.classId]?.error)
  const paged = usePaged(filtered, 5, `${query}|${filter}`)
  const totals = owned.reduce((sum, item) => {
    const view = views[item.classId]
    if (!view?.ready) return sum
    return {
      students: sum.students + view.studentCount,
      tuition: sum.tuition + view.tuitionIssues,
      grading: sum.grading + view.gradingCount,
      pending: sum.pending + view.pendingCount,
    }
  }, { students: 0, tuition: 0, grading: 0, pending: 0 })

  return (
    <section className="teacher-situation" aria-label="Tổng quát">
      {probes}
      {waiting ? <div className="teacher-situation-state"><Spin /> Đang tổng hợp số liệu…</div> : (
        <div className="teacher-dashboard-stats">
          <Stat icon={<ReadOutlined />} label="Số lớp" value={String(owned.length)} to={`${ROUTES.teacherDashboard}?section=classes`} />
          <Stat icon={<TeamOutlined />} label="Tổng sĩ số" value={String(totals.students)} to={`${ROUTES.teacherDashboard}?section=students`} />
          <Stat icon={<DollarOutlined />} label="Học phí chờ duyệt hoặc quá hạn" value={String(totals.tuition)} to={`${ROUTES.teacherDashboard}?section=tuition`} />
          <Stat icon={<FileDoneOutlined />} label="Bài chờ chấm" value={String(totals.grading)} to={`${ROUTES.teacherDashboard}?section=classes`} />
          <Stat icon={<UserAddOutlined />} label="Yêu cầu vào lớp" value={String(totals.pending)} to={`${ROUTES.teacherDashboard}?section=classes`} />
        </div>
      )}
      {hasError ? <Alert type="warning" showIcon title="Một số lớp chưa tải được số liệu" /> : null}
      <section className="teacher-dashboard-panel">
        <Toolbar
          search={search}
          onSearch={setSearch}
          placeholder="Tìm theo tên lớp"
          total={filtered.length}
          extra={(
            <Select
              aria-label="Lọc lớp"
              value={filter}
              onChange={setFilter}
              options={[{ value: 'all', label: 'Tất cả' }, { value: 'issues', label: 'Có việc cần xử lý' }]}
            />
          )}
        />
        {filter === 'issues' && waiting && filtered.length === 0 ? <div className="teacher-situation-state"><Spin /> Đang tổng hợp số liệu…</div>
          : filtered.length === 0 ? <p className="teacher-situation__empty">Không có kết quả phù hợp.</p>
            : (
              <Table
                rowKey="classId"
                pagination={false}
                dataSource={paged.slice}
                rowClassName={() => 'teacher-dashboard-row'}
                onRow={row => ({
                  onClick: () => navigate(`${ROUTES.teacherDashboard}?section=classes#situation-${encodeURIComponent(row.classId)}`),
                })}
                columns={[
                  { title: 'Lớp', dataIndex: 'className' },
                  { title: 'Sĩ số', dataIndex: 'studentCount' },
                  {
                    title: 'Học phí cần xử lý',
                    render: (_, row) => countText(views[row.classId]?.tuitionLoading ?? true, views[row.classId]?.tuitionError ?? false, views[row.classId]?.tuitionIssues ?? 0),
                  },
                  {
                    title: 'Bài chờ chấm',
                    render: (_, row) => countText(views[row.classId]?.gradingLoading ?? true, views[row.classId]?.gradingError ?? false, views[row.classId]?.gradingCount ?? 0),
                  },
                  {
                    title: 'Chờ duyệt',
                    render: (_, row) => countText(views[row.classId]?.pendingLoading ?? true, views[row.classId]?.pendingError ?? false, views[row.classId]?.pendingCount ?? 0),
                  },
                ]}
              />
            )}
        <Pager page={paged.page} total={paged.total} pageSize={5} onChange={paged.setPage} />
      </section>
    </section>
  )
}

function Stat({ icon, label, value, to }: { icon: ReactNode; label: string; value: string; to: string }) {
  return (
    <Link className="teacher-dashboard-stat" to={to}>
      <span className="teacher-dashboard-stat__icon">{icon}</span>
      <span>
        <span>{label}</span>
        <strong>{value}</strong>
      </span>
    </Link>
  )
}

export function DashboardStudents() {
  return (
    <OwnedClasses>
      {owned => <StudentBoard owned={owned} />}
    </OwnedClasses>
  )
}

async function loadClassStudents(classId: string, q: string | undefined, status: StudentListStatusFilter) {
  const enrollment = status === 'all' ? undefined : status
  const first = await teacherStudentListApi.getStudents({ classId, q, status: enrollment, page: 1, pageSize: 100 })
  const items = [...first.items]
  let page = 1
  while (items.length < first.totalCount && page < 20) {
    page += 1
    const next = await teacherStudentListApi.getStudents({ classId, q, status: enrollment, page, pageSize: 100 })
    items.push(...next.items)
    if (next.items.length === 0) break
  }
  return { className: first.className, items }
}

function StudentBoard({ owned }: { owned: TeacherOwnedClass[] }) {
  const [search, setSearch] = useState('')
  const [classId, setClassId] = useState('all')
  const [status, setStatus] = useState<StudentListStatusFilter>('Active')
  const debounced = useDebounced(search).trim()
  const scoped = owned.filter(item => classId === 'all' || item.classId === classId)
  const lists = useQueries({
    queries: scoped.map(item => ({
      queryKey: ['teacher-dashboard', 'students', item.classId, debounced, status],
      queryFn: () => loadClassStudents(item.classId, debounced || undefined, status),
    })),
  })
  const rows = scoped.flatMap((item, index) => (lists[index]?.data?.items ?? []).map(student => ({
    key: `${item.classId}-${student.studentId}`,
    fullName: student.fullName,
    className: lists[index]?.data?.className || item.className,
    phone: student.phone,
    email: student.email,
    enrollmentStatus: student.enrollmentStatus,
    enrollmentLabel: student.enrollmentLabel,
    averageScore: student.averageScore,
    academicLevel: student.academicLevel,
  }))).sort((left, right) => left.fullName.localeCompare(right.fullName, 'vi') || left.className.localeCompare(right.className, 'vi'))
  const waiting = lists.some(result => result.isLoading)
  const failed = scoped.filter((_, index) => lists[index]?.isError)
  const paged = usePaged(rows, 10, `${debounced}|${classId}|${status}`)
  return (
    <section className="teacher-situation" aria-label="Học sinh">
      <section className="teacher-dashboard-panel">
        <Toolbar
          search={search}
          onSearch={setSearch}
          placeholder="Tìm theo tên học sinh"
          total={waiting && rows.length === 0 ? undefined : rows.length}
          extra={(
            <>
              <Select
                aria-label="Lọc lớp"
                value={classId}
                onChange={setClassId}
                options={[{ value: 'all', label: 'Tất cả lớp' }, ...owned.map(item => ({ value: item.classId, label: item.className }))]}
              />
              <Select
                aria-label="Lọc trạng thái"
                value={status}
                onChange={setStatus}
                options={[
                  { value: 'Active', label: 'Đang học' },
                  { value: 'all', label: 'Tất cả trạng thái' },
                  { value: 'Left', label: 'Đã rời' },
                  { value: 'Removed', label: 'Đã bị xóa' },
                ]}
              />
            </>
          )}
        />
        {failed.map(item => {
          const index = scoped.findIndex(scopedItem => scopedItem.classId === item.classId)
          return (
            <Alert
              key={item.classId}
              type="error"
              showIcon
              title={`Không thể tải học sinh ${item.className}`}
              action={<Button onClick={() => void lists[index]?.refetch()}>Thử lại</Button>}
            />
          )
        })}
        {waiting && rows.length === 0 ? <div className="teacher-situation-state"><Spin /> Đang tải học sinh…</div>
          : rows.length === 0 ? <p className="teacher-situation__empty">Không có kết quả phù hợp.</p>
            : (
              <Table
                rowKey="key"
                pagination={false}
                dataSource={paged.slice}
                columns={[
                  { title: 'Học sinh', dataIndex: 'fullName' },
                  { title: 'Lớp', dataIndex: 'className' },
                  { title: 'Số điện thoại', dataIndex: 'phone', render: value => value || '' },
                  { title: 'Email', dataIndex: 'email' },
                  {
                    title: 'Trạng thái',
                    render: (_, student) => (
                      <span className={`teacher-dashboard-status teacher-dashboard-status--${student.enrollmentStatus.toLowerCase()}`}>
                        {student.enrollmentLabel}
                      </span>
                    ),
                  },
                  {
                    title: 'Điểm trung bình',
                    align: 'center',
                    width: 140,
                    onHeaderCell: () => ({ className: 'teacher-dashboard-score-col' }),
                    onCell: () => ({ className: 'teacher-dashboard-score-col' }),
                    render: (_, student) => student.averageScore == null ? '' : (
                      <span className={`teacher-dashboard-score${student.academicLevel ? ` teacher-dashboard-score--${academicLevelCssModifier(student.academicLevel)}` : ''}`}>
                        {formatAssessmentScore(student.averageScore)}
                      </span>
                    ),
                  },
                ]}
              />
            )}
        <Pager page={paged.page} total={paged.total} pageSize={10} onChange={paged.setPage} />
      </section>
    </section>
  )
}

export function DashboardClasses() {
  return (
    <OwnedClasses>
      {owned => <ClassDirectory owned={owned} />}
    </OwnedClasses>
  )
}

function ClassDirectory({ owned }: { owned: TeacherOwnedClass[] }) {
  const { views, retries, probes } = useClassViews(owned, false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<IssueFilter>('all')
  const query = search.trim().toLowerCase()
  const named = owned.filter(item => item.className.toLowerCase().includes(query))
  const filtered = filter === 'all' ? named : named.filter(item => matchesIssue(views[item.classId], filter))
  const waiting = named.some(item => !views[item.classId]?.ready)
  const paged = usePaged(filtered, 6, `${query}|${filter}`)
  const hashId = readHash('situation-')
  const hashIndex = hashId ? filtered.findIndex(item => item.classId === hashId) : -1
  const hashPage = hashIndex >= 0 ? Math.floor(hashIndex / 6) + 1 : 0
  const [hashApplied, setHashApplied] = useState(false)
  if (!hashApplied && hashPage > 0 && hashPage !== paged.page) {
    setHashApplied(true)
    paged.setPage(hashPage)
  }

  return (
    <section className="teacher-situation" aria-label="Lớp học">
      {probes}
      <section className="teacher-dashboard-panel">
        <Toolbar
          search={search}
          onSearch={setSearch}
          placeholder="Tìm theo tên lớp"
          total={filtered.length}
          extra={(
            <Select
              aria-label="Lọc lớp"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'Tất cả' },
                { value: 'grading', label: 'Có bài cần chấm' },
                { value: 'tuition', label: 'Có học phí cần xử lý' },
                { value: 'pending', label: 'Có yêu cầu vào lớp' },
              ]}
            />
          )}
        />
        {filter !== 'all' && waiting && filtered.length === 0 ? <div className="teacher-situation-state"><Spin /> Đang tải danh sách lớp…</div>
          : filtered.length === 0 ? <p className="teacher-situation__empty">Không có kết quả phù hợp.</p>
            : (
              <div className="teacher-class-grid">
                {paged.slice.map(item => (
                  <ClassTile key={item.classId} classItem={item} view={views[item.classId]} onRetry={() => retries.current[item.classId]?.()} />
                ))}
              </div>
            )}
        <Pager page={paged.page} total={paged.total} pageSize={6} onChange={paged.setPage} />
      </section>
      <HashScroll />
    </section>
  )
}

function ClassTile({ classItem, view, onRetry }: { classItem: TeacherOwnedClass; view?: ClassView; onRetry: () => void }) {
  const navigate = useNavigate()
  const active = classItem.status === 'Active'
  const open = () => navigate(teacherOverviewPath(classItem.classId))
  const retry = (event: { stopPropagation: () => void }) => {
    event.stopPropagation()
    onRetry()
  }
  return (
    <article
      className={`teacher-class-tile teacher-class-tile--open teacher-class-tile--${classItem.tone}`}
      id={`situation-${classItem.classId}`}
      role="link"
      tabIndex={0}
      onClick={open}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        open()
      }}
    >
      <div className="teacher-class-tile__top">
        <h2>{classItem.className}</h2>
        <span className={`teacher-class-tile__status${active ? '' : ' is-completed'}`}>{active ? 'Đang hoạt động' : 'Đã hoàn thành'}</span>
      </div>
      {view?.metaError
        ? <p>Không thể tải khối và môn học. <button type="button" onClick={retry}>Thử lại</button></p>
        : <p>{view?.metaLabel ?? 'Đang tải khối và môn học…'}</p>}
      <small>{classItem.studentCount} học sinh</small>
      <small>{view?.scheduleLoading ? 'Đang tải lịch…' : view?.scheduleError ? 'Không thể tải lịch' : view?.nextSession ?? 'Không còn buổi trong tuần'}</small>
      {!view?.scheduleError ? null : <button type="button" onClick={retry}>Thử lại lịch</button>}
      <Link to={`${ROUTES.teacherSchedules}?classId=${encodeURIComponent(classItem.classId)}`} onClick={event => event.stopPropagation()}>Xem lịch</Link>
      <div className="teacher-class-tile__stats">
        <div>
          <small>Bài cần chấm</small>
          <strong>{countText(view?.gradingLoading ?? true, view?.gradingError ?? false, view?.gradingCount ?? 0)}</strong>
        </div>
        <div>
          <small>Chờ duyệt</small>
          <strong>{countText(view?.pendingLoading ?? true, view?.pendingError ?? false, view?.pendingCount ?? 0)}</strong>
        </div>
        <div>
          <small>Học phí cần xử lý</small>
          <strong>{countText(view?.tuitionLoading ?? true, view?.tuitionError ?? false, view?.tuitionIssues ?? 0)}</strong>
        </div>
      </div>
    </article>
  )
}

export function DashboardAttendance() {
  return (
    <OwnedClasses>
      {owned => <AttendanceBoard owned={owned} />}
    </OwnedClasses>
  )
}

function AttendanceBoard({ owned }: { owned: TeacherOwnedClass[] }) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const taught = useMemo(() => getTaughtSessionsRange(), [])
  const { weeks, retries, probes } = useWeekSessions(owned, taught.start, taught.end)
  const visible = owned.filter(item => {
    if (!query || item.className.toLowerCase().includes(query)) return true
    const view = weeks[item.classId]
    if (!view || view.loading) return false
    return view.sessions.some(session => session.title.toLowerCase().includes(query))
  })
  const waiting = Boolean(query) && owned.some(item => {
    if (item.className.toLowerCase().includes(query)) return false
    const view = weeks[item.classId]
    return !view || view.loading
  })
  const paged = usePaged(visible, 6, query)
  return (
    <section className="teacher-situation" aria-label="Điểm danh">
      {probes}
      <section className="teacher-dashboard-panel">
        <Toolbar
          search={search}
          onSearch={setSearch}
          placeholder="Tìm theo tên lớp hoặc tên buổi"
          total={visible.length}
        />
        {waiting && visible.length === 0 ? <div className="teacher-situation-state"><Spin /> Đang tải lịch…</div>
          : visible.length === 0 ? <p className="teacher-situation__empty">{query ? 'Không có kết quả phù hợp.' : 'Chưa có buổi đã học.'}</p> : (
          <div className="teacher-class-grid">
            {paged.slice.map(item => (
              <AttendanceTile
                key={item.classId}
                classItem={item}
                view={weeks[item.classId]}
                query={query}
                onRetry={() => retries.current[item.classId]?.()}
              />
            ))}
          </div>
        )}
        <Pager page={paged.page} total={paged.total} pageSize={6} onChange={paged.setPage} />
      </section>
    </section>
  )
}

type WeekSession = ReturnType<typeof mapTaughtClassSessions>[number]
type WeekView = { loading: boolean; error: boolean; sessions: WeekSession[] }

function useWeekSessions(owned: TeacherOwnedClass[], start: string, end: string) {
  const [weeks, setWeeks] = useState<Record<string, WeekView>>({})
  const retries = useRef<Record<string, () => void>>({})
  const onView = useCallback((classId: string, view: WeekView | null) => {
    setWeeks(current => {
      if (view == null) {
        if (!(classId in current)) return current
        const next = { ...current }
        delete next[classId]
        return next
      }
      if (JSON.stringify(current[classId]) === JSON.stringify(view)) return current
      return { ...current, [classId]: view }
    })
  }, [])
  const probes = owned.map(item => (
    <WeekProbe key={item.classId} classId={item.classId} start={start} end={end} retries={retries} onView={onView} />
  ))
  return { weeks, retries, probes }
}

function WeekProbe({
  classId,
  start,
  end,
  retries,
  onView,
}: {
  classId: string
  start: string
  end: string
  retries: { current: Record<string, () => void> }
  onView: (classId: string, view: WeekView | null) => void
}) {
  const calendar = useScheduleCalendar(start, end, classId, true)
  const onViewRef = useRef(onView)
  onViewRef.current = onView
  retries.current[classId] = () => { void calendar.refetch() }
  const view: WeekView = {
    loading: calendar.isLoading,
    error: calendar.isError,
    sessions: mapTaughtClassSessions(calendar.data?.sessions ?? [], classId),
  }
  const serialized = JSON.stringify(view)
  useEffect(() => {
    onViewRef.current(classId, JSON.parse(serialized) as WeekView)
  }, [classId, serialized])
  useEffect(() => () => onViewRef.current(classId, null), [classId])
  return null
}

function AttendanceTile({
  classItem,
  view,
  query,
  onRetry,
}: {
  classItem: TeacherOwnedClass
  view?: WeekView
  query: string
  onRetry: () => void
}) {
  const active = classItem.status === 'Active'
  const classHit = !query || classItem.className.toLowerCase().includes(query)
  const sessions = !view || classHit ? view?.sessions ?? [] : view.sessions.filter(session => session.title.toLowerCase().includes(query))
  const loading = !view || view.loading
  const [openId, setOpenId] = useState<string | null>(null)
  const selected = sessions.some(session => session.sessionId === openId) ? openId : sessions[0]?.sessionId
  return (
    <article className={`teacher-class-tile teacher-class-tile--${classItem.tone}`}>
      <div className="teacher-class-tile__top">
        <h2>{classItem.className}</h2>
        <span className={`teacher-class-tile__status${active ? '' : ' is-completed'}`}>{active ? 'Đang hoạt động' : 'Đã hoàn thành'}</span>
      </div>
      <small>{loading ? 'Đang tải lịch…' : `${sessions.length} buổi đã học`}</small>
      {view?.error ? <p>Không thể tải lịch. <button type="button" onClick={onRetry}>Thử lại</button></p>
        : loading ? null
          : sessions.length === 0 ? <p>Chưa có buổi đã học.</p>
            : (
              <ul className="teacher-class-tile__sessions">
                {sessions.map(session => {
                  const open = session.sessionId === selected
                  return (
                    <li key={session.sessionId}>
                      <button
                        type="button"
                        className={`teacher-class-tile__session${open ? ' is-open' : ''}`}
                        aria-expanded={open}
                        onClick={() => setOpenId(session.sessionId)}
                      >
                        {session.day} {session.weekday} · {session.title} · {session.detail}
                      </button>
                      {open ? <TeacherSessionAttendancePanel sessionId={session.sessionId} className={classItem.className} /> : null}
                    </li>
                  )
                })}
              </ul>
            )}
      <div className="teacher-class-tile__foot">
        <Link to={`${ROUTES.teacherSchedules}?classId=${encodeURIComponent(classItem.classId)}`}>Mở lịch</Link>
      </div>
    </article>
  )
}

export function DashboardReports() {
  return (
    <OwnedClasses>
      {owned => <ReportBoard owned={owned} />}
    </OwnedClasses>
  )
}

function ReportBoard({ owned }: { owned: TeacherOwnedClass[] }) {
  const { views, retries, probes } = useClassViews(owned, true)
  const [search, setSearch] = useState('')
  const [classId, setClassId] = useState('all')
  const query = search.trim().toLowerCase()
  const filtered = owned.filter(item => {
    if (classId !== 'all' && item.classId !== classId) return false
    if (!query) return true
    if (item.className.toLowerCase().includes(query)) return true
    const view = views[item.classId]
    if (!view || view.examsLoading) return false
    return view.exams.some(exam => exam.title.toLowerCase().includes(query))
  })
  const paged = usePaged(filtered, 5, `${query}|${classId}`)
  return (
    <section className="teacher-situation" aria-label="Báo cáo">
      {probes}
      <section className="teacher-dashboard-panel">
        <Toolbar
          search={search}
          onSearch={setSearch}
          placeholder="Tìm theo tên lớp hoặc bài kiểm tra"
          total={filtered.length}
          extra={(
            <Select
              aria-label="Lọc lớp"
              value={classId}
              onChange={setClassId}
              options={[{ value: 'all', label: 'Tất cả lớp' }, ...owned.map(item => ({ value: item.classId, label: item.className }))]}
            />
          )}
        />
        {filtered.length === 0 ? <p className="teacher-situation__empty">Không có kết quả phù hợp.</p> : null}
      </section>
      {paged.slice.map(item => {
        const view = views[item.classId]
        const classHit = !query || item.className.toLowerCase().includes(query)
        const points = !view || classHit ? view?.exams ?? [] : view.exams.filter(exam => exam.title.toLowerCase().includes(query))
        return (
          <article key={item.classId} className="teacher-situation-class" id={`report-${item.classId}`}>
            <header>
              <div>
                <h2>{item.className}</h2>
                {view?.metaError
                  ? <p>Không thể tải khối và môn học. <button type="button" onClick={() => retries.current[item.classId]?.()}>Thử lại</button></p>
                  : <p>{view?.metaLabel ?? 'Đang tải khối và môn học…'}</p>}
              </div>
            </header>
            <ExamScoreChart
              loading={view?.examsLoading ?? true}
              error={view?.examsError ?? false}
              points={points}
              onRetry={() => retries.current[item.classId]?.()}
            />
          </article>
        )
      })}
      <Pager page={paged.page} total={paged.total} pageSize={5} onChange={paged.setPage} />
    </section>
  )
}

function HashScroll() {
  useEffect(() => {
    const id = window.location.hash.replace('#', '')
    if (!id) return
    document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }, [])
  return null
}

function ExamScoreChart({
  loading,
  error,
  points,
  onRetry,
}: {
  loading: boolean
  error: boolean
  points: ExamScorePoint[]
  onRetry: () => void
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = points.find(point => point.assignmentId === selectedId) ?? null
  useEffect(() => {
    if (selectedId && !selected) setSelectedId(null)
  }, [selected, selectedId])

  return (
    <section className="teacher-situation-chart" aria-label="Điểm trung bình từng bài kiểm tra">
      <h3>Điểm trung bình từng bài kiểm tra</h3>
      {loading ? <div className="teacher-situation-state"><Spin /> Đang tải điểm bài kiểm tra…</div>
        : error ? <Alert type="error" showIcon title="Không thể tải điểm bài kiểm tra" action={<Button onClick={onRetry}>Thử lại</Button>} />
          : points.length === 0 ? <p className="teacher-situation__empty">Chưa có bài kiểm tra đã chấm.</p>
            : (
              <>
                <div className="teacher-situation-chart__plot">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={points.map(point => ({ ...point, x: point.assignmentId }))} margin={{ top: 28, right: 16, left: 0, bottom: 24 }}>
                      <CartesianGrid stroke="#efdcc4" vertical={false} />
                      <XAxis dataKey="x" interval={0} height={32} tick={<ExamTick points={points} />} />
                      <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} width={36} />
                      <Tooltip content={<ExamTooltip />} />
                      <Line
                        type="monotone"
                        dataKey="average"
                        stroke="#ff5d13"
                        strokeWidth={2}
                        dot={{ r: 5, cursor: 'pointer' }}
                        activeDot={{ r: 7, cursor: 'pointer' }}
                        onClick={(state) => {
                          const id = pointId(state)
                          if (!id) return
                          setSelectedId(current => current === id ? null : id)
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <ul className="teacher-situation-exams">
                  {points.map(point => (
                    <li key={point.assignmentId}>
                      <button
                        type="button"
                        className={selectedId === point.assignmentId ? 'is-selected' : undefined}
                        onClick={() => setSelectedId(current => current === point.assignmentId ? null : point.assignmentId)}
                      >
                        <time>{dayjs(point.deadline).format('DD/MM')}</time>
                        <span>{point.title}</span>
                        <strong>{formatAssessmentScore(point.average)}</strong>
                      </button>
                    </li>
                  ))}
                </ul>
                {selected ? <ScoreDistribution point={selected} /> : <p className="teacher-situation__empty">Bấm một bài kiểm tra để xem phân bố điểm.</p>}
              </>
            )}
    </section>
  )
}

function pointId(state: unknown) {
  if (!state || typeof state !== 'object' || !('payload' in state)) return null
  const payload = (state as { payload?: { assignmentId?: string } }).payload
  return payload?.assignmentId ?? null
}

function ExamTick({ x, y, payload, points }: { x?: number; y?: number; payload?: { value?: string }; points: ExamScorePoint[] }) {
  const point = points.find(item => item.assignmentId === payload?.value)
  if (!point || x == null || y == null) return <g />
  return (
    <g transform={`translate(${x},${y})`}>
      <text dy={14} textAnchor="middle" fill="#4775c5" fontSize={11}>{dayjs(point.deadline).format('DD/MM')}</text>
    </g>
  )
}

function ExamTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload?: ExamScorePoint }> }) {
  const point = payload?.[0]?.payload
  if (!active || !point) return null
  return (
    <div className="teacher-situation-tooltip">
      <strong>{point.title}</strong>
      <span>{dayjs(point.deadline).format('DD/MM/YYYY')}</span>
      <em>{formatAssessmentScore(point.average)} / 10</em>
    </div>
  )
}

function ScoreDistribution({ point }: { point: ExamScorePoint }) {
  const bands = scoreBandCounts(point.scoresOn10)
  return (
    <div className="teacher-situation-distribution">
      <h3>Phân bố điểm · {point.title}</h3>
      <div className="teacher-situation-chart__plot teacher-situation-chart__plot--short">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bands} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#efdcc4" vertical={false} />
            <XAxis dataKey="label" />
            <YAxis allowDecimals={false} width={36} />
            <Tooltip />
            <Bar dataKey="count" name="Học sinh" fill="#073d7b" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
