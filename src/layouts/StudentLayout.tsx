import { Outlet } from 'react-router-dom';
import { HomeOutlined, CalendarOutlined, CheckSquareOutlined, BookOutlined, MessageOutlined } from '@ant-design/icons';
import { NotificationBell } from '../features/notifications/components/NotificationBell';
import { useNotificationBellFlow } from '../features/notifications/hooks/useNotificationBellFlow';
import { SessionControls } from '../features/auth/components/SessionControls';
import { useSessionControls } from '../features/auth/hooks/useSessionControls';
import { PublicHeader } from '../components/common/PublicHeader';

const studentLinks = [
  { to: '/student/overview', label: 'Tổng quan', icon: <HomeOutlined /> },
  { to: '/student/profile', label: 'Lịch học', icon: <CalendarOutlined /> },
  { to: '/student/profile', label: 'Bài tập', icon: <CheckSquareOutlined /> },
  { to: '/student/profile', label: 'Tài liệu', icon: <BookOutlined /> },
  { to: '/student/profile', label: 'Trao đổi', icon: <MessageOutlined /> },
];

export function StudentLayout() {
  const sessionControls = useSessionControls();
  const notificationBell = useNotificationBellFlow();
  return (
    <div className="role-shell role-shell--student">
      <PublicHeader
        links={studentLinks}
        actions={
          <>
            <NotificationBell flow={notificationBell} />
            <SessionControls auth={sessionControls} />
          </>
        }
      />
      <Outlet />
    </div>
  );
}
