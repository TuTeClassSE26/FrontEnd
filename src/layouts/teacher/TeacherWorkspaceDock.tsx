import { DownOutlined } from '@ant-design/icons';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { TeacherWorkspaceIcon } from './TeacherWorkspaceIcon';

interface DockItemProps {
  label: string;
  icon: ReactNode;
  to?: string;
}

function DockItem({ label, icon, to }: DockItemProps) {
  if (!to) {
    return <button type="button" className="teacher-workspace-dock__item" disabled title="Đang phát triển">{icon}<span>{label}</span></button>;
  }
  return <NavLink to={to} className={({ isActive }) => `teacher-workspace-dock__item${isActive ? ' is-active' : ''}`} title={label}>{icon}<span>{label}</span></NavLink>;
}

export function TeacherWorkspaceDock() {
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    setIsCollapsed(window.localStorage.getItem('teacherDockCollapsed') === 'true');
  }, []);

  const toggleDock = () => {
    setIsCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem('teacherDockCollapsed', String(next));
      return next;
    });
  };

  return (
    <div className={`teacher-workspace-dock${isCollapsed ? ' is-collapsed' : ''}`}>
      <div className="teacher-workspace-dock__cradle" aria-hidden="true" />
      <nav className="teacher-workspace-dock__nav" aria-label="Điều hướng nhanh giáo viên">
        <DockItem label="Tổng quan" icon={<TeacherWorkspaceIcon name="grid" />} to="/teacher/overview" />
        <DockItem label="Lịch dạy" icon={<TeacherWorkspaceIcon name="calendar" />} />
        <DockItem label="Học viên" icon={<TeacherWorkspaceIcon name="people" />} to="/teacher/students" />
        <DockItem label="Học phí" icon={<TeacherWorkspaceIcon name="card" />} to="/teacher/tuition" />
        <DockItem label="Bài tập" icon={<TeacherWorkspaceIcon name="file" />} />
        <DockItem label="Tài liệu" icon={<TeacherWorkspaceIcon name="book" />} />
        <DockItem label="Trao đổi" icon={<TeacherWorkspaceIcon name="message" />} />
        <DockItem label="Trợ lý AI" icon={<TeacherWorkspaceIcon name="sparkles" />} />
      </nav>
      <button type="button" className="teacher-workspace-dock__toggle" onClick={toggleDock} aria-label={isCollapsed ? 'Mở thanh điều hướng nhanh' : 'Thu gọn thanh điều hướng nhanh'} title={isCollapsed ? 'Mở thanh điều hướng' : 'Thu gọn thanh điều hướng'}>
        <DownOutlined />
      </button>
    </div>
  );
}
