import {
  BarChartOutlined,
  BookOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleFilled,
  DollarOutlined,
  MinusCircleOutlined,
  PieChartOutlined,
  StopOutlined,
} from '@ant-design/icons'
import { Alert, Button, Pagination, Select, Spin, Table } from 'antd'
import dayjs from 'dayjs'
import type { UseQueryResult } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { studentAttemptResultPath } from '@/shared/constants/routes'
import { StudentTuitionOverview } from '@/features/tuition'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type {
  StudentDashboard,
  StudentDashboardClassAttendance,
  StudentDashboardRange,
  StudentDashboardSection,
  StudentDashboardSessionStatus,
} from '../../types/studentDashboard.types'
import {
  attendanceColors,
  barCursor,
  chartTooltipStyle,
  classColorResolver,
  lineCursor,
  scoreBandColor,
  scoreBands,
  studentChartPalette,
} from '../../utils/studentChartTheme'
import { ChartLegend } from './ChartLegend'
import './student-dashboard.css'

const sections: { id: StudentDashboardSection; label: string; icon: ReactNode }[] = [
  { id: 'overview', label: 'Tổng quan', icon: <PieChartOutlined /> },
  { id: 'attendance', label: 'Điểm danh', icon: <CheckCircleOutlined /> },
  { id: 'scores', label: 'Điểm', icon: <BarChartOutlined /> },
  { id: 'tuition', label: 'Học phí', icon: <DollarOutlined /> },
]
const ranges: { value: StudentDashboardRange; label: string }[] = [
  { value: '30d', label: '30 ngày' },
  { value: '90d', label: '3 tháng' },
  { value: 'all', label: 'Tất cả' },
]
const listPagination = { defaultPageSize: 10, showSizeChanger: true, pageSizeOptions: [5, 10, 15, 20] }

interface StudentDashboardScreenProps {
  section: StudentDashboardSection
  classId: string | null
  range: StudentDashboardRange
  query: UseQueryResult<StudentDashboard>
  onSection: (section: StudentDashboardSection) => void
  onClass: (classId: string) => void
  onRange: (range: StudentDashboardRange) => void
}

