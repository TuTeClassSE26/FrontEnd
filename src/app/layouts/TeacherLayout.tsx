import { Outlet } from 'react-router-dom';
import { HomeOutlined, CalendarOutlined, CheckSquareOutlined, BookOutlined, MessageOutlined } from '@ant-design/icons';
import { NotificationBell } from '../../features/notifications/components/NotificationBell';
import { SessionControls } from '../../features/auth/components/SessionControls';
import { PublicHeader } from '../../shared/components/navigation/PublicHeader';

const teacherLinks = [
  { to: '/teacher/profile', label: 'Tổng quan', icon: <HomeOutlined /> },
  { to: '/teacher/profile', label: 'Lịch học', icon: <CalendarOutlined /> },
  { to: '/teacher/profile', label: 'Bài tập', icon: <CheckSquareOutlined /> },
  { to: '/teacher/profile', label: 'Tài liệu', icon: <BookOutlined /> },
  { to: '/teacher/profile', label: 'Trao đổi', icon: <MessageOutlined /> },
];

export function TeacherLayout() {
  return (
    <div className="role-shell role-shell--teacher">
      <PublicHeader
        links={teacherLinks}
        actions={
          <>
            <NotificationBell />
            <SessionControls />
          </>
        }
      />
      <Outlet />
    </div>
  );
}
