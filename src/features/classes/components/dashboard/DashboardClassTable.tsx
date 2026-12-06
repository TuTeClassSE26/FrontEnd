import type { ReactNode } from 'react'
import { Table, Tag } from 'antd'
import { ArrowRightOutlined, CheckOutlined } from '@ant-design/icons'
import { Link, useNavigate } from 'react-router-dom'
import { money } from '@/features/tuition'
import { ROUTES, teacherOverviewPath } from '@/shared/constants/routes'
import { statusPalette } from '@/shared/utils/chartTheme'
import type { TeacherDashboardClassRow, TeacherDashboardData } from '../../hooks/useTeacherDashboard'
import { compactMoney, issueCount, percentOf, relativeSessionLabel, type DashboardTaskKind } from '../../utils/teacherDashboard.utils'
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
        tableLayout="fixed"
        scroll={{ x: 1180 }}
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
            width: 160,
            render: (_, row) => (
              <span className="tdash-class">
                <strong>{row.className}</strong>
                {row.subjectName ? <small>{row.subjectName}</small> : null}
              </span>
            ),
          },
          {
            title: 'Trạng thái',
            width: 108,
            render: (_, row) => {
              const tag = statusTags[row.status] ?? { label: row.status, color: 'default' }
              return <Tag color={tag.color}>{tag.label}</Tag>
            },
          },
          {
            title: 'Sĩ số',
            width: 60,
            align: 'right',
            render: (_, row) => row.studentCount ?? '—',
          },
          {
            title: 'Tiến độ khóa học',
            width: 190,
            render: (_, row) => (
              <MiniBar
                empty={row.courseTotal === 0}
                label={`${row.courseTaught}/${row.courseTotal} buổi`}
                hint={row.courseTotal === 0 ? 'Lớp chưa xếp lịch' : `Đã dạy ${row.courseTaught} trên ${row.courseTotal} buổi`}
                parts={[{ value: row.courseTaught, color: 'var(--tdash-progress)' }]}
                total={row.courseTotal}
              />
            ),
          },
          {
            title: <span className="tdash-th">Buổi · {periodLabel}<small>dạy · tới · hủy</small></span>,
            width: 170,
            render: (_, row) => {
              const total = row.rangeTaught + row.rangeUpcoming + row.rangeCancelled
              return (
                <MiniBar
                  empty={total === 0}
                  label={`${row.rangeTaught} · ${row.rangeUpcoming} · ${row.rangeCancelled}`}
                  hint={`${row.rangeTaught} đã dạy, ${row.rangeUpcoming} sắp tới, ${row.rangeCancelled} đã hủy`}
                  parts={[
                    { value: row.rangeTaught, color: statusPalette.done },
                    { value: row.rangeUpcoming, color: statusPalette.upcoming },
                    { value: row.rangeCancelled, color: statusPalette.neutral },
                  ]}
                  total={total}
                />
              )
            },
          },
          {
            title: <span className="tdash-th">Học phí · {periodLabel}<small>đã thu / dự kiến</small></span>,
            width: 230,
            render: (_, row) => {
              if (tuition.isLoading) return <MiniBar empty label="Đang tải…" parts={[]} total={0} wide />
              if (!row.tuition || row.tuition.expected === 0) {
                return <MiniBar empty label="Chưa có hóa đơn" hint="Không có hóa đơn đã phát hành trong kỳ" parts={[]} total={0} wide />
              }
              const { collected, pending, expected } = row.tuition
              const percent = percentOf(collected, expected)
              return (
                <MiniBar
                  wide
                  label={<><b>{compactMoney(collected)}</b>/{compactMoney(expected)} · {percent}%</>}
                  hint={`Đã thu ${money(collected)} / ${money(expected)}${pending > 0 ? ` · chờ xác nhận ${money(pending)}` : ''}`}
                  parts={[
                    { value: collected, color: statusPalette.done },
                    { value: pending, color: statusPalette.pending },
                  ]}
                  total={expected}
                />
              )
            },
          },
          {
            title: 'Cần xử lý',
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
            width: 140,
            render: (_, row) => row.nextSessionStart
              ? <span className={relativeSessionLabel(row.nextSessionStart, now).startsWith('Hôm nay') ? 'tdash-next is-today' : 'tdash-next'}>{relativeSessionLabel(row.nextSessionStart, now)}</span>
              : <span className="tdash-dash" title={row.status === 'Active' ? 'Không có buổi nào trong 30 ngày tới' : undefined}>{row.status === 'Active' ? 'Chưa có lịch' : '—'}</span>,
          },
        ]}
      />
    </DashboardWidget>
  )
}

/**
 * Thanh mini trong bảng: rãnh và nhãn có bề rộng cố định theo cột, nên thanh của mọi dòng bắt đầu
 * và kết thúc cùng một vị trí; ô không có dữ liệu vẫn giữ nguyên bố cục (rãnh trống + nhãn mờ).
 */
function MiniBar({ parts, total, label, hint, empty, wide }: {
  parts: { value: number; color: string }[]
  total: number
  label: ReactNode
  hint?: string
  empty?: boolean
  wide?: boolean
}) {
  return (
    <span className={`tdash-mini${wide ? ' is-wide' : ''}${empty ? ' is-empty' : ''}`} title={hint}>
      <span className="tdash-mini__track" role="img" aria-label={hint ?? (typeof label === 'string' ? label : undefined)}>
        {!empty && total > 0 ? parts.map((part, index) => part.value > 0 ? (
          <span key={index} style={{ width: `${Math.min(100, part.value / total * 100)}%`, background: part.color }} />
        ) : null) : null}
      </span>
      <small className="tdash-mini__label">{label}</small>
    </span>
  )
}
