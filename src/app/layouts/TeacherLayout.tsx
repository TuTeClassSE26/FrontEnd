import { Outlet } from 'react-router-dom';
import { HomeOutlined, CalendarOutlined, FormOutlined, FolderOutlined, MessageOutlined } from '@ant-design/icons';
import { NotificationBell } from '../../features/notifications/components/NotificationBell';
import { SessionControls } from '../../features/auth/components/SessionControls';
import { PublicHeader } from '../../shared/components/navigation/PublicHeader';

const teacherLinks = [
  { to: '/teacher/overview', label: 'Tổng quan', icon: <HomeOutlined /> },
  { to: '/teacher/calendar', label: 'Lịch dạy', icon: <CalendarOutlined /> },
  { to: '/teacher/homework', label: 'Bài tập', icon: <FormOutlined /> },
  { to: '/teacher/materials', label: 'Tài liệu', icon: <FolderOutlined /> },
  { to: '/teacher/messages', label: 'Trao đổi', icon: <MessageOutlined /> },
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
