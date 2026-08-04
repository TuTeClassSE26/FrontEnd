import { NavLink, Outlet } from 'react-router-dom';
import { NotificationBell } from '../../features/notifications/components/NotificationBell';
import { SessionControls } from '../../features/auth/components/SessionControls';

const teacherLinks = [
  { to: '/teacher/overview', label: 'Tong quan' },
  { to: '/teacher/calendar', label: 'Lich day' },
  { to: '/teacher/students', label: 'Hoc vien' },
  { to: '/teacher/homework', label: 'Bai tap' },
  { to: '/teacher/materials', label: 'Tai lieu' },
  { to: '/teacher/messages', label: 'Trao doi' },
  { to: '/teacher/tuition', label: 'Hoc phi' },
  { to: '/teacher/notifications', label: 'Thong bao' },
];

export function TeacherLayout() {
  return (
    <div className="role-shell role-shell--teacher">
      <header className="role-topbar">
        <div>
          <span className="brand-mark">T</span>
          <strong>Teacher Workspace</strong>
        </div>
        <nav className="role-nav" aria-label="Teacher navigation">
          {teacherLinks.map((link) => (
            <NavLink key={link.to} to={link.to}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="role-topbar__actions"><NotificationBell /><SessionControls /></div>
      </header>
      <Outlet />
    </div>
  );
}
