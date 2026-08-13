import { message } from 'antd';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { markExplicitLogout } from '../../../services/authTokenStorage';

export function useSessionControls() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isPending, setIsPending] = useState(false);
  const [messageApi, messageContextHolder] = message.useMessage();

  const roleLabel = user?.role === 'teacher' ? 'Giáo viên' : user?.role === 'student' ? 'Học sinh' : 'Quản trị viên';
  const profilePath = user?.role === 'teacher' ? '/teacher/profile' : user?.role === 'student' ? '/student/profile' : '/admin/profile';
  const notificationsPath = user?.role === 'teacher' ? '/teacher/notifications' : user?.role === 'student' ? '/student/notifications' : '/admin';
  const isProfileActive = location.pathname.includes('/profile') && !location.search.includes('tab=');
  const initials = user?.fullName ? user.fullName.split(' ').map((name) => name[0]).slice(-2).join('').toUpperCase() : 'TC';

  const signOut = async () => {
    setIsPending(true);
    markExplicitLogout();
    try {
      await logout();
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : 'Không thể đăng xuất. Vui lòng thử lại.');
    } finally {
      navigate('/', { replace: true });
      setIsPending(false);
    }
  };

  return {
    user, isPending, roleLabel, profilePath, notificationsPath, isProfileActive, initials,
    messageContextHolder, navigateTo: (target: string) => navigate(target), signOut,
  };
}
