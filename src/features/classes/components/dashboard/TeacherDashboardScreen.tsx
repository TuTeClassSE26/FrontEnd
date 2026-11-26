import { useState, type ReactNode } from 'react'
import { Alert, Button, Input, Pagination, Select, Spin, Table } from 'antd'
import { DollarOutlined, FileDoneOutlined, ReadOutlined, SearchOutlined, TeamOutlined, UserAddOutlined } from '@ant-design/icons'
import { Link, useNavigate } from 'react-router-dom'
import { ROUTES, teacherAssignmentsPath, teacherOverviewPath, teacherTuitionPath } from '@/shared/constants/routes'
import { useOpenTeacherClassId } from '@/shared/layouts/TeacherLayout/useOpenTeacherClassId'
import { money, TuitionRevenueChart } from '@/features/tuition'
import { useTeacherDashboard, type TeacherDashboardClassRow } from '../../hooks/useTeacherDashboard'
import type { TeacherDashboardSection } from '../../types/teacherDashboard.types'
import { TeacherDashboardSidebar } from './TeacherDashboardSidebar'
import { TeacherSessionStatsPanel } from './TeacherSessionStatsPanel'

const PAGE_SIZE = 8

const sectionTitles: Record<TeacherDashboardSection, { title: string; subtitle: string }> = {
  overview: { title: 'Tổng quan', subtitle: 'Số liệu chung của các lớp bạn đang dạy' },
  sessions: { title: 'Lớp & buổi học', subtitle: 'Trạng thái lớp, tiến độ và số buổi theo thời gian' },
  tuition: { title: 'Học phí', subtitle: 'Doanh thu học phí đã thu theo thời gian' },
  tasks: { title: 'Việc cần xử lý', subtitle: 'Các lớp có bài chờ chấm, học phí cần duyệt hoặc yêu cầu vào lớp' },
}

function countText(loading: boolean, error: boolean, value: number | null) {
  if (loading) return 'Đang tải…'
  if (error || value == null) return 'Không thể tải'
  return String(value)
}

function hasIssue(row: TeacherDashboardClassRow) {
  return row.pendingCount > 0 || row.tuitionIssueCount > 0 || (row.gradingCount ?? 0) > 0
}

function moneyText(loading: boolean, error: boolean, value: number | null) {
  if (loading) return 'Đang tải…'
  if (error || value == null) return 'Không thể tải'
  return money(value)
}

interface TeacherDashboardScreenProps {
  section: TeacherDashboardSection
  onSection: (section: TeacherDashboardSection) => void
}

export function TeacherDashboardScreen({ section, onSection }: TeacherDashboardScreenProps) {
  const dashboard = useTeacherDashboard()
  const { classes } = dashboard
  const taskCount = dashboard.rows.filter(hasIssue).length
  const heading = sectionTitles[section]

  let content: ReactNode
  if (classes.isLoading) content = <div className="teacher-dashboard-state"><Spin /> Đang tải danh sách lớp…</div>
  else if (classes.isError) {
    content = (
      <Alert
        type="error"
        showIcon
        title="Không thể tải danh sách lớp"
        action={<Button onClick={() => void classes.refetch()}>Thử lại</Button>}
      />
    )
  } else if (dashboard.classCount === 0) content = <Alert type="info" showIcon title="Bạn chưa có lớp nào." />
  else if (section === 'sessions') content = <TeacherSessionStatsPanel />
  else if (section === 'tuition') content = <TuitionSection dashboard={dashboard} />
  else if (section === 'tasks') content = <TasksSection dashboard={dashboard} />
  else content = <OverviewSection dashboard={dashboard} onSection={onSection} />

  return (
    <div className="teacher-dashboard-layout">
      <TeacherDashboardSidebar section={section} taskCount={taskCount} onSection={onSection} />
      <div className="teacher-dashboard-content">
        <div className="teacher-dashboard-screen">
          <header className="teacher-dashboard-heading">
            <h1>{heading.title}</h1>
            <p>{heading.subtitle}</p>
          </header>
          {content}
        </div>
      </div>
    </div>
  )
}

type Dashboard = ReturnType<typeof useTeacherDashboard>

