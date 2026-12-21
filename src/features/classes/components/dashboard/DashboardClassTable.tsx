import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { Table, Tag } from 'antd'
import { ArrowRightOutlined, CheckOutlined } from '@ant-design/icons'
import { Link, useNavigate } from 'react-router-dom'
import { money } from '@/features/tuition'
import { ROUTES, teacherOverviewPath, teacherTuitionPath } from '@/shared/constants/routes'
import { statusPalette } from '@/shared/utils/chartTheme'
import type { TeacherDashboardClassRow, TeacherDashboardData } from '../../hooks/useTeacherDashboard'
import { compactMoney, issueCount, percentOf, relativeSessionLabel, type DashboardRange, type DashboardTaskKind } from '../../utils/teacherDashboard.utils'
import { taskLabels, taskPath } from './dashboardTasks'
import { DashboardSessionsModal } from './DashboardSessionsModal'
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

export function DashboardClassTable({ dashboard, periodLabel, range }: { dashboard: TeacherDashboardData; periodLabel: string; range: DashboardRange }) {
  const navigate = useNavigate()
  const { rows, stats, classes, tuition, now } = dashboard
  const [sessionsOf, setSessionsOf] = useState<{ classId: string; className: string } | null>(null)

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
        scroll={{ x: 1210 }}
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
            width: 150,
            render: (_, row) => (
              <span className="tdash-class">
                <strong>{row.className}</strong>
                {row.subjectName ? <small>{row.subjectName}</small> : null}
              </span>
            ),
          },
          {
            title: 'Trạng thái',
            width: 104,
            render: (_, row) => {
              const tag = statusTags[row.status] ?? { label: row.status, color: 'default' }
              return <Tag color={tag.color}>{tag.label}</Tag>
            },
          },
          {
            title: 'Sĩ số',
            width: 56,
            align: 'right',
            render: (_, row) => (
              <CellButton
                hint={`Xem danh sách học sinh lớp ${row.className}`}
                onActivate={() => navigate(`${ROUTES.teacherStudents}?classId=${encodeURIComponent(row.classId)}`)}
              >
                {row.studentCount ?? '—'}
              </CellButton>
            ),
          },
          {
            title: 'Tiến độ khóa học',
            width: 150,
            render: (_, row) => row.courseTotal === 0
              ? <MiniBar empty emptyText="Chưa xếp lịch" />
              : (
                <MiniBar
                  hint={`Đã dạy ${row.courseTaught} trên ${row.courseTotal} buổi của cả khóa`}
                  parts={[{ value: row.courseTaught, color: 'var(--tdash-progress)' }]}
                  total={row.courseTotal}
                  items={[{ text: <><b>{row.courseTaught}/{row.courseTotal}</b> buổi đã dạy</> }]}
                />
              ),
          },
          {
            title: `Buổi · ${periodLabel}`,
            width: 220,
            render: (_, row) => {
              const total = row.rangeTaught + row.rangeUpcoming + row.rangeCancelled
              const open = () => setSessionsOf({ classId: row.classId, className: row.className })
              if (total === 0) return <MiniBar empty emptyText="Chưa có buổi nào" />
              return (
                <CellButton hint={`Xem danh sách buổi học và điểm danh lớp ${row.className}`} onActivate={open}>
                <MiniBar
                  parts={[
                    { value: row.rangeTaught, color: statusPalette.done },
                    { value: row.rangeUpcoming, color: statusPalette.upcoming },
                    { value: row.rangeCancelled, color: statusPalette.neutral },
                  ]}
                  total={total}
                  items={[
                    { color: statusPalette.done, value: row.rangeTaught, text: 'đã dạy' },
                    { color: statusPalette.upcoming, value: row.rangeUpcoming, text: 'sắp tới' },
                    { color: statusPalette.neutral, value: row.rangeCancelled, text: 'hủy' },
                  ]}
                />
                </CellButton>
              )
            },
          },
          {
            title: `Học phí · ${periodLabel}`,
            width: 190,
            render: (_, row) => {
              if (tuition.isLoading) return <MiniBar empty emptyText="Đang tải…" />
              const openTuition = () => navigate(teacherTuitionPath(row.classId))
              const hint = `Mở trang học phí lớp ${row.className}`
              if (!row.tuition || row.tuition.expected === 0) {
                return <CellButton hint={hint} onActivate={openTuition}><MiniBar empty emptyText="Chưa có hóa đơn" /></CellButton>
              }
              const { collected, pending, expected } = row.tuition
              const percent = percentOf(collected, expected)
              return (
                <CellButton hint={hint} onActivate={openTuition}>
                <MiniBar
                  hint={`Đã thu ${money(collected)} / dự kiến ${money(expected)}${pending > 0 ? ` · chờ xác nhận ${money(pending)}` : ''}`}
                  parts={[
                    { value: collected, color: statusPalette.done },
                    { value: pending, color: statusPalette.pending },
                  ]}
                  total={expected}
                  items={[{ text: <><b>{compactMoney(collected)}</b> đã thu / {compactMoney(expected)} · {percent}%</> }]}
                />
                </CellButton>
              )
            },
          },
          {
            title: 'Cần xử lý',
            width: 210,
            // Lớp không có việc gì thì ô "Ổn" không dẫn đi đâu, kể cả bấm-cả-dòng.
            onCell: row => issueCount(row.issues) === 0
              ? { onClick: (event: MouseEvent) => event.stopPropagation(), style: { cursor: 'default' } }
              : {},
            render: (_, row) => issueCount(row.issues) === 0
              ? <span className="tdash-ok"><CheckOutlined /> Ổn</span>
              : (
                <span className="tdash-chips">
                  {chipOrder.filter(kind => row.issues[kind] > 0).map(kind => (
                    <CellButton
                      key={kind}
                      className={`tdash-chip is-${kind}`}
                      hint={`${taskLabels[kind].action} lớp ${row.className}`}
                      onActivate={() => navigate(taskPath({ kind, classes: [] }, row.classId))}
                    >
                      {kind === 'overdue' ? '! ' : ''}{row.issues[kind]} {taskLabels[kind].chip ?? taskLabels[kind].short}
                    </CellButton>
                  ))}
                </span>
              ),
          },
          {
            title: 'Buổi kế tiếp',
            width: 130,
            render: (_, row) => row.nextSessionStart
              ? <span className={relativeSessionLabel(row.nextSessionStart, now).startsWith('Hôm nay') ? 'tdash-next is-today' : 'tdash-next'}>{relativeSessionLabel(row.nextSessionStart, now)}</span>
              : <span className="tdash-dash" title={row.status === 'Active' ? 'Không có buổi nào trong 30 ngày tới' : undefined}>{row.status === 'Active' ? 'Chưa có lịch' : '—'}</span>,
          },
        ]}
      />
      <DashboardSessionsModal
        target={sessionsOf}
        range={range}
        periodLabel={periodLabel}
        now={now}
        onClose={() => setSessionsOf(null)}
      />
    </DashboardWidget>
  )
}

