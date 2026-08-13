import type { ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { NotificationBell } from '../features/notifications/components/NotificationBell';
import { useNotificationBellFlow } from '../features/notifications/hooks/useNotificationBellFlow';
import { SessionControls } from '../features/auth/components/SessionControls';
import { useSessionControls } from '../features/auth/hooks/useSessionControls';
import { TeacherWorkspaceDock } from './teacher/TeacherWorkspaceDock';
import { TeacherWorkspaceIcon } from './teacher/TeacherWorkspaceIcon';
import { teacherOverviewPath } from '../shared/constants/routes';
import './teacher/teacherWorkspace.css';

interface TeacherTopbarItemProps {
  label: string;
  icon: ReactNode;
  to?: string;
}

function TeacherTopbarItem({ label, icon, to }: TeacherTopbarItemProps) {
  if (!to) return <button type="button" className="teacher-workspace__nav-link" disabled title="Đang phát triển">{icon}<span>{label}</span></button>;
  return <NavLink to={to} className={({ isActive }) => `teacher-workspace__nav-link${isActive ? ' is-active' : ''}`}>{icon}<span>{label}</span></NavLink>;
}

export function TeacherLayout() {
  const sessionControls = useSessionControls();
  const notificationBell = useNotificationBellFlow();
  const location = useLocation();
  const isTeacherOverview = location.pathname === '/teacher/overview';
  const isTeacherStudents = location.pathname === '/teacher/students';
  const classId = new URLSearchParams(location.search).get('classId');
  const overviewPath = teacherOverviewPath(classId ?? undefined);
  const studentsPath = `/teacher/students${classId ? `?classId=${encodeURIComponent(classId)}` : ''}`;

  return (
    <div className="teacher-workspace">
      <header className="teacher-workspace__topbar">
        <NavLink to={overviewPath} className="teacher-workspace__brand" aria-label="TuteClass Teacher Workspace">
          <img src="/assets/lam/logo-rmbg.png" alt="TuteClass" />
        </NavLink>
        <nav className="teacher-workspace__nav" aria-label="Điều hướng giáo viên">
          <TeacherTopbarItem label="Trang chủ" icon={<TeacherWorkspaceIcon name="home" />} to={overviewPath} />
          <TeacherTopbarItem label="Lịch" icon={<TeacherWorkspaceIcon name="calendar" />} />
          <TeacherTopbarItem label="Học viên" icon={<TeacherWorkspaceIcon name="people" />} to={studentsPath} />
          <TeacherTopbarItem label="Bài tập" icon={<TeacherWorkspaceIcon name="file" />} />
          <TeacherTopbarItem label="Báo cáo" icon={<TeacherWorkspaceIcon name="chart" />} />
        </nav>
        <label className="teacher-workspace__search">
          <TeacherWorkspaceIcon name="search" />
          <input disabled aria-label="Tìm kiếm lớp, học sinh, bài tập" placeholder="Tìm kiếm lớp, học sinh, bài tập..." />
        </label>
        <div className="teacher-workspace__actions">
          <NavLink to="/teacher/classes/new" className="teacher-workspace__create-class">
            <span aria-hidden="true">+</span> Tạo lớp
          </NavLink>
          <NotificationBell flow={notificationBell} triggerIcon={<TeacherWorkspaceIcon name="bell" />} />
          <SessionControls auth={sessionControls} />
        </div>
      </header>
      <div className={`teacher-workspace__main${isTeacherOverview ? ' teacher-workspace__main--overview' : ''}${isTeacherStudents ? ' teacher-workspace__main--students' : ''}`}>
        <Outlet />
      </div>
      <TeacherWorkspaceDock />
    </div>
  );
}