function OverviewSection({ dashboard, onSection }: { dashboard: Dashboard; onSection: (section: TeacherDashboardSection) => void }) {
  const openClassId = useOpenTeacherClassId()
  const pendingClasses = dashboard.rows.filter(row => row.pendingCount > 0)
  const approvalsPath = pendingClasses.length === 1
    ? ROUTES.teacherClassApprovals(pendingClasses[0].classId)
    : ROUTES.teacherClasses
  const showPartialWarning = dashboard.tuition.isError || dashboard.assignmentsError || dashboard.calendar.isError

  return (
    <>
      <div className="teacher-dashboard-stats">
        <Stat tone="blue" icon={<ReadOutlined />} label="Số lớp" value={String(dashboard.classCount)} />
        <Stat tone="violet" icon={<TeamOutlined />} label="Tổng sĩ số" value={String(dashboard.studentCount)} />
        <Stat
          tone="amber"
          icon={<DollarOutlined />}
          label="Học phí đã thu"
          value={moneyText(dashboard.tuition.isLoading, dashboard.tuition.isError, dashboard.collectedTotal)}
        />
        <Stat
          tone="rose"
          icon={<FileDoneOutlined />}
          label="Bài chờ chấm"
          value={countText(dashboard.assignmentsLoading, dashboard.assignmentsError, dashboard.gradingCount)}
        />
        <Stat tone="green" icon={<UserAddOutlined />} label="Yêu cầu vào lớp" value={String(dashboard.pendingCount)} />
      </div>
      {showPartialWarning ? <Alert type="warning" showIcon title="Một số số liệu chưa tải được" /> : null}
      <AttentionNotice
        tuitionIssues={dashboard.tuition.isSuccess ? dashboard.tuitionIssueCount : 0}
        grading={dashboard.assignmentsLoading || dashboard.assignmentsError ? 0 : dashboard.gradingCount ?? 0}
        pending={dashboard.pendingCount}
        tuitionTo={teacherTuitionPath(openClassId || undefined)}
        gradingTo={teacherAssignmentsPath(openClassId || undefined)}
        pendingTo={approvalsPath}
        onShowTasks={() => onSection('tasks')}
      />
      <section className="teacher-dashboard-panel" aria-label="Lịch tuần này">
        <div className="teacher-dashboard-panel__head">
          <h2>Lịch tuần này</h2>
          <Link to={ROUTES.teacherSchedules}>Mở lịch</Link>
        </div>
        {dashboard.calendar.isLoading ? <div className="teacher-dashboard-state"><Spin /> Đang tải lịch…</div>
          : dashboard.calendar.isError ? (
            <p className="teacher-dashboard-empty">
              Không thể tải lịch. <Button type="link" onClick={() => void dashboard.calendar.refetch()}>Thử lại</Button>
            </p>
          ) : dashboard.sessions.length === 0 ? <p className="teacher-dashboard-empty">Không còn buổi trong tuần.</p>
            : (
              <ul className="teacher-dashboard-week">
                {dashboard.sessions.map(session => (
                  <li key={session.sessionId}>
                    <strong>{session.className}</strong>
                    <span>{session.when}</span>
                    <span>{session.place}</span>
                  </li>
                ))}
              </ul>
            )}
      </section>
    </>
  )
}

function TuitionSection({ dashboard }: { dashboard: Dashboard }) {
  if (dashboard.tuition.isLoading) return <div className="teacher-dashboard-state"><Spin /> Đang tải học phí…</div>
  if (dashboard.tuition.isError) {
    return (
      <Alert
        type="error"
        showIcon
        title="Không thể tải học phí"
        action={<Button onClick={() => void dashboard.tuition.refetch()}>Thử lại</Button>}
      />
    )
  }
  return (
    <TuitionRevenueChart
      invoices={dashboard.tuition.data ?? []}
      classes={dashboard.rows.map(row => ({ classId: row.classId, className: row.className }))}
      title="Doanh thu đã thu"
      subtitle="Chọn lớp và khoảng thời gian để xem chi tiết"
    />
  )
}

