import { Link, Outlet } from 'react-router-dom';
import { HomeOutlined, CalendarOutlined, CheckSquareOutlined, BookOutlined, MessageOutlined, PlusOutlined } from '@ant-design/icons';
import { NotificationBell } from '../features/notifications/components/NotificationBell';
import { useNotificationBellFlow } from '../features/notifications/hooks/useNotificationBellFlow';
import { SessionControls } from '../features/auth/components/SessionControls';
import { useSessionControls } from '../features/auth/hooks/useSessionControls';
import { PublicHeader } from '../components/common/PublicHeader';

const teacherLinks = [
  { to: '/teacher/profile', label: 'Tổng quan', icon: <HomeOutlined /> },
  { to: '/teacher/profile', label: 'Lịch học', icon: <CalendarOutlined /> },
  { to: '/teacher/profile', label: 'Bài tập', icon: <CheckSquareOutlined /> },
  { to: '/teacher/profile', label: 'Tài liệu', icon: <BookOutlined /> },
  { to: '/teacher/profile', label: 'Trao đổi', icon: <MessageOutlined /> },
];

export function TeacherLayout() {
  const sessionControls = useSessionControls();
  const notificationBell = useNotificationBellFlow();
  return (
    <div className="role-shell role-shell--teacher">
      <PublicHeader
        links={teacherLinks}
        actions={
          <>
            <Link className="teacher-create-class-cta" to="/teacher/classes/new">
              <PlusOutlined /> <span>Tạo lớp</span>
            </Link>
            <NotificationBell flow={notificationBell} />
            <SessionControls auth={sessionControls} />
          </>
        }
      />
      <Outlet />
    </div>
  );
}
