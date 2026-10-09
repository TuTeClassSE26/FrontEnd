import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { JoinClassModal } from '@/features/enrollments/components/membership/JoinClassModal'
import { useProfileDetails } from '@/features/profile'
import { NotificationBell } from '@/features/notifications'
import { ROUTES, studentAssignmentPath } from '@/shared/constants/routes'
import { UserDropdown } from '@/shared/layouts/AppLayout/UserDropdown'
import { WorkspaceIcon } from '@/shared/layouts/WorkspaceDock/WorkspaceIcon'
import { StudentJoinClassProvider } from './StudentJoinClassContext'
import { StudentWorkspaceDock } from './StudentWorkspaceDock'
import './student-workspace.css'

function StudentNavItem({ label, icon, to, end = false, current }: { label: string; icon: ReactNode; to?: string; end?: boolean; current?: boolean }) {
  if (!to) return <button type="button" className="student-workspace__nav-link" disabled title="Đang phát triển">{icon}<span>{label}</span></button>
  return <NavLink to={to} end={end} className={({ isActive }) => `student-workspace__nav-link${(current ?? isActive) ? ' is-active' : ''}`}>{icon}<span>{label}</span></NavLink>
}

export function StudentLayout() {
  const profile = useProfileDetails()
  const location = useLocation()
  const navigate = useNavigate()
  const [isJoinOpen, setJoinOpen] = useState(false)
  const classId = new URLSearchParams(location.search).get('classId')
  const overview = `${ROUTES.studentClasses}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const schedulesPath = `${ROUTES.studentSchedules}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const assignmentsPath = studentAssignmentPath(classId ?? undefined)
  return (
    <div className="student-workspace">
      <header className="student-workspace__topbar">
        <NavLink to={overview} className="student-workspace__brand"><img src="/assets/lam/logo-rmbg.png" alt="TuteClass" /></NavLink>
        <nav className="student-workspace__nav" aria-label="Điều hướng học sinh">
          <StudentNavItem label="Trang chủ" icon={<WorkspaceIcon name="home" />} to={overview} end />
          <StudentNavItem label="Lịch học" icon={<WorkspaceIcon name="calendar" />} to={schedulesPath} />
          <StudentNavItem label="Bài tập" icon={<WorkspaceIcon name="file" />} to={assignmentsPath} />
          <StudentNavItem label="Tài liệu" icon={<WorkspaceIcon name="book" />} to={`${ROUTES.studentDashboard}?section=materials`} current={location.pathname === ROUTES.studentDashboard && new URLSearchParams(location.search).get('section') === 'materials'} />
        </nav>
        <label className="student-workspace__search"><WorkspaceIcon name="search" /><input disabled aria-label="Tìm kiếm lớp và bài tập" placeholder="Tìm kiếm lớp và bài tập..." /></label>
        <div className="student-workspace__actions">
          <button type="button" className="student-workspace__join-class" onClick={() => setJoinOpen(true)}><span aria-hidden="true">+</span> Tham gia lớp</button>
          <NotificationBell triggerIcon={<WorkspaceIcon name="bell" />} />
          <UserDropdown profile={profile.data} profilePath={ROUTES.studentProfile} />
        </div>
      </header>
      <div className={`student-workspace__main${location.pathname === ROUTES.studentChat ? ' student-workspace__main--chat' : ''}`}>
        <StudentJoinClassProvider value={() => setJoinOpen(true)}>
          <Outlet />
        </StudentJoinClassProvider>
      </div>
      <JoinClassModal open={isJoinOpen} onClose={() => setJoinOpen(false)} onJoined={(id) => {
        setJoinOpen(false)
        navigate(`${ROUTES.studentClasses}?classId=${encodeURIComponent(id)}`)
      }} />
      <StudentWorkspaceDock />
    </div>
  )
}
