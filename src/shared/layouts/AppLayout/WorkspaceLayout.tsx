import {
  BellOutlined,
  BookOutlined,
  CalendarOutlined,
  FileTextOutlined,
  HomeOutlined,
  TeamOutlined,
} from '@ant-design/icons'
import { Alert } from 'antd'
import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useProfileDetails } from '@/features/profile'
import { UserDropdown } from '@/shared/layouts/AppLayout/UserDropdown'
import { useScrollAwareHeader } from '@/shared/layouts/useScrollAwareHeader'
import '@/shared/layouts/AppLayout/workspace.css'

export function WorkspaceLayout({ role }: { role: 'teacher' | 'student' }) {
  const profile = useProfileDetails()
  const [reminderDismissed, setReminderDismissed] = useState(false)
  const location = useLocation()
  const headerHidden = useScrollAwareHeader(location.pathname)
  const teacher = role === 'teacher'
  const isProfile = location.pathname.includes('/profile')
  const home = teacher ? '/classes' : '/student/classes'
  const profilePath = teacher ? '/teacher/profile' : '/student/profile'

  return (
    <div className={`workspace-shell workspace-shell--${role}`}>
      <header className={`workspace-header${headerHidden ? ' is-scrolling-down' : ''}`}>
        <NavLink to={home} className="workspace-logo">
          <img src="/assets/lam/logo-rmbg.png" alt="TuteClass" />
        </NavLink>
        <nav>
          <NavLink to={home}><HomeOutlined /><span>Trang chủ</span></NavLink>
          <a className="disabled" title="Đang phát triển"><CalendarOutlined /><span>Lịch</span></a>
          <a className="disabled" title="Đang phát triển"><TeamOutlined /><span>Học viên</span></a>
          <a className="disabled" title="Đang phát triển"><FileTextOutlined /><span>Bài tập</span></a>
          <a className="disabled" title="Đang phát triển"><BookOutlined /><span>Tài liệu</span></a>
        </nav>
        <div className="workspace-header__actions">
          <button className="workspace-bell" type="button" disabled title="Đang phát triển"><BellOutlined /></button>
          <UserDropdown profile={profile.data} profilePath={profilePath} />
        </div>
      </header>
      <div className="workspace-body">
        {profile.data?.passwordChangeSuggested && !reminderDismissed ? (
          <Alert
            banner
            closable
            type="info"
            onClose={() => setReminderDismissed(true)}
            message={<>Tài khoản này do quản trị viên tạo. Bạn nên <NavLink to={profilePath}>đổi mật khẩu</NavLink> để bảo mật hơn.</>}
          />
        ) : null}
        <main className={`workspace-content${isProfile ? ' workspace-content--profile' : ''}`}><Outlet /></main>
      </div>
    </div>
  )
}
