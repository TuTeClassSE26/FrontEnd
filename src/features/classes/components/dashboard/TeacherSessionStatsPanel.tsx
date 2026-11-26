import { useMemo, useState } from 'react'
import { Alert, Button, DatePicker, Progress, Select, Spin, Table, Tag } from 'antd'
import type { Dayjs } from 'dayjs'
import dayjs from 'dayjs'
import { useNavigate } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useTeacherSessionStats, type TeacherClassSessionStatsDto } from '@/features/schedules'
import { ROUTES } from '@/shared/constants/routes'
import { barCursor, chartPalette, chartTooltipStyle } from '@/shared/utils/chartTheme'
import {
  customRangeFrom,
  sessionStatsRange,
  weekLabel,
  type SessionStatsMode,
} from '../../utils/sessionStatsRange'

const modes: { value: SessionStatsMode; label: string }[] = [
  { value: 'week', label: 'Theo tuần' },
  { value: 'month', label: 'Theo tháng' },
  { value: 'year', label: 'Theo năm' },
  { value: 'custom', label: 'Khoảng thời gian' },
]

const sessionSeries = [
  { key: 'rangeTaught', label: 'Đã dạy', color: chartPalette.green },
  { key: 'rangeUpcoming', label: 'Sắp tới', color: chartPalette.blue },
  { key: 'rangeCancelled', label: 'Đã hủy', color: chartPalette.rose },
] as const

const classStatusTags: Record<string, { label: string; color: string }> = {
  Active: { label: 'Đang dạy', color: 'green' },
  Completed: { label: 'Đã kết thúc', color: 'default' },
  Draft: { label: 'Nháp', color: 'gold' },
  Archived: { label: 'Lưu trữ', color: 'default' },
}

