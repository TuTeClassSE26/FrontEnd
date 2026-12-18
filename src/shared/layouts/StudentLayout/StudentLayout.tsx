import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { JoinClassModal } from '@/features/enrollments/components/membership/JoinClassModal'
import { useProfileDetails } from '@/features/profile'
import { NotificationBell } from '@/features/notifications'
import {
  AchievementMedalBadge,
  StreakFireBadge,
  syncStudentLoginStreak,
} from '@/shared/components/gamification'
import { useChatUnreadSummary } from '@/features/chat/hooks/useChatUnreadSummary'
import { formatUnreadBadge } from '@/features/chat/services/chatAlertPolicy'
import { ROUTES, studentAssignmentPath, studentChatPath, studentLearningPathPath } from '@/shared/constants/routes'
import { UserDropdown } from '@/shared/layouts/AppLayout/UserDropdown'
import { WorkspaceIcon } from '@/shared/layouts/WorkspaceDock/WorkspaceIcon'
import { useScrollAwareHeader } from '@/shared/layouts/useScrollAwareHeader'
import { StudentFocusModeProvider } from './StudentFocusModeContext'
import { StudentJoinClassProvider } from './StudentJoinClassContext'
import './student-workspace.css'

function StudentNavItem({ label, icon, to, end = false, current, badge }: { label: string; icon: ReactNode; to?: string; end?: boolean; current?: boolean; badge?: string }) {
  if (!to) return <button type="button" className="student-workspace__nav-link" disabled title="Đang phát triển">{icon}<span>{label}</span></button>
  return <NavLink to={to} end={end} className={({ isActive }) => `student-workspace__nav-link${(current ?? isActive) ? ' is-active' : ''}`} title={label}>{icon}<span>{label}</span>{badge ? <em className="workspace-nav-badge" aria-label={`${badge} tin chưa đọc`}>{badge}</em> : null}</NavLink>
}

export function StudentLayout() {
  const profile = useProfileDetails()
  const location = useLocation()
  const headerHidden = useScrollAwareHeader(location.pathname)
  const navigate = useNavigate()
  const [isJoinOpen, setJoinOpen] = useState(false)
  // A full-screen task is open: no header, so no navigation away from it.
  const [focusMode, setFocusMode] = useState(false)
  const classId = new URLSearchParams(location.search).get('classId')
  const overview = `${ROUTES.studentClasses}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const schedulesPath = `${ROUTES.studentSchedules}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const assignmentsPath = studentAssignmentPath(classId ?? undefined)
  const learningPath = studentLearningPathPath(classId ?? undefined)
  const streakDays = syncStudentLoginStreak(profile.data?.userId)
  const unread = useChatUnreadSummary(profile.data?.userId)
  const chatBadge = formatUnreadBadge(unread.data?.totalUnread ?? 0)
  return (
    <div className={`student-workspace${focusMode ? ' student-workspace--focus' : ''}`}>
      {!focusMode && <header className={`student-workspace__topbar${headerHidden ? ' is-scrolling-down' : ''}`}>
        <NavLink to={overview} className="student-workspace__brand"><img src="/assets/lam/logo-rmbg.png" alt="TuteClass" /></NavLink>
        <nav className="student-workspace__nav" aria-label="Điều hướng học sinh">
          <StudentNavItem label="Trang chủ" icon={<WorkspaceIcon name="home" />} to={overview} end />
          <StudentNavItem label="Lộ trình" icon={<WorkspaceIcon name="route" />} to={learningPath} />
          <StudentNavItem label="Lịch học" icon={<WorkspaceIcon name="calendar" />} to={schedulesPath} />
          <StudentNavItem label="Bài tập" icon={<WorkspaceIcon name="file" />} to={assignmentsPath} />
          <StudentNavItem label="Tài liệu" icon={<WorkspaceIcon name="folder" />} to={ROUTES.studentMaterials} />
          <StudentNavItem label="Trao đổi" icon={<WorkspaceIcon name="message" />} to={studentChatPath(classId ?? undefined)} badge={chatBadge} />
        </nav>
        <div className="student-workspace__actions">
          <StreakFireBadge days={streakDays} onClick={() => navigate(learningPath)} />
          <AchievementMedalBadge count={2} label="" onClick={() => navigate(learningPath)} />
          <button type="button" className="student-workspace__join-class" onClick={() => setJoinOpen(true)}><span aria-hidden="true">+</span> Tham gia lớp</button>
          <NotificationBell triggerIcon={<WorkspaceIcon name="bell" />} />
          <UserDropdown profile={profile.data} profilePath={ROUTES.studentProfile} />
        </div>
      </header>}
      <div className={`student-workspace__main${location.pathname === ROUTES.studentChat ? ' student-workspace__main--chat' : ''}`}>
        <StudentFocusModeProvider value={setFocusMode}>
          <StudentJoinClassProvider value={() => setJoinOpen(true)}>
            <Outlet />
          </StudentJoinClassProvider>
        </StudentFocusModeProvider>
      </div>
      <JoinClassModal open={isJoinOpen} onClose={() => setJoinOpen(false)} onJoined={(id) => {
        setJoinOpen(false)
        navigate(`${ROUTES.studentClasses}?classId=${encodeURIComponent(id)}`)
      }} />
    </div>
  )
}
