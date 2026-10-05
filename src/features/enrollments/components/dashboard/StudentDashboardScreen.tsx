import { BarChartOutlined, CheckCircleOutlined, PieChartOutlined } from '@ant-design/icons'
import { Alert, Button, Select, Spin, Table } from 'antd'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { StudentDashboard, StudentDashboardRange, StudentDashboardSection } from '../../types/studentDashboard.types'
import './student-dashboard.css'

const sections: { id: StudentDashboardSection; label: string; icon: ReactNode }[] = [
  { id: 'overview', label: 'Tổng quan', icon: <PieChartOutlined /> },
  { id: 'attendance', label: 'Điểm danh', icon: <CheckCircleOutlined /> },
  { id: 'scores', label: 'Điểm', icon: <BarChartOutlined /> },
]
const ranges: { value: StudentDashboardRange; label: string }[] = [
  { value: '30d', label: '30 ngày' },
  { value: '90d', label: '3 tháng' },
  { value: 'all', label: 'Tất cả' },
]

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
            <p>Học sinh</p>
            <h1>Thống kê học tập</h1>
          </div>
          <div className="student-dashboard-filters">
            <Select
              value={classId ?? ''}
              onChange={onClass}
              options={[{ value: '', label: 'Tất cả lớp' }, ...(data?.classes ?? []).map(item => ({ value: item.classId, label: item.className }))]}
              aria-label="Chọn lớp"
            />
            <Select value={range} onChange={onRange} options={ranges} aria-label="Khoảng thời gian" />
          </div>
        </header>
        {query.isLoading && <div className="student-dashboard-state"><Spin size="large" /><span>Đang tải thống kê...</span></div>}
        {query.isError && <Alert type="error" showIcon message="Không tải được thống kê" action={<Button onClick={() => void query.refetch()}>Thử lại</Button>} />}
        {data && section === 'overview' && <Overview data={data} />}
        {data && section === 'attendance' && <Attendance data={data} />}
        {data && section === 'scores' && <Scores data={data} />}
      </div>
    </main>
  )
}

function Overview({ data }: { data: StudentDashboard }) {
  const rate = attendanceRate(data.attendance.presentSessions, data.attendance.completedSessions)
  return (
    <>
      <section className="student-dashboard-cards">
        <Metric label="Lớp đang học" value={String(data.classCount)} note={data.classId ? 'Lớp đang xem' : 'Tất cả lớp bạn đang học'} />
        <Metric label="Buổi có mặt" value={`${data.attendance.presentSessions}/${data.attendance.completedSessions}`} note="Có mặt / buổi đã học" />
        <Metric label="Tỉ lệ chuyên cần" value={rate == null ? '—' : `${rate}%`} note="Có mặt trên buổi đã học" />
        <Metric label="Điểm trung bình" value={formatScore(data.averageScore)} note={data.averageScore == null ? 'Chưa có điểm được xem' : 'Thang 10'} />
      </section>
      <section className="student-dashboard-charts">
        <AttendanceDonut present={data.attendanceAll.presentSessions} absent={data.attendanceAll.absentSessions} completed={data.attendanceAll.completedSessions} />
        <ScoreChart months={data.scoreMonths} />
      </section>
      <ScoreTable rows={data.scores} />
    </>
  )
}