export function TeacherSessionStatsPanel() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<SessionStatsMode>('month')
  const [anchor, setAnchor] = useState<Dayjs>(() => dayjs())
  const [custom, setCustom] = useState<[Dayjs, Dayjs]>(() => customRangeFrom(sessionStatsRange('month', dayjs())))
  const range = useMemo(() => sessionStatsRange(mode, anchor, custom), [anchor, custom, mode])
  const stats = useTeacherSessionStats(range.start, range.end)
  const data = stats.data
  const chartRows = (data?.classes ?? []).filter(row => row.rangeTotal + row.rangeCancelled > 0)

  // Switching to a custom range starts from the period being viewed, so the numbers do not jump.
  function changeMode(next: SessionStatsMode) {
    if (next === 'custom' && mode !== 'custom') setCustom(customRangeFrom(range))
    setMode(next)
  }

  return (
    <section className="teacher-dashboard-panel teacher-session-stats" aria-label="Thống kê lớp và buổi học">
      <div className="teacher-dashboard-panel__head">
        <div>
          <h2>Thống kê lớp và buổi học</h2>
          <p className="teacher-session-stats__range">{range.label}</p>
        </div>
        <div className="teacher-session-stats__filters">
          <Select aria-label="Chế độ thống kê" value={mode} onChange={changeMode} options={modes} />
          {mode === 'custom' ? (
            <>
              <DatePicker
                aria-label="Từ ngày"
                placeholder="Từ ngày"
                format="DD/MM/YYYY"
                allowClear={false}
                value={custom[0]}
                disabledDate={day => day.isAfter(custom[1], 'day')}
                onChange={value => value && setCustom([value, custom[1]])}
              />
              <DatePicker
                aria-label="Đến ngày"
                placeholder="Đến ngày"
                format="DD/MM/YYYY"
                allowClear={false}
                value={custom[1]}
                disabledDate={day => day.isBefore(custom[0], 'day')}
                onChange={value => value && setCustom([custom[0], value])}
              />
            </>
          ) : (
            <DatePicker
              aria-label="Chọn thời gian"
              allowClear={false}
              picker={mode === 'week' ? 'date' : mode}
              format={mode === 'week' ? value => weekLabel(value) : mode === 'month' ? 'MM/YYYY' : 'YYYY'}
              value={anchor}
              onChange={value => value && setAnchor(value)}
            />
          )}
        </div>
      </div>

      {stats.isLoading ? <div className="teacher-dashboard-state"><Spin /> Đang tải thống kê…</div>
        : stats.isError || !data ? (
          <Alert
            type="error"
            showIcon
            title="Không thể tải thống kê buổi học"
            action={<Button onClick={() => void stats.refetch()}>Thử lại</Button>}
          />
        ) : (
          <>
            <div className="teacher-session-stats__cards">
              <article>
                <small>Số lớp</small>
                <strong>{data.summary.classCount}</strong>
                <p>{classStatusSummary(data.summary)}</p>
              </article>
              <article>
                <small>Buổi trong khoảng</small>
                <strong>{data.summary.rangeTotal}</strong>
                <p>Không tính buổi đã hủy</p>
              </article>
              <article className="is-taught">
                <small>Đã dạy</small>
                <strong>{data.summary.rangeTaught}</strong>
                <p>Buổi đã kết thúc</p>
              </article>
              <article className="is-upcoming">
                <small>Sắp tới</small>
                <strong>{data.summary.rangeUpcoming}</strong>
                <p>Buổi chưa diễn ra</p>
              </article>
              <article className="is-cancelled">
                <small>Đã hủy</small>
                <strong>{data.summary.rangeCancelled}</strong>
                <p>Trong khoảng đã chọn</p>
              </article>
            </div>

            <div className="teacher-session-stats__chart">
              <h3>Buổi học theo lớp</h3>
              {chartRows.length === 0 ? <p className="teacher-dashboard-empty">Không có buổi học trong khoảng này.</p> : (
                <>
                  <ul className="teacher-session-stats__legend">
                    {sessionSeries.map(series => (
                      <li key={series.key}><i style={{ background: series.color }} />{series.label}</li>
                    ))}
                  </ul>
                  <ResponsiveContainer width="100%" height={Math.max(160, chartRows.length * 44 + 40)}>
                    <BarChart data={chartRows} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
                      <CartesianGrid horizontal={false} strokeDasharray="4 4" />
                      <XAxis type="number" allowDecimals={false} tickLine={false} />
                      <YAxis type="category" dataKey="className" width={140} tickLine={false} axisLine={false} />
                      <Tooltip {...chartTooltipStyle} cursor={barCursor} formatter={(value, name) => [`${value} buổi`, name]} />
                      {sessionSeries.map((series, index) => (
                        <Bar
                          key={series.key}
                          dataKey={series.key}
                          name={series.label}
                          stackId="sessions"
                          fill={series.color}
                          maxBarSize={26}
                          radius={index === sessionSeries.length - 1 ? [0, 6, 6, 0] : [0, 0, 0, 0]}
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </>
              )}
            </div>

            <Table<TeacherClassSessionStatsDto>
              rowKey="classId"
              size="middle"
              pagination={data.classes.length > 8 ? { pageSize: 8, showSizeChanger: false } : false}
              dataSource={data.classes}
              locale={{ emptyText: 'Bạn chưa có lớp nào' }}
              rowClassName={() => 'teacher-dashboard-row'}
              onRow={row => ({ onClick: () => navigate(ROUTES.teacherClassSchedules(row.classId)) })}
              columns={[
                {
                  title: 'Lớp',
                  render: (_, row) => (
                    <span className="teacher-session-stats__class">
                      <strong>{row.className}</strong>
                      {row.subjectName && <small>{row.subjectName}</small>}
                    </span>
                  ),
                },
                {
                  title: 'Trạng thái',
                  width: 120,
                  render: (_, row) => {
                    const tag = classStatusTags[row.status] ?? { label: row.status, color: 'default' }
                    return <Tag color={tag.color}>{tag.label}</Tag>
                  },
                },
                {
                  title: 'Tiến độ cả khóa',
                  width: 200,
                  render: (_, row) => (
                    <div className="teacher-session-stats__progress">
                      <Progress
                        percent={row.courseTotal > 0 ? Math.round(row.courseTaught / row.courseTotal * 100) : 0}
                        showInfo={false}
                        size="small"
                        strokeColor={chartPalette.green}
                      />
                      <span>Đã dạy {row.courseTaught}/{row.courseTotal}</span>
                    </div>
                  ),
                },
                { title: 'Trong khoảng', dataIndex: 'rangeTotal', width: 110, align: 'center' },
                { title: 'Đã dạy', dataIndex: 'rangeTaught', width: 90, align: 'center' },
                { title: 'Sắp tới', dataIndex: 'rangeUpcoming', width: 90, align: 'center' },
                { title: 'Đã hủy', dataIndex: 'rangeCancelled', width: 90, align: 'center' },
              ]}
            />
          </>
        )}
    </section>
  )
}

function classStatusSummary(summary: {
  activeClassCount: number
  completedClassCount: number
  draftClassCount: number
  archivedClassCount: number
}) {
  const parts = [
    `Đang dạy ${summary.activeClassCount}`,
    `Đã kết thúc ${summary.completedClassCount}`,
    summary.draftClassCount > 0 ? `Nháp ${summary.draftClassCount}` : null,
    summary.archivedClassCount > 0 ? `Lưu trữ ${summary.archivedClassCount}` : null,
  ]
  return parts.filter(Boolean).join(' · ')
}
