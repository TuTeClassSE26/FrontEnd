import { Outlet } from 'react-router-dom';
import { HomeOutlined, CalendarOutlined, FormOutlined, FolderOutlined, MessageOutlined } from '@ant-design/icons';
import { NotificationBell } from '../../features/notifications/components/NotificationBell';
import { SessionControls } from '../../features/auth/components/SessionControls';
import { PublicHeader } from '../../shared/components/navigation/PublicHeader';

const studentLinks = [
  { to: '/student/overview', label: 'Tổng quan', icon: <HomeOutlined /> },
  { to: '/student/schedule', label: 'Lịch học', icon: <CalendarOutlined /> },
  { to: '/student/assignments', label: 'Bài tập', icon: <FormOutlined /> },
  { to: '/student/resources', label: 'Tài liệu', icon: <FolderOutlined /> },
  { to: '/student/discussion', label: 'Trao đổi', icon: <MessageOutlined /> },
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
