import { CalendarOutlined, FileTextOutlined, ReloadOutlined, WarningOutlined } from '@ant-design/icons'
import { Button, Skeleton } from 'antd'
import { Link } from 'react-router-dom'
import { studentAssignmentPath, studentSchedulePath } from '@/shared/constants/routes'
import './student-path-empty-state.css'

/** A small treasure-map drawing: a dashed trail from the start to a flag that has not been planted yet. */
function EmptyMapIllustration() {
  return (
    <svg className="slpe-art" viewBox="0 0 240 170" aria-hidden="true">
      <defs>
        <linearGradient id="slpe-paper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff7ed" />
          <stop offset="1" stopColor="#ffedd5" />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="156" rx="92" ry="9" fill="#0f2a5c" opacity="0.06" />
      <path d="M28 30 L92 16 L150 32 L212 18 L212 134 L150 148 L92 132 L28 146 Z" fill="url(#slpe-paper)" stroke="#fed7aa" strokeWidth="2" strokeLinejoin="round" />
      <path d="M92 16 L92 132 M150 32 L150 148" stroke="#fed7aa" strokeWidth="2" />
      <path d="M52 118 C 78 112, 70 84, 100 82 S 140 96, 150 70 S 176 46, 186 50" fill="none" stroke="#f97316" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 9" />
      <circle cx="52" cy="118" r="8" fill="#fff" stroke="#0f2a5c" strokeWidth="2.5" />
      <circle cx="52" cy="118" r="3" fill="#0f2a5c" />
      <circle cx="100" cy="82" r="5" fill="#fff" stroke="#fdba74" strokeWidth="2" />
      <circle cx="150" cy="70" r="5" fill="#fff" stroke="#fdba74" strokeWidth="2" />
      <path d="M186 52 L186 22" stroke="#0f2a5c" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M187 23 L206 29 L187 36 Z" fill="#fff" stroke="#94a3b8" strokeWidth="2" strokeLinejoin="round" strokeDasharray="3 3" />
      <text x="197" y="66" fontSize="15" fontWeight="800" fill="#94a3b8" textAnchor="middle">?</text>
    </svg>
  )
}

const steps = [
  { n: 1, title: 'Thầy/cô tạo lộ trình', text: 'Lộ trình gồm các chặng học theo tuần của lớp.' },
  { n: 2, title: 'Em nhận thông báo', text: 'Chuông thông báo sẽ báo ngay khi lộ trình được giao.' },
  { n: 3, title: 'Bắt đầu chinh phục', text: 'Làm nhiệm vụ, chơi mini-game và nhận XP, huy hiệu.' },
]

/** Empty, loading and error states of the student learning path page (no path to play yet). */
export function StudentPathEmptyState({
  classId,
  loading,
  error,
}: {
  classId?: string
  loading?: boolean
  error?: unknown
}) {
  if (loading)
    return (
      <section className="slpe slpe--loading" aria-busy="true" aria-label="Đang tải lộ trình của em…">
        <Skeleton.Avatar active size={120} shape="square" />
        <Skeleton active title={{ width: '40%' }} paragraph={{ rows: 2, width: ['70%', '55%'] }} />
      </section>
    )

  if (error)
    return (
      <section className="slpe slpe--error" role="alert">
        <span className="slpe-error-icon">
          <WarningOutlined />
        </span>
        <h1 className="slpe-title">Không tải được lộ trình</h1>
        <p className="slpe-desc">{error instanceof Error ? error.message : 'Em thử tải lại trang nhé.'}</p>
        <Button type="primary" size="large" icon={<ReloadOutlined />} onClick={() => window.location.reload()}>
          Tải lại trang
        </Button>
      </section>
    )

  return (
    <section className="slpe" aria-labelledby="slpe-title">
      <div className="slpe-hero">
        <EmptyMapIllustration />
        <span className="slpe-eyebrow">Lộ trình học tập</span>
        <h1 id="slpe-title" className="slpe-title">
          Chưa có lộ trình nào
        </h1>
        <p className="slpe-desc">Thầy/cô chưa giao lộ trình nào cho em ở lớp này.</p>
        <div className="slpe-actions">
          <Link className="slpe-btn slpe-btn--primary" to={studentAssignmentPath(classId)}>
            <FileTextOutlined /> Làm bài tập
          </Link>
          <Link className="slpe-btn" to={studentSchedulePath(classId)}>
            <CalendarOutlined /> Xem lịch học
          </Link>
        </div>
      </div>
      <ol className="slpe-steps" aria-label="Khi có lộ trình">
        {steps.map((s) => (
          <li key={s.n}>
            <span className="slpe-step-n">{s.n}</span>
            <span>
              <strong>{s.title}</strong>
              <small>{s.text}</small>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
