import { Select, Skeleton } from 'antd'
import { useState } from 'react'
import { Bar, CartesianGrid, Cell, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useAdminClassStats } from '../hooks/useAdmin'
import type { AdminClassGradeStat, AdminClassMonthStat, AdminClassStats } from '../types/admin.types'

export interface ClassPeriod {
  year: number
  /** 0 = whole year. */
  month: number
  subject: string
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const sum = (rows: AdminClassMonthStat[], key: 'opened' | 'completed' | 'cancelled') => rows.reduce((total, r) => total + r[key], 0)

export function gradeLabel(raw: string) {
  const match = /^Grade(\d+)$/i.exec(raw)
  if (match) return `Lớp ${match[1]}`
  if (raw === 'University') return 'Đại học'
  if (raw === 'College') return 'Cao đẳng'
  if (raw === 'Other') return 'Khác'
  return raw || 'Khác'
}

function Delta({ current, base, label }: { current: number; base: number; label: string }) {
  if (base === 0 && current === 0) return <span className="class-kpi__delta is-flat">{label}: —</span>
  if (base === 0) return <span className="class-kpi__delta is-up">{label}: mới (từ 0)</span>
  const pct = Math.round(((current - base) / base) * 100)
  const tone = pct > 0 ? 'is-up' : pct < 0 ? 'is-down' : 'is-flat'
  return <span className={`class-kpi__delta ${tone}`}>{pct > 0 ? '▲' : pct < 0 ? '▼' : '='} {Math.abs(pct)}% {label}</span>
}

function Kpi({ title, value, note, tone, children }: { title: string; value: number; note?: string; tone?: 'danger'; children?: React.ReactNode }) {
  return (
    <div className={`class-kpi${tone ? ` class-kpi--${tone}` : ''}`}>
      <span className="class-kpi__title">{title}</span>
      <strong className="class-kpi__value">{value}</strong>
      {note ? <span className="class-kpi__note">{note}</span> : null}
      {children}
    </div>
  )
}

function peakSummary(stats: AdminClassStats) {
  const total = sum(stats.months, 'opened')
  if (total === 0) return null
  const ranked = [...stats.months].sort((a, b) => b.opened - a.opened).slice(0, 3).sort((a, b) => a.month - b.month)
  const share = Math.round((ranked.reduce((t, r) => t + r.opened, 0) / total) * 100)
  return `Cao điểm mở lớp: ${ranked.map((r) => `T${r.month}`).join(', ')} (${share}% số lớp của năm)`
}

function Heatmap({ stats, period, onPick }: { stats: AdminClassStats; period: ClassPeriod; onPick: (next: Partial<ClassPeriod>) => void }) {
  if (stats.subjects.length === 0) return <p className="class-ov__empty">Chưa có lớp nào trong năm này.</p>
  const max = Math.max(1, ...stats.subjects.flatMap((s) => s.openedByMonth))
  return (
    <div className="class-heat__scroll">
      <table className={`class-heat${period.month ? ' has-month' : ''}`}>
        <thead>
          <tr>
            <th scope="col">Môn</th>
            {MONTHS.map((m) => <th key={m} scope="col" className={period.month === m ? 'is-col' : ''}>{m}</th>)}
            <th scope="col">Tổng</th>
          </tr>
        </thead>
        <tbody>
          {stats.subjects.map((s) => (
            <tr key={s.subjectName} className={period.subject === s.subjectName ? 'is-sel' : ''}>
              <th scope="row">
                <button type="button" onClick={() => onPick({ subject: period.subject === s.subjectName ? '' : s.subjectName })} title="Lọc danh sách theo môn này">
                  {s.subjectName}
                </button>
              </th>
              {s.openedByMonth.map((n, i) => (
                <td key={i}>
                  <button
                    type="button"
                    disabled={n === 0}
                    aria-label={`${s.subjectName} tháng ${i + 1}: ${n} lớp`}
                    className={`${period.month === i + 1 ? 'is-col' : ''}${period.month === i + 1 && period.subject === s.subjectName ? ' is-sel' : ''}`}
                    style={n ? { background: `rgba(22,119,255,${(0.12 + (n / max) * 0.78).toFixed(2)})`, color: n / max > 0.5 ? '#fff' : '#0f2742' } : undefined}
                    onClick={() => onPick({ month: i + 1, subject: s.subjectName })}
                  >
                    {n || ''}
                  </button>
                </td>
              ))}
              <td className="class-heat__total">{s.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

type GradeSort = 'students' | 'level'

const GRADE_ORDER = ['Grade6', 'Grade7', 'Grade8', 'Grade9', 'Grade10', 'Grade11', 'Grade12', 'College', 'University', 'Other']
const gradeRank = (raw: string) => {
  const index = GRADE_ORDER.indexOf(raw)
  return index === -1 ? GRADE_ORDER.length : index
}

function GradeBreakdown({ stats }: { stats: AdminClassStats }) {
  const [sort, setSort] = useState<GradeSort>('students')
  if (stats.grades.length === 0) return <p className="class-ov__empty">Chưa có dữ liệu.</p>
  const rows = [...stats.grades].sort((a, b) =>
    sort === 'students' ? b.studentCount - a.studentCount || b.count - a.count : gradeRank(a.gradeLevel) - gradeRank(b.gradeLevel))
  const metric = (g: AdminClassGradeStat) => (sort === 'students' ? g.studentCount : g.count)
  const max = Math.max(1, ...rows.map(metric))
  return (
    <>
      <div className="class-ov__sort" role="group" aria-label="Sắp xếp cơ cấu lớp">
        <button type="button" className={sort === 'students' ? 'is-active' : ''} aria-pressed={sort === 'students'} onClick={() => setSort('students')}>Theo sĩ số</button>
        <button type="button" className={sort === 'level' ? 'is-active' : ''} aria-pressed={sort === 'level'} onClick={() => setSort('level')}>Theo cấp bậc</button>
      </div>
      <ul className="class-bars">
        {rows.map((g) => (
          <li key={g.gradeLevel}>
            <span>{gradeLabel(g.gradeLevel)}</span>
            <div><i style={{ width: `${(metric(g) / max) * 100}%` }} /></div>
            <b>{g.count} lớp · {g.studentCount} HS</b>
          </li>
        ))}
      </ul>
    </>
  )
}

export function AdminClassOverview({ period, onChange }: { period: ClassPeriod; onChange: (next: Partial<ClassPeriod>) => void }) {
  const { data: stats } = useAdminClassStats(period.year)
  if (!stats) return <div className="class-ov"><Skeleton active paragraph={{ rows: 6 }} /></div>

  const yearView = period.month === 0
  const cur = yearView ? null : stats.months[period.month - 1]
  const sameMonthLastYear = yearView ? null : stats.previousYearMonths[period.month - 1]
  const prevMonth = yearView ? null : period.month === 1 ? stats.previousYearMonths[11] : stats.months[period.month - 2]

  const opened = cur ? cur.opened : sum(stats.months, 'opened')
  const completed = cur ? cur.completed : sum(stats.months, 'completed')
  const cancelled = cur ? cur.cancelled : sum(stats.months, 'cancelled')
  const lastIndex = period.year === new Date().getFullYear() ? new Date().getMonth() : 11
  const active = cur ? cur.activeAtEnd : stats.months[lastIndex].activeAtEnd
  const cancelRate = opened > 0 ? Math.round((cancelled / opened) * 100) : 0
  const closedBase = yearView ? sum(stats.previousYearMonths, 'opened') : sameMonthLastYear!.opened

  const chartData = stats.months.map((m, i) => ({
    name: `T${m.month}`,
    month: m.month,
    opened: m.opened,
    previous: stats.previousYearMonths[i].opened,
  }))
  const peak = peakSummary(stats)
  const filters = [
    period.month ? `Tháng ${period.month}` : null,
    period.subject || null,
  ].filter(Boolean) as string[]

  return (
    <section className="class-ov" aria-label="Tổng quan lớp học">
      <div className="class-ov__filters">
        <Select
          aria-label="Chọn năm"
          value={period.year}
          style={{ width: 120 }}
          options={stats.availableYears.map((y) => ({ value: y, label: `Năm ${y}` }))}
          onChange={(year) => onChange({ year, month: 0, subject: '' })}
        />
        <div className="class-ov__months" role="group" aria-label="Chọn tháng">
          {[0, ...MONTHS].map((m) => (
            <button key={m} type="button" className={period.month === m ? 'is-active' : ''} aria-pressed={period.month === m} onClick={() => onChange({ month: m })}>
              {m === 0 ? 'Cả năm' : `T${m}`}
            </button>
          ))}
        </div>
      </div>

      <div className="class-ov__kpis">
        <Kpi title="Lớp mở mới" value={opened} note={yearView ? `năm ${period.year}` : `tháng ${period.month}/${period.year}`}>
          <Delta current={opened} base={closedBase} label={`so với ${yearView ? period.year - 1 : `T${period.month}/${period.year - 1}`}`} />
          {prevMonth ? <Delta current={opened} base={prevMonth.opened} label="so với tháng trước" /> : null}
        </Kpi>
        <Kpi title="Đang hoạt động" value={active} note={yearView ? 'tính đến nay' : `cuối T${period.month}`} />
        <Kpi title="Hoàn thành" value={completed} note={opened > 0 ? `${Math.round((completed / opened) * 100)}% số lớp mở` : undefined}>
          {yearView ? <Delta current={completed} base={sum(stats.previousYearMonths, 'completed')} label={`so với ${period.year - 1}`} /> : <Delta current={completed} base={sameMonthLastYear!.completed} label="so với cùng kỳ năm trước" />}
        </Kpi>
        <Kpi title="Đã huỷ" value={cancelled} tone={cancelRate >= 12 ? 'danger' : undefined} note={opened > 0 ? `${cancelRate}% số lớp mở` : undefined}>
          {yearView ? <Delta current={cancelled} base={sum(stats.previousYearMonths, 'cancelled')} label={`so với ${period.year - 1}`} /> : <Delta current={cancelled} base={sameMonthLastYear!.cancelled} label="so với cùng kỳ năm trước" />}
        </Kpi>
      </div>

      <div className="class-ov__panel">
        <header className="class-ov__panel-head">
          <h2>Lớp mở mới theo tháng</h2>
          <span className="class-ov__legend"><i className="is-bar" /> {period.year}<i className="is-line" /> {period.year - 1}</span>
        </header>
        {peak ? <p className="class-ov__peak">{peak}</p> : null}
        <div className="class-ov__chart">
          <ResponsiveContainer width="100%" height={220}>
            <ComposedChart data={chartData} accessibilityLayer={false} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#e7edf5" />
              <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: '#c9d5e3' }} tick={{ fontSize: 12, fill: '#58708e' }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#58708e' }} />
              <Tooltip
                cursor={{ fill: 'rgba(22,119,255,.06)' }}
                formatter={(value, name) => [`${value} lớp`, name === 'opened' ? `Năm ${period.year}` : `Năm ${period.year - 1}`]}
              />
              <Bar
                dataKey="opened"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
                cursor="pointer"
                onClick={(d) => {
                  const picked = (d as unknown as { payload?: { month?: number } }).payload?.month
                  if (picked) onChange({ month: period.month === picked ? 0 : picked, subject: '' })
                }}
              >
                {chartData.map((d) => (
                  <Cell key={d.month} fill={yearView || period.month === d.month ? '#1677ff' : '#b7d3fb'} />
                ))}
              </Bar>
              <Line dataKey="previous" stroke="#8a9bb0" strokeWidth={2} strokeDasharray="4 4" dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="class-ov__split">
        <div className="class-ov__panel">
          <header className="class-ov__panel-head"><h2>Môn học theo tháng</h2><span className="class-ov__hint">Bấm một ô để lọc danh sách</span></header>
          <Heatmap stats={stats} period={period} onPick={onChange} />
        </div>
        <div className="class-ov__panel">
          <header className="class-ov__panel-head"><h2>Cơ cấu lớp mở trong năm</h2></header>
          <GradeBreakdown stats={stats} />
          <p className="class-ov__facts">
            Sĩ số trung bình <b>{stats.averageStudentsPerClass}</b> học sinh/lớp · <b>{stats.teacherCount}</b> giáo viên mở lớp
          </p>
        </div>
      </div>

      {filters.length > 0 ? (
        <div className="class-ov__chips" aria-label="Bộ lọc đang áp dụng">
          Danh sách bên dưới đang lọc:
          {period.month ? <button type="button" onClick={() => onChange({ month: 0 })}>Tháng {period.month} ×</button> : null}
          {period.subject ? <button type="button" onClick={() => onChange({ subject: '' })}>{period.subject} ×</button> : null}
        </div>
      ) : null}
    </section>
  )
}
