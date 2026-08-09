import { Outlet } from 'react-router-dom';
import { HomeOutlined, CalendarOutlined, CheckSquareOutlined, BookOutlined, MessageOutlined } from '@ant-design/icons';
import { NotificationBell } from '../../features/notifications/components/NotificationBell';
import { SessionControls } from '../../features/auth/components/SessionControls';
import { PublicHeader } from '../../shared/components/navigation/PublicHeader';

const studentLinks = [
  { to: '/student/profile', label: 'Tổng quan', icon: <HomeOutlined /> },
  { to: '/student/profile', label: 'Lịch học', icon: <CalendarOutlined /> },
  { to: '/student/profile', label: 'Bài tập', icon: <CheckSquareOutlined /> },
  { to: '/student/profile', label: 'Tài liệu', icon: <BookOutlined /> },
  { to: '/student/profile', label: 'Trao đổi', icon: <MessageOutlined /> },
];

export function StudentLayout() {
  return (
    <div className="role-shell role-shell--student">
      <PublicHeader
        links={studentLinks}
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
