import { Table, Tag } from 'antd'
import { ArrowRightOutlined, CheckOutlined } from '@ant-design/icons'
import { Link, useNavigate } from 'react-router-dom'
import { money } from '@/features/tuition'
import { ROUTES, teacherOverviewPath } from '@/shared/constants/routes'
import { statusPalette } from '@/shared/utils/chartTheme'
import type { TeacherDashboardClassRow, TeacherDashboardData } from '../../hooks/useTeacherDashboard'
import { compactMoney, issueCount, percentOf, relativeSessionLabel, type DashboardTaskKind } from '../../utils/teacherDashboard.utils'
import { StackBar } from './DashboardKpiRow'
import { taskLabels } from './dashboardTasks'
import { DashboardWidget } from './DashboardWidget'

const statusTags: Record<string, { label: string; color: string }> = {
  Active: { label: 'Đang dạy', color: 'green' },
  Completed: { label: 'Đã kết thúc', color: 'default' },
  Draft: { label: 'Nháp', color: 'gold' },
  Archived: { label: 'Lưu trữ', color: 'default' },
}

const chipOrder: DashboardTaskKind[] = ['overdue', 'payment', 'review', 'grading', 'approval']

function isMuted(row: TeacherDashboardClassRow) {
  return row.status !== 'Active' && issueCount(row.issues) === 0
}

export function DashboardClassTable({ dashboard, periodLabel }: { dashboard: TeacherDashboardData; periodLabel: string }) {
  const navigate = useNavigate()
  const { rows, stats, classes, tuition, now } = dashboard

  return (
    <DashboardWidget
      className="tdash-table"
      title="Tổng hợp theo lớp"
      subtitle="Bấm một dòng để mở trang lớp · lớp có việc cần xử lý được đưa lên đầu"
      extra={<Link className="tdash-link" to={ROUTES.teacherClasses}>Quản lý lớp <ArrowRightOutlined /></Link>}
      loading={stats.isLoading && classes.isLoading}
      error={stats.isError && classes.isError ? 'Không tải được danh sách lớp' : null}
      onRetry={() => { void stats.refetch(); void classes.refetch() }}
    >
      <Table<TeacherDashboardClassRow>
        rowKey="classId"
        size="middle"
        pagination={rows.length > 10 ? { pageSize: 10, showSizeChanger: false } : false}
        dataSource={rows}
        scroll={{ x: 1100 }}
        locale={{ emptyText: 'Bạn chưa có lớp nào' }}
        rowClassName={row => `tdash-trow${isMuted(row) ? ' is-muted' : ''}`}
        onRow={row => ({
          onClick: () => navigate(teacherOverviewPath(row.classId)),
          onKeyDown: event => { if (event.key === 'Enter') navigate(teacherOverviewPath(row.classId)) },
          tabIndex: 0,
        })}
        columns={[
          {
            title: 'Lớp',
            fixed: 'left',
            width: 170,
            render: (_, row) => (
              <span className="tdash-class">
                <strong>{row.className}</strong>
                {row.subjectName ? <small>{row.subjectName}</small> : null}
              </span>
            ),
          },
          {
            title: 'Trạng thái',
            width: 120,
            render: (_, row) => {
              const tag = statusTags[row.status] ?? { label: row.status, color: 'default' }
              return <Tag color={tag.color}>{tag.label}</Tag>
            },
          },
          {
            title: 'Sĩ số',
            width: 70,
            align: 'right',
            render: (_, row) => row.studentCount ?? '—',
          },
          {
            title: 'Tiến độ khóa học',
            width: 190,
            render: (_, row) => row.courseTotal > 0 ? (
              <span className="tdash-mini">
                <StackBar
                  className="is-progress"
                  label={`Đã dạy ${row.courseTaught} trên ${row.courseTotal} buổi`}
                  parts={[
                    { value: row.courseTaught, color: 'var(--tdash-progress)' },
                    { value: Math.max(0, row.courseTotal - row.courseTaught), color: 'transparent' },
                  ]}
                />
                <small>{row.courseTaught}/{row.courseTotal} buổi</small>
              </span>
            ) : <span className="tdash-dash">Chưa xếp lịch</span>,
          },
          {
            title: `Buổi · ${periodLabel}`,
            width: 210,
            render: (_, row) => row.rangeTaught + row.rangeUpcoming + row.rangeCancelled > 0 ? (
              <span className="tdash-mini">
                <StackBar
                  label={`${row.rangeTaught} đã dạy, ${row.rangeUpcoming} sắp tới, ${row.rangeCancelled} đã hủy`}
                  parts={[
                    { value: row.rangeTaught, color: statusPalette.done },
                    { value: row.rangeUpcoming, color: statusPalette.upcoming },
                    { value: row.rangeCancelled, color: statusPalette.neutral },
                  ]}
                />
                <small>
                  {[`${row.rangeTaught} dạy`, `${row.rangeUpcoming} tới`, row.rangeCancelled > 0 ? `${row.rangeCancelled} hủy` : null].filter(Boolean).join(' · ')}
                </small>
              </span>
            ) : <span className="tdash-dash">—</span>,
          },
          {
            title: `Học phí · ${periodLabel}`,
            width: 210,
            render: (_, row) => {
              if (tuition.isLoading) return <span className="tdash-dash">Đang tải…</span>
              if (!row.tuition || row.tuition.expected === 0) return <span className="tdash-dash">—</span>
              const percent = percentOf(row.tuition.collected, row.tuition.expected)
              return (
                <span className="tdash-mini" title={`${money(row.tuition.collected)} / ${money(row.tuition.expected)}`}>
                  <StackBar
                    label={`Đã thu ${percent}%`}
                    parts={[
                      { value: row.tuition.collected, color: statusPalette.done },
                      { value: row.tuition.pending, color: statusPalette.pending },
                      { value: Math.max(0, row.tuition.expected - row.tuition.collected - row.tuition.pending), color: statusPalette.neutral },
                    ]}
                  />
                  <small><b>{compactMoney(row.tuition.collected)}</b> / {compactMoney(row.tuition.expected)} · {percent}%</small>
                </span>
              )
            },
          },
          {
            title: 'Cần xử lý',
            width: 230,
            render: (_, row) => issueCount(row.issues) === 0
              ? <span className="tdash-ok"><CheckOutlined /> Ổn</span>
              : (
                <span className="tdash-chips">
                  {chipOrder.filter(kind => row.issues[kind] > 0).map(kind => (
                    <span key={kind} className={`tdash-chip is-${kind}`}>
                      {kind === 'overdue' ? '! ' : ''}{row.issues[kind]} {taskLabels[kind].short}
                    </span>
                  ))}
                </span>
              ),
          },
          {
            title: 'Buổi kế tiếp',
            width: 150,
            render: (_, row) => row.nextSessionStart
              ? <span className={relativeSessionLabel(row.nextSessionStart, now).startsWith('Hôm nay') ? 'tdash-next is-today' : 'tdash-next'}>{relativeSessionLabel(row.nextSessionStart, now)}</span>
              : <span className="tdash-dash" title={row.status === 'Active' ? 'Không có buổi nào trong 30 ngày tới' : undefined}>{row.status === 'Active' ? 'Chưa có lịch' : '—'}</span>,
          },
        ]}
      />
    </DashboardWidget>
  )
}