function TasksSection({ dashboard }: { dashboard: Dashboard }) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'issues' | 'all'>('issues')
  const [page, setPage] = useState(1)
  const [seen, setSeen] = useState('issues|')

  const query = search.trim().toLowerCase()
  const resetKey = `${filter}|${query}`
  if (seen !== resetKey) {
    setSeen(resetKey)
    setPage(1)
  }
  const named = dashboard.rows.filter(row => !query || row.className.toLowerCase().includes(query))
  const filtered = filter === 'issues' ? named.filter(hasIssue) : named
  const waiting = dashboard.tuition.isLoading || dashboard.assignmentsLoading
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const slice = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <section className="teacher-dashboard-panel" aria-label="Việc cần xử lý">
      <div className="teacher-dashboard-toolbar">
        <Input
          allowClear
          prefix={<SearchOutlined />}
          placeholder="Tìm theo tên lớp"
          value={search}
          onChange={event => setSearch(event.target.value)}
        />
        <Select
          aria-label="Lọc lớp"
          value={filter}
          onChange={setFilter}
          options={[{ value: 'issues', label: 'Có việc cần xử lý' }, { value: 'all', label: 'Tất cả' }]}
        />
        <span className="teacher-dashboard-toolbar__count">{filtered.length} kết quả</span>
      </div>
      {filter === 'issues' && waiting && filtered.length === 0 ? <div className="teacher-dashboard-state"><Spin /> Đang tổng hợp số liệu…</div>
        : filtered.length === 0 ? <p className="teacher-dashboard-empty">{query ? 'Không có kết quả phù hợp.' : 'Không có việc cần xử lý.'}</p>
          : (
            <Table
              rowKey="classId"
              pagination={false}
              dataSource={slice}
              rowClassName={() => 'teacher-dashboard-row'}
              onRow={row => ({ onClick: () => navigate(teacherOverviewPath(row.classId)) })}
              columns={[
                { title: 'Lớp', dataIndex: 'className' },
                { title: 'Sĩ số', dataIndex: 'studentCount', width: 90 },
                {
                  title: 'Học phí',
                  width: 180,
                  render: (_, row) => (
                    <CellLink
                      to={teacherTuitionPath(row.classId)}
                      text={moneyText(dashboard.tuition.isLoading, dashboard.tuition.isError, row.tuitionCollected)}
                    />
                  ),
                },
                {
                  title: 'Bài chờ chấm',
                  width: 140,
                  render: (_, row) => (
                    <CellLink
                      to={teacherAssignmentsPath(row.classId)}
                      text={countText(row.gradingLoading, row.gradingError, row.gradingCount)}
                    />
                  ),
                },
                {
                  title: 'Chờ duyệt',
                  width: 120,
                  render: (_, row) => <CellLink to={ROUTES.teacherClassApprovals(row.classId)} text={String(row.pendingCount)} />,
                },
              ]}
            />
          )}
      {filtered.length > PAGE_SIZE ? (
        <div className="teacher-dashboard-pager">
          <Pagination current={safePage} total={filtered.length} pageSize={PAGE_SIZE} showSizeChanger={false} onChange={setPage} />
        </div>
      ) : null}
    </section>
  )
}

function AttentionNotice({
  tuitionIssues,
  grading,
  pending,
  tuitionTo,
  gradingTo,
  pendingTo,
  onShowTasks,
}: {
  tuitionIssues: number
  grading: number
  pending: number
  tuitionTo: string
  gradingTo: string
  pendingTo: string
  onShowTasks: () => void
}) {
  const parts = [
    tuitionIssues > 0 ? <Link key="tuition" to={tuitionTo}>{tuitionIssues} khoản học phí chờ duyệt hoặc quá hạn</Link> : null,
    grading > 0 ? <Link key="grading" to={gradingTo}>{grading} bài chờ chấm</Link> : null,
    pending > 0 ? <Link key="pending" to={pendingTo}>{pending} yêu cầu vào lớp</Link> : null,
  ].filter(Boolean)
  if (parts.length === 0) return null
  return (
    <Alert
      className="teacher-dashboard-notice"
      type="warning"
      showIcon
      title={<span>Cần chú ý: {parts.map((part, index) => <span key={index}>{index > 0 ? ' · ' : null}{part}</span>)}</span>}
      action={<Button size="small" onClick={onShowTasks}>Xem theo lớp</Button>}
    />
  )
}

function Stat({ tone, icon, label, value }: { tone: 'blue' | 'violet' | 'amber' | 'rose' | 'green'; icon: ReactNode; label: string; value: string }) {
  return (
    <article className={`teacher-dashboard-stat teacher-dashboard-stat--${tone}`}>
      <span className="teacher-dashboard-stat__icon">{icon}</span>
      <span>
        <span>{label}</span>
        <strong>{value}</strong>
      </span>
    </article>
  )
}

function CellLink({ to, text }: { to: string; text: string }) {
  return <Link to={to} onClick={event => event.stopPropagation()}>{text}</Link>
}