function Attendance({ data }: { data: StudentDashboard }) {
  return (
    <>
      <section className="student-dashboard-attendance">
        <AttendanceDonut present={data.attendanceAll.presentSessions} absent={data.attendanceAll.absentSessions} completed={data.attendanceAll.completedSessions} />
        <div className="student-dashboard-cards">
          <Metric label="Buổi có mặt" value={String(data.attendanceAll.presentSessions)} note="Tất cả lớp, buổi đã học" />
          <Metric label="Buổi nghỉ" value={String(data.attendanceAll.absentSessions)} note="Tất cả lớp, trong khoảng đã chọn" />
        </div>
      </section>
      <section className="student-dashboard-table">
        <h2>Điểm danh theo lớp</h2>
        <Table
          rowKey="classId"
          pagination={false}
          dataSource={data.attendanceByClass}
          locale={{ emptyText: 'Chưa có lớp' }}
          columns={[
            { title: 'Lớp', dataIndex: 'className' },
            { title: 'Có mặt / đã học', render: (_, row) => `${row.presentSessions}/${row.completedSessions}` },
            { title: 'Nghỉ / tổng buổi', render: (_, row) => `${row.absentSessions}/${row.totalSessions}` },
            { title: 'Tỉ lệ', render: (_, row) => formatRate(row.presentSessions, row.completedSessions) },
          ]}
        />
      </section>
    </>
  )
}

function Scores({ data }: { data: StudentDashboard }) {
  return (
    <>
      <section className="student-dashboard-cards student-dashboard-cards-two">
        <Metric label="Điểm trung bình" value={formatScore(data.averageScore)} note="Thang 10, bài được xem điểm" />
        <Metric label="Bài được xem điểm" value={String(data.visibleScoreCount)} note="Không tính bài chưa mở điểm" />
      </section>
      <ScoreChart months={data.scoreMonths} />
      <ScoreTable rows={data.scores} />
    </>
  )
}

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return <article><small>{label}</small><strong>{value}</strong><p>{note}</p></article>
}

function AttendanceDonut({ present, absent, completed }: { present: number; absent: number; completed: number }) {
  const rate = attendanceRate(present, completed)
  const slices = [
    { name: 'Có mặt', value: present, color: '#073d7b' },
    { name: 'Nghỉ', value: absent, color: '#ff8a3d' },
  ].filter(item => item.value > 0)
  return (
    <section className="student-dashboard-panel student-dashboard-donut">
      <h2>Điểm danh tất cả lớp</h2>
      <div>
        {slices.length > 0 && (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={slices} dataKey="value" nameKey="name" innerRadius={62} outerRadius={84} paddingAngle={2} stroke="none">
                {slices.map(item => <Cell key={item.name} fill={item.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        )}
        <strong>{rate == null ? '—' : `${rate}%`}</strong>
      </div>
      <p>Có mặt trên số buổi đã học</p>
    </section>
  )
}

function ScoreChart({ months }: { months: StudentDashboard['scoreMonths'] }) {
  return (
    <section className="student-dashboard-panel">
      <h2>Điểm trung bình theo tháng</h2>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={months}>
          <XAxis dataKey="label" tick={{ fill: '#526d8d', fontSize: 12 }} />
          <YAxis domain={[0, 10]} tick={{ fill: '#526d8d', fontSize: 12 }} />
          <Tooltip />
          <Line type="monotone" dataKey="averageScore" name="Điểm" stroke="#073d7b" strokeWidth={2} dot={{ r: 4 }} connectNulls={false} />
        </LineChart>
      </ResponsiveContainer>
    </section>
  )
}

function ScoreTable({ rows }: { rows: StudentDashboard['scores'] }) {
  return (
    <section className="student-dashboard-table">
      <h2>Bài được xem điểm</h2>
      <Table
        rowKey={row => `${row.className}-${row.title}-${row.score}`}
        pagination={false}
        dataSource={rows}
        locale={{ emptyText: 'Chưa có bài được xem điểm' }}
        columns={[
          { title: 'Bài', dataIndex: 'title' },
          { title: 'Lớp', dataIndex: 'className' },
          { title: 'Điểm', dataIndex: 'score', render: (value: number) => value.toLocaleString('vi-VN') },
        ]}
      />
    </section>
  )
}

function attendanceRate(present: number, completed: number) {
  return completed > 0 ? Math.round(present / completed * 100) : null
}

function formatRate(present: number, completed: number) {
  const rate = attendanceRate(present, completed)
  return rate == null ? '—' : `${rate}%`
}

function formatScore(score?: number | null) {
  return score == null ? '—' : score.toLocaleString('vi-VN')
}