/** Ô bấm được trong dòng bấm được: chặn sự kiện để không mở trang lớp của cả dòng. */
function CellButton({ hint, onActivate, children, className = 'tdash-cell-btn' }: { hint: string; onActivate: () => void; children: ReactNode; className?: string }) {
  const stop = (event: MouseEvent | KeyboardEvent) => event.stopPropagation()
  return (
    <button
      type="button"
      className={className}
      title={hint}
      aria-label={className === 'tdash-cell-btn' ? hint : undefined}
      onClick={event => { stop(event); onActivate() }}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') stop(event) }}
    >
      {children}
    </button>
  )
}

/**
 * Thanh mini trong bảng: rãnh trên (rộng bằng cột, như nhau ở mọi dòng), một dòng chú thích bên dưới.
 * Ô không có dữ liệu giữ nguyên bố cục (rãnh trống + chữ mờ) để các dòng luôn thẳng hàng.
 */
function MiniBar({ parts = [], total = 0, items = [], hint, empty, emptyText }: {
  parts?: { value: number; color: string }[]
  total?: number
  items?: { text: ReactNode; color?: string; value?: number }[]
  hint?: string
  empty?: boolean
  emptyText?: string
}) {
  const description = hint ?? (empty ? emptyText : items.map(item => `${item.value ?? ''} ${typeof item.text === 'string' ? item.text : ''}`.trim()).join(', '))
  return (
    <span className={`tdash-mini${empty ? ' is-empty' : ''}`} title={hint}>
      <span className="tdash-mini__track" role="img" aria-label={description}>
        {!empty && total > 0 ? parts.map((part, index) => part.value > 0 ? (
          <span key={index} style={{ width: `${Math.min(100, part.value / total * 100)}%`, background: part.color }} />
        ) : null) : null}
      </span>
      <small className="tdash-mini__label">
        {empty ? emptyText : items.map((item, index) => (
          <span key={index} className={`tdash-mini__item${item.value === 0 ? ' is-zero' : ''}`}>
            {item.color ? <i style={{ background: item.color }} aria-hidden /> : null}
            {item.value != null ? <b>{item.value}</b> : null}{item.value != null ? ' ' : null}{item.text}
          </span>
        ))}
      </small>
    </span>
  )
}
