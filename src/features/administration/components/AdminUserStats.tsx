import { GraduationCap, Lock, MailWarning, School } from 'lucide-react'
import type { ReactNode } from 'react'
import { Skeleton } from 'antd'
import { useAdminUserStats } from '../hooks/useAdmin'
import type { AdminRoleStat } from '../types/admin.types'

const AVATAR_TONES = ['#dbeafe', '#fef3c7', '#dcfce7', '#fce7f3']

function Sparkline({ values, color, label }: { values: number[]; color: string; label: string }) {
  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = Math.max(max - min, 1)
  const points = values
    .map((v, i) => `${(i / Math.max(values.length - 1, 1)) * 200},${34 - ((v - min) / span) * 28}`)
    .join(' ')
  return (
    <svg viewBox="0 0 200 40" width="100%" height="40" role="img" aria-label={label} preserveAspectRatio="none">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

function RoleTile({ title, icon, color, stat, active, onClick }: {
  title: string; icon: ReactNode; color: string; stat: AdminRoleStat; active: boolean; onClick: () => void
}) {
  return (
    <button type="button" className={`user-stat-tile${active ? ' is-active' : ''}`} onClick={onClick} aria-pressed={active}>
      <span className="user-stat-tile__head">
        <span className="user-stat-tile__icon" style={{ color }}>{icon}</span>
        {title}
        {stat.newThisWeek > 0 ? <span className="user-stat-tile__delta">+{stat.newThisWeek} tuần này</span> : null}
      </span>
      <span className="user-stat-tile__count">{stat.count}</span>
      <Sparkline values={stat.trend} color={color} label={`Xu hướng ${title.toLowerCase()} 14 ngày qua`} />
      {stat.recent.length > 0 ? (
        <span className="user-stat-tile__recent">
          {stat.recent.map((name, i) => (
            <span key={`${name}-${i}`} className="user-stat-tile__avatar" style={{ background: AVATAR_TONES[i % AVATAR_TONES.length] }} title={name}>
              {name.charAt(0).toUpperCase()}
            </span>
          ))}
          <span className="user-stat-tile__recent-label">Mới tham gia</span>
        </span>
      ) : null}
    </button>
  )
}

function Donut({ teachers, students, onClear }: { teachers: number; students: number; onClear: () => void }) {
  const total = teachers + students
  const radius = 38
  const circumference = 2 * Math.PI * radius
  const teacherArc = total === 0 ? 0 : (teachers / total) * circumference
  return (
    <button type="button" className="user-stat-donut" onClick={onClear} aria-label="Hiện tất cả vai trò">
      <svg viewBox="0 0 100 100" width="110" height="110" role="img" aria-label={`Giáo viên ${teachers}, học sinh ${students}`}>
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#52c41a" strokeWidth="12" />
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#1677ff" strokeWidth="12"
          strokeDasharray={`${teacherArc} ${circumference}`} transform="rotate(-90 50 50)" />
        <text x="50" y="49" textAnchor="middle" fontSize="18" fontWeight="600" fill="#0f2742">{total}</text>
        <text x="50" y="63" textAnchor="middle" fontSize="9" fill="#58708e">tổng</text>
      </svg>
    </button>
  )
}

export function AdminUserStats({ role, status, onRole, onStatus }: {
  role: string; status: string; onRole: (value: string) => void; onStatus: (value: string) => void
}) {
  const { data } = useAdminUserStats(role)
  if (!data) return <div className="user-stats"><Skeleton active paragraph={{ rows: 3 }} /></div>
  const toggleRole = (value: string) => onRole(role === value ? 'all' : value)
  const toggleStatus = (value: string) => onStatus(status === value ? 'all' : value)

  return (
    <section className="user-stats" aria-label="Thống kê người dùng">
      <div className="user-stats__grid">
        <RoleTile title="Giáo viên" icon={<School size={18} />} color="#1677ff" stat={data.teachers}
          active={role === 'Teacher'} onClick={() => toggleRole('Teacher')} />
        <RoleTile title="Học sinh" icon={<GraduationCap size={18} />} color="#52c41a" stat={data.students}
          active={role === 'Student'} onClick={() => toggleRole('Student')} />
        <Donut teachers={data.teachers.count} students={data.students.count} onClear={() => onRole('all')} />
      </div>
      <div className="user-stats__chips">
        <button type="button" className={`user-stat-chip user-stat-chip--warn${status === 'Unverified' ? ' is-active' : ''}`}
          onClick={() => toggleStatus('Unverified')} aria-pressed={status === 'Unverified'}>
          <MailWarning size={14} /> Chưa xác thực {data.unverified}
        </button>
        <button type="button" className={`user-stat-chip user-stat-chip--danger${status === 'Banned' ? ' is-active' : ''}`}
          onClick={() => toggleStatus('Banned')} aria-pressed={status === 'Banned'}>
          <Lock size={14} /> Bị khoá {data.banned}
        </button>
      </div>
    </section>
  )
}