export function StudentDashboardScreen({ section, classId, range, query, onSection, onClass, onRange }: StudentDashboardScreenProps) {
  const data = query.data
  return (
    <main className="student-dashboard">
      <aside>
        {sections.map(item => (
          <button key={item.id} type="button" className={item.id === section ? 'is-active' : undefined} onClick={() => onSection(item.id)}>
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </aside>
      <div className="student-dashboard-content">
        <header>
          <div>
            <h1>{section === 'tuition' ? 'Học phí' : 'Thống kê học tập'}</h1>
          </div>
          {section !== 'scores' && section !== 'tuition' && (
            <DashboardFilters
              classId={classId}
              range={range}
              classes={data?.classes ?? []}
              onClass={onClass}
              onRange={onRange}
            />
          )}
          {section === 'tuition' && (
            <div className="student-dashboard-filters">
              <Select
                value={classId ?? ''}
                onChange={onClass}
                options={[{ value: '', label: 'Tất cả lớp' }, ...(data?.classes ?? []).map(item => ({ value: item.classId, label: item.className }))]}
                aria-label="Chọn lớp"
              />
            </div>
          )}
        </header>
        {section === 'tuition' && <StudentTuitionOverview classId={classId} />}
        {section !== 'tuition' && query.isLoading && <div className="student-dashboard-state"><Spin size="large" /><span>Đang tải thống kê...</span></div>}
        {section !== 'tuition' && query.isError && <Alert type="error" showIcon message="Không tải được thống kê" action={<Button onClick={() => void query.refetch()}>Thử lại</Button>} />}
        {data && section === 'overview' && (
          <Overview data={data} classId={classId} range={range} onClass={onClass} onRange={onRange} />
        )}
        {data && section === 'attendance' && <Attendance data={data} />}
        {data && section === 'scores' && (
          <Scores data={data} classId={classId} range={range} onClass={onClass} onRange={onRange} />
        )}
      </div>
    </main>
  )
}

function Overview({ data, classId, range, onClass, onRange }: {
  data: StudentDashboard
  classId: string | null
  range: StudentDashboardRange
  onClass: (classId: string) => void
  onRange: (range: StudentDashboardRange) => void
}) {
  const rate = attendanceRate(data.attendance.presentSessions, data.attendance.completedSessions)
  const selectedClass = data.classes.find(item => item.classId === data.classId)?.className
  return (
    <>
      <section className="student-dashboard-cards">
        <Metric label="Lớp đang học" value={String(data.classCount)} note={data.classId ? 'Lớp đang xem' : 'Tất cả lớp bạn đang học'} />
        <Metric label="Buổi có mặt" value={`${data.attendance.presentSessions}/${data.attendance.completedSessions}`} note="Có mặt / buổi đã học" />
        <Metric label="Tỉ lệ chuyên cần" value={rate == null ? '—' : `${rate}%`} note="Có mặt trên buổi đã học" />
        <AverageMetric data={data} />
      </section>
      <section className="student-dashboard-charts">
        <AttendanceDonut
          legend
          title={selectedClass ? `Điểm danh ${selectedClass}` : 'Điểm danh tất cả lớp'}
          present={data.attendance.presentSessions}
          absent={data.attendance.absentSessions}
          completed={data.attendance.completedSessions}
        />
        <ScoreChart months={data.scoreMonths} range={range} />
      </section>
      <ScoreTable rows={data.scores} classId={classId} range={range} classes={data.classes} onClass={onClass} onRange={onRange} />
    </>
  )
}

function Attendance({ data }: { data: StudentDashboard }) {
  const rows = data.classId ? data.attendanceByClass.filter(row => row.classId === data.classId) : data.attendanceByClass
  return (
    <section className="student-dashboard-attendance">
      <section className="student-dashboard-table student-dashboard-attendance__list">
        <h2>Điểm danh theo lớp</h2>
        <p className="student-dashboard-score-note">Bấm vào một lớp để xem từng buổi.</p>
        <Table
          rowKey="classId"
          pagination={listPagination}
          dataSource={rows}
          locale={{ emptyText: 'Chưa có lớp' }}
          expandable={{
            expandRowByClick: true,
            expandedRowRender: row => <SessionList row={row} />,
          }}
          columns={[
            { title: 'Lớp', dataIndex: 'className', align: 'left' },
            { title: 'Có mặt / đã học', align: 'center', render: (_, row) => `${row.presentSessions}/${row.completedSessions}` },
            { title: 'Nghỉ / tổng buổi', align: 'center', render: (_, row) => `${row.absentSessions}/${row.totalSessions}` },
            { title: 'Tỉ lệ', align: 'center', render: (_, row) => <RateText present={row.presentSessions} completed={row.completedSessions} /> },
          ]}
        />
      </section>
    </section>
  )
}

const sessionStatusView: Record<StudentDashboardSessionStatus, { label: string; icon: ReactNode }> = {
  Present: { label: 'Có mặt', icon: <CheckCircleFilled /> },
  Absent: { label: 'Vắng', icon: <CloseCircleFilled /> },
  Upcoming: { label: 'Sắp tới', icon: <ClockCircleOutlined /> },
  Unmarked: { label: 'Chưa điểm danh', icon: <MinusCircleOutlined /> },
  Cancelled: { label: 'Đã hủy', icon: <StopOutlined /> },
}

const weekdayShort = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const sessionPageSize = 10

/** Table of sessions already held (not upcoming, not cancelled), newest first. */
function SessionList({ row }: { row: StudentDashboardClassAttendance }) {
  const [page, setPage] = useState(1)
  const now = Date.now()
  const past = (row.sessions ?? [])
    .filter(s => s.status !== 'Upcoming' && s.status !== 'Cancelled' && Date.parse(s.endDateTime) <= now)
    .sort((a, b) => Date.parse(b.startDateTime) - Date.parse(a.startDateTime))
  const shown = past.slice((page - 1) * sessionPageSize, page * sessionPageSize)
  return (
    <div className="student-sessions">
      {past.length === 0 ? (
        <p className="student-sessions__empty">Chưa có buổi nào đã học trong khoảng thời gian này.</p>
      ) : (
        <>
          <div className="student-session-table">
            <table>
              <colgroup><col className="is-date" /><col className="is-time" /><col /><col className="is-status" /></colgroup>
              <thead>
                <tr>
                  <th><CalendarOutlined />Ngày</th>
                  <th><ClockCircleOutlined />Giờ</th>
                  <th><BookOutlined />Buổi học</th>
                  <th className="is-center"><CheckCircleOutlined />Điểm danh</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(s => {
                  const start = dayjs(s.startDateTime)
                  const view = sessionStatusView[s.status] ?? sessionStatusView.Unmarked
                  const status = s.status === 'Present' || s.status === 'Absent' ? s.status.toLowerCase() : 'unmarked'
                  return (
                    <tr key={s.sessionId}>
                      <td className="is-num">{weekdayShort[start.day()]}, {start.format('DD/MM/YYYY')}</td>
                      <td className="is-num">{start.format('HH:mm')} – {dayjs(s.endDateTime).format('HH:mm')}</td>
                      <td className={`student-session-table__title${s.lessonTitle ? '' : ' is-placeholder'}`} title={s.lessonTitle ?? undefined}>{s.lessonTitle || '—'}</td>
                      <td className="is-center"><span className={`student-session-pill is-${status}`}>{view.icon}{view.label}</span></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {past.length > sessionPageSize && (
            <Pagination className="student-session-table__pager" size="small" current={page} pageSize={sessionPageSize} total={past.length} onChange={setPage} showSizeChanger={false} />
          )}
        </>
      )}
    </div>
  )
}

function Scores({ data, classId, range, onClass, onRange }: {
  data: StudentDashboard
  classId: string | null
  range: StudentDashboardRange
  onClass: (classId: string) => void
  onRange: (range: StudentDashboardRange) => void
}) {
  return (
    <>
      <section className="student-dashboard-scores">
        <section className="student-dashboard-cards student-dashboard-cards-stack">
          <AverageMetric data={data} />
          <Metric label="Bài có điểm" value={String(data.visibleScoreCount)} />
        </section>
        <ScoreChart
          months={data.scoreMonths}
          range={range}
          rows={classId ? undefined : data.scores}
          classes={data.classes}
          filters={(
            <DashboardFilters
              classId={classId}
              range={range}
              classes={data.classes}
              onClass={onClass}
              onRange={onRange}
            />
          )}
        />
      </section>
      <SubjectGroupTable groups={data.subjectGroups ?? []} />
      <AssignmentScoreChart
        rows={data.scores}
        classes={data.classes}
        separateClasses={!classId}
        filters={(
          <DashboardFilters
            classId={classId}
            range={range}
            classes={data.classes}
            onClass={onClass}
            onRange={onRange}
          />
        )}
      />
      <ScoreTable rows={data.scores} classId={classId} range={range} classes={data.classes} onClass={onClass} onRange={onRange} />
    </>
  )
}

function SubjectGroupTable({ groups }: { groups: NonNullable<StudentDashboard['subjectGroups']> }) {
  return (
    <section className="student-dashboard-table">
      <h2>Điểm trung bình theo môn</h2>
      <p className="student-dashboard-score-note">Mỗi môn được tính riêng theo từng khối. Bấm vào một dòng để xem từng lớp.</p>
      <Table
        rowKey={group => `${group.subjectId}-${group.gradeLevel}`}
        pagination={false}
        dataSource={groups}
        locale={{ emptyText: 'Chưa có bài có điểm' }}
        expandable={{
          expandRowByClick: true,
          expandedRowRender: group => (
            <Table
              size="small"
              rowKey="classId"
              pagination={false}
              dataSource={group.classes}
              columns={[
                { title: 'Lớp', dataIndex: 'className', align: 'left' },
                { title: 'Số bài', dataIndex: 'scoreCount', align: 'center' },
                { title: 'Điểm TB', dataIndex: 'averageScore', align: 'center', render: (value: number) => value.toLocaleString('vi-VN') },
              ]}
            />
          ),
        }}
        columns={[
          { title: 'Môn', dataIndex: 'subjectName', align: 'left' },
          { title: 'Khối', dataIndex: 'gradeLabel', align: 'center' },
          { title: 'Số bài', dataIndex: 'scoreCount', align: 'center' },
          { title: 'Điểm TB', dataIndex: 'averageScore', align: 'center', render: (value: number) => <strong>{value.toLocaleString('vi-VN')}</strong> },
        ]}
      />
    </section>
  )
}

function DashboardFilters({ classId, range, classes, onClass, onRange }: {
  classId: string | null
  range: StudentDashboardRange
  classes: StudentDashboard['classes']
  onClass: (classId: string) => void
  onRange: (range: StudentDashboardRange) => void
}) {
  return (
    <div className="student-dashboard-filters">
      <Select
        value={classId ?? ''}
        onChange={onClass}
        options={[{ value: '', label: 'Tất cả lớp' }, ...classes.map(item => ({ value: item.classId, label: item.className }))]}
        aria-label="Chọn lớp"
      />
      <Select value={range} onChange={onRange} options={ranges} aria-label="Khoảng thời gian" />
    </div>
  )
}

function Metric({ label, value, note }: { label: string; value: string; note?: ReactNode }) {
  return <article><small>{label}</small><strong>{value}</strong>{note && <p>{note}</p>}</article>
}

function AverageMetric({ data }: { data: StudentDashboard }) {
  const change = scoreChange(data)
  const groupCount = data.subjectGroups?.length ?? 0
  const rangeNote = groupCount > 1
    ? `Gộp ${groupCount} môn/khối, xem chi tiết ở tab Điểm`
    : ranges.find(item => item.value === data.range)?.label ?? ''
  return (
    <Metric
      label="Điểm trung bình"
      value={formatScore(data.averageScore)}
      note={change ? (
        <>
          {rangeNote}
          <span className={change.delta < 0 ? 'is-down' : 'is-up'}>{formatDelta(change.delta)} {change.label}</span>
        </>
      ) : data.averageScore == null ? 'Chưa có điểm được xem' : rangeNote}
    />
  )
}

function AttendanceDonut({ title = 'Điểm danh tất cả lớp', present, absent, completed, legend = false }: {
  title?: string
  present: number
  absent: number
  completed: number
  legend?: boolean
}) {
  const rate = attendanceRate(present, completed)
  const items = [
    { name: 'Có mặt', value: present, color: attendanceColors.present, note: 'Buổi đã học' },
    { name: 'Nghỉ', value: absent, color: attendanceColors.absent, note: 'Trong khoảng đã chọn' },
  ]
  const slices = items.filter(item => item.value > 0)
  return (
    <section className="student-dashboard-panel student-dashboard-donut">
      <h2>{title}</h2>
      <p>Có mặt trên số buổi đã học</p>
      <div className="student-dashboard-donut__chart">
        <ResponsiveContainer width="100%" height={220}>
          <PieChart>
            <Pie data={[{ value: 1 }]} dataKey="value" innerRadius={62} outerRadius={84} fill={studentChartPalette.track} stroke="none" isAnimationActive={false} />
            {slices.length > 0 && (
              <Pie data={slices} dataKey="value" nameKey="name" innerRadius={62} outerRadius={84} paddingAngle={slices.length > 1 ? 3 : 0} cornerRadius={6} stroke="none">
                {slices.map(item => <Cell key={item.name} fill={item.color} />)}
              </Pie>
            )}
            {slices.length > 0 && <Tooltip {...chartTooltipStyle} formatter={(value, name) => [`${value} buổi`, name]} />}
          </PieChart>
        </ResponsiveContainer>
        <strong>{rate == null ? '—' : `${rate}%`}<small>chuyên cần</small></strong>
      </div>
      {legend && (
        <ul className="student-dashboard-donut__legend">
          {items.map(item => (
            <li key={item.name}>
              <i style={{ background: item.color }} />
              <span>{item.name}<small>{item.note}</small></span>
              <b>{item.value}</b>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

type MonthPoint = { label: string; averageScore?: number | null; [className: string]: string | number | null | undefined }

function ScoreChart({ months, range, rows, classes = [], filters }: {
  months: StudentDashboard['scoreMonths']
  range: StudentDashboardRange
  rows?: StudentDashboard['scores']
  classes?: StudentDashboard['classes']
  filters?: ReactNode
}) {
  const classNames = rows?.some(row => row.month) ? classNamesIn(rows) : []
  const colorOf = classColorResolver(classes.map(item => item.className))
  const data: MonthPoint[] = classNames.length > 0
    ? months.map(month => {
        const point: MonthPoint = { label: month.label }
        for (const name of classNames) point[name] = average(rows!.filter(row => row.month === month.label && row.className === name).map(row => row.score))
        return point
      })
    : months.map(month => ({ label: month.label, averageScore: month.averageScore ?? null }))
  return (
    <section className="student-dashboard-panel">
      <div className="student-dashboard-panel__head">
        <h2>Điểm trung bình theo {range === '30d' ? 'ngày' : range === '90d' ? 'tuần' : 'tháng'}</h2>
        {filters}
      </div>
      {classNames.length > 0 && <ChartLegend items={classNames.map(name => ({ label: name, color: colorOf(name) }))} />}
      {rows && classNames.length === 0 && <p className="student-dashboard-score-note">Đường này là điểm trung bình gộp tất cả lớp.</p>}
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 8, right: 28, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray="4 4" />
          <XAxis dataKey="label" tickLine={false} interval="preserveStartEnd" minTickGap={24} />
          <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} width={36} tickLine={false} axisLine={false} />
          <Tooltip {...chartTooltipStyle} cursor={lineCursor} formatter={value => (value == null ? '—' : Number(value).toLocaleString('vi-VN'))} />
          {classNames.length > 0
            ? classNames.map(name => (
                <Line key={name} type="monotone" dataKey={name} name={name} stroke={colorOf(name)} strokeWidth={2.5} dot={{ r: 4, fill: '#ffffff', strokeWidth: 2 }} activeDot={{ r: 6 }} connectNulls />
              ))
            : <Line type="monotone" dataKey="averageScore" name="Điểm trung bình" stroke={studentChartPalette.primary} strokeWidth={2.5} dot={{ r: 4, fill: '#ffffff', strokeWidth: 2 }} activeDot={{ r: 6 }} connectNulls />}
        </LineChart>
      </ResponsiveContainer>
    </section>
  )
}

function AssignmentScoreChart({ rows, classes, separateClasses, filters }: {
  rows: StudentDashboard['scores']
  classes: StudentDashboard['classes']
  separateClasses: boolean
  filters?: ReactNode
}) {
  const classNames = separateClasses ? classNamesIn(rows) : []
  const colorOf = classColorResolver(classes.map(item => item.className))
  const colorByClass = classNames.length > 1
  const titleCounts = new Map<string, number>()
  for (const row of rows) {
    const key = separateClasses ? `${row.className}\u0000${row.title}` : row.title
    titleCounts.set(key, (titleCounts.get(key) ?? 0) + 1)
  }
  const seen = new Map<string, number>()
  const bars = rows.map(row => {
    const key = separateClasses ? `${row.className}\u0000${row.title}` : row.title
    const index = (seen.get(key) ?? 0) + 1
    seen.set(key, index)
    const repeated = (titleCounts.get(key) ?? 0) > 1
    const title = repeated ? `${row.title} (${index})` : row.title
    return { ...row, axisLabel: separateClasses ? `${title} · ${row.className}` : title }
  })
  const chartHeight = Math.max(160, bars.length * 34 + 40)
  return (
    <section className="student-dashboard-panel student-dashboard-score-bars">
      <div className="student-dashboard-panel__head">
        <h2>Biểu đồ điểm</h2>
        {filters}
      </div>
      {bars.length === 0 ? (
        <p>Chưa có bài có điểm</p>
      ) : (
        <>
          <ChartLegend
            items={colorByClass
              ? classNames.map(name => ({ label: name, color: colorOf(name) }))
              : scoreBands.map(band => ({ label: band.label, color: band.color }))}
          />
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart data={bars} layout="vertical" margin={{ top: 4, right: 40, left: 8, bottom: 4 }}>
              <CartesianGrid horizontal={false} strokeDasharray="4 4" />
              <XAxis type="number" domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tickLine={false} />
              <YAxis type="category" dataKey="axisLabel" width={scoreLabelWidth} interval={0} tickLine={false} axisLine={false} tick={<ScoreLabelTick />} />
              <Tooltip {...chartTooltipStyle} cursor={barCursor} formatter={(value, _name, item) => [Number(value).toLocaleString('vi-VN'), separateClasses ? item.payload.className : 'Điểm']} />
              <Bar dataKey="score" name="Điểm" radius={[0, 6, 6, 0]} maxBarSize={22} label={{ position: 'right', fontSize: 12, fontWeight: 600, fill: '#475569', formatter: (value: unknown) => Number(value).toLocaleString('vi-VN') }}>
                {bars.map((bar, index) => (
                  <Cell key={`${bar.axisLabel}-${index}`} fill={colorByClass ? colorOf(bar.className) : scoreBandColor(bar.score)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </>
      )}
    </section>
  )
}

const scoreLabelWidth = 260
const scoreLabelMaxChars = 38

/** Y-axis label of the score chart: cut to fit the axis, full title on hover. */
function ScoreLabelTick({ x, y, payload }: { x?: number; y?: number; payload?: { value: string } }) {
  const full = payload?.value ?? ''
  const short = full.length > scoreLabelMaxChars ? `${full.slice(0, scoreLabelMaxChars - 1).trimEnd()}…` : full
  return (
    <text x={x} y={y} dy={4} textAnchor="end" className="recharts-cartesian-axis-tick-value">
      <title>{full}</title>
      {short}
    </text>
  )
}

function classNamesIn(rows?: StudentDashboard['scores']) {
  return [...new Set((rows ?? []).map(row => row.className).filter(Boolean))]
}

function average(values: number[]) {
  if (!values.length) return null
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 100) / 100
}

function ScoreTable({ rows, classId, range, classes, onClass, onRange }: {
  rows: StudentDashboard['scores']
  classId: string | null
  range: StudentDashboardRange
  classes: StudentDashboard['classes']
  onClass: (classId: string) => void
  onRange: (range: StudentDashboardRange) => void
}) {
  const navigate = useNavigate()
  return (
    <section className="student-dashboard-table">
      <div className="student-dashboard-panel__head">
        <h2>Bài có điểm</h2>
        <DashboardFilters classId={classId} range={range} classes={classes} onClass={onClass} onRange={onRange} />
      </div>
      <Table
        rowKey={row => row.attemptId ?? `${row.classId}-${row.title}-${row.score}`}
        pagination={listPagination}
        dataSource={rows}
        locale={{ emptyText: 'Chưa có bài có điểm' }}
        columns={[
          { title: 'Bài', dataIndex: 'title', align: 'center' },
          { title: 'Lớp', dataIndex: 'className', align: 'center' },
          { title: 'Điểm', dataIndex: 'score', align: 'center', render: (value: number) => value.toLocaleString('vi-VN') },
          {
            title: '',
            width: 88,
            align: 'center',
            render: (_, row) => row.attemptId ? (
              <Button type="link" onClick={() => navigate(studentAttemptResultPath(row.attemptId!, row.classId))}>Xem</Button>
            ) : null,
          },
        ]}
      />
    </section>
  )
}

function attendanceRate(present: number, completed: number) {
  return completed > 0 ? Math.round(present / completed * 100) : null
}

function RateText({ present, completed }: { present: number; completed: number }) {
  const rate = attendanceRate(present, completed)
  if (rate == null) return '—'
  const tone = rate >= 80 ? 'is-high' : rate >= 50 ? 'is-mid' : 'is-low'
  return <strong className={`student-dashboard-rate ${tone}`}>{rate}%</strong>
}

function formatScore(score?: number | null) {
  return score == null ? '—' : score.toLocaleString('vi-VN')
}

function scoreChange(data: StudentDashboard) {
  if (data.averageScore == null || data.previousAverageScore == null) return null
  if (data.range === 'all') {
    const latest = data.scoreMonths.filter(month => month.averageScore != null).at(-1)?.averageScore
    if (latest == null) return null
    return { delta: roundScore(latest - data.previousAverageScore), label: 'so với tháng trước' }
  }
  return {
    delta: roundScore(data.averageScore - data.previousAverageScore),
    label: data.range === '90d' ? 'so với 3 tháng trước' : 'so với 30 ngày trước',
  }
}

function roundScore(value: number) {
  return Math.round(value * 100) / 100
}

function formatDelta(delta: number) {
  const text = Math.abs(delta).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
  if (delta > 0) return `+${text}`
  if (delta < 0) return `−${text}`
  return text
}
