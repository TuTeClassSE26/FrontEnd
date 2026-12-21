import type { ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useProfileDetails } from '@/features/profile'
import { NotificationBell } from '@/features/notifications'
import { AssignmentJobTracker } from '@/features/assignments'
import { UserDropdown } from '@/shared/layouts/AppLayout/UserDropdown'
import { useChatUnreadSummary } from '@/features/chat/hooks/useChatUnreadSummary'
import { formatUnreadBadge } from '@/features/chat/services/chatAlertPolicy'
import { ROUTES, teacherAssignmentsPath, teacherChatPath, teacherLearningPathPath, teacherOverviewPath, teacherTuitionPath } from '@/shared/constants/routes'
import { useOpenTeacherClassId } from '@/shared/layouts/TeacherLayout/useOpenTeacherClassId'
import { WorkspaceIcon } from '@/shared/layouts/WorkspaceDock/WorkspaceIcon'
import { useScrollAwareHeader } from '@/shared/layouts/useScrollAwareHeader'
import '@/shared/layouts/TeacherLayout/teacher-workspace.css'

function TeacherTopbarItem({ label, icon, to, end = false, badge }: { label: string; icon: ReactNode; to?: string; end?: boolean; badge?: string }) {
  if (!to) return <button type="button" className="teacher-workspace__nav-link" disabled title="Đang phát triển">{icon}<span>{label}</span></button>
  return <NavLink to={to} end={end} className={({ isActive }) => `teacher-workspace__nav-link${isActive ? ' is-active' : ''}`} title={label}>{icon}<span>{label}</span>{badge ? <em className="workspace-nav-badge" aria-label={`${badge} tin chưa đọc`}>{badge}</em> : null}</NavLink>
}

export function TeacherLayout() {
  const profile = useProfileDetails()
  const location = useLocation()
  const headerHidden = useScrollAwareHeader(location.pathname)
  const classId = useOpenTeacherClassId()
  const overviewPath = teacherOverviewPath(classId ?? undefined)
  const schedulesPath = `${ROUTES.teacherSchedules}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const studentsPath = `${ROUTES.teacherStudents}${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`
  const assignmentsPath = teacherAssignmentsPath(classId ?? undefined)
  const unread = useChatUnreadSummary(profile.data?.userId)
  const chatBadge = formatUnreadBadge(unread.data?.totalUnread ?? 0)
  const isOverview = location.pathname === ROUTES.teacherClasses
  const isStudents = location.pathname === ROUTES.teacherStudents
  const isChat = location.pathname === ROUTES.teacherChat
  const isAssignmentList = location.pathname === ROUTES.teacherAssignments
  const isDashboard = location.pathname === ROUTES.teacherDashboard

  return (
    <div className="teacher-workspace">
      <header className={`teacher-workspace__topbar${headerHidden ? ' is-scrolling-down' : ''}`}>
        <NavLink to={overviewPath} className="teacher-workspace__brand" aria-label="TuteClass Teacher Workspace">
          <img src="/assets/lam/logo-rmbg.png" alt="TuteClass" />
        </NavLink>
        <nav className="teacher-workspace__nav" aria-label="Điều hướng giáo viên">
          <TeacherTopbarItem label="Trang chủ" icon={<WorkspaceIcon name="home" />} to={overviewPath} end />
          <TeacherTopbarItem label="Lịch" icon={<WorkspaceIcon name="calendar" />} to={schedulesPath} />
          <TeacherTopbarItem label="Học viên" icon={<WorkspaceIcon name="people" />} to={studentsPath} />
          <TeacherTopbarItem label="Học phí" icon={<WorkspaceIcon name="card" />} to={teacherTuitionPath(classId ?? undefined)} />
          <TeacherTopbarItem label="Bài tập" icon={<WorkspaceIcon name="file" />} to={assignmentsPath} />
          <TeacherTopbarItem label="Tài liệu" icon={<WorkspaceIcon name="folder" />} to={ROUTES.teacherMaterials} />
          <TeacherTopbarItem label="Lộ trình" icon={<WorkspaceIcon name="route" />} to={teacherLearningPathPath(classId ?? undefined)} />
          <TeacherTopbarItem label="Trao đổi" icon={<WorkspaceIcon name="message" />} to={teacherChatPath(classId ?? undefined)} badge={chatBadge} />
        </nav>
        <div className="teacher-workspace__actions">
          <NavLink to={ROUTES.teacherCreateClass} className="teacher-workspace__create-class"><span aria-hidden="true">+</span> Tạo lớp</NavLink>
          <NotificationBell triggerIcon={<WorkspaceIcon name="bell" />} />
          <UserDropdown profile={profile.data} profilePath={ROUTES.teacherProfile} />
        </div>
      </header>
      <div className={`teacher-workspace__main${isOverview ? ' teacher-workspace__main--overview' : ''}${isStudents ? ' teacher-workspace__main--students' : ''}${isChat ? ' teacher-workspace__main--chat' : ''}${isAssignmentList ? ' teacher-workspace__main--assignment-list' : ''}${isDashboard ? ' teacher-workspace__main--dashboard' : ''}`}>
        <Outlet />
      </div>
      <AssignmentJobTracker />
    </div>
  )
}
