import { Dropdown, message } from 'antd';
import {
  BellOutlined,
  DesktopOutlined,
  DownOutlined,
  LockOutlined,
  LogoutOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../../../app/providers/AuthProvider';

export function SessionControls() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isPending, setIsPending] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  if (!user) return null;

  const roleLabel =
    user.role === 'teacher' ? 'Giáo viên' : user.role === 'student' ? 'Học sinh' : 'Quản trị viên';

  const profilePath =
    user.role === 'teacher' ? '/teacher/profile' : user.role === 'student' ? '/student/profile' : '/admin/profile';

  const notificationsPath =
    user.role === 'teacher'
      ? '/teacher/notifications'
      : user.role === 'student'
        ? '/student/notifications'
        : '/admin';

  const isProfileActive = location.pathname.includes('/profile') && !location.search.includes('tab=');

  const initials = user.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .slice(-2)
        .join('')
        .toUpperCase()
    : 'TC';

  const signOut = async () => {
    setIsPending(true);
    try {
      await logout();
      navigate('/', { replace: true });
    } catch (error) {
      messageApi.error(
        error instanceof Error ? error.message : 'Không thể đăng xuất. Vui lòng thử lại.',
      );
    } finally {
      setIsPending(false);
    }
  };

  const menuItems = [
    {
      key: 'profile',
      label: (
        <div
          className={`user-menu-item ${isProfileActive ? 'user-menu-item--active' : ''}`}
          onClick={() => navigate(profilePath)}
        >
          <UserOutlined className="user-menu-icon" />
          <span>Hồ sơ của tôi</span>
        </div>
      ),
    },
    {
      key: 'password',
      label: (
        <div className="user-menu-item" onClick={() => navigate(`${profilePath}?tab=password`)}>
          <LockOutlined className="user-menu-icon" />
          <span>Đổi mật khẩu</span>
        </div>
      ),
    },
    {
      key: 'sessions',
      label: (
        <div className="user-menu-item" onClick={() => navigate(`${profilePath}?tab=sessions`)}>
          <DesktopOutlined className="user-menu-icon" />
          <span>Phiên đăng nhập</span>
        </div>
      ),
    },
    {
      key: 'notifications',
      label: (
        <div className="user-menu-item" onClick={() => navigate(notificationsPath)}>
          <BellOutlined className="user-menu-icon" />
          <span>Thông báo</span>
        </div>
      ),
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      label: (
        <div className="user-menu-item user-menu-item--logout" onClick={() => void signOut()}>
          <LogoutOutlined className="user-menu-icon" />
          <span>{isPending ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
        </div>
      ),
    },
  ];

  return (
    <div className="session-controls-wrap">
      {contextHolder}
      <div className="header-v-divider" />
      <Dropdown
        menu={{ items: menuItems }}
        trigger={['click']}
        placement="bottomRight"
        overlayClassName="user-menu-dropdown-overlay"
      >
        <div className="user-header-trigger" role="button" tabIndex={0}>
          <div className="user-header-avatar">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.fullName} />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <div className="user-header-info">
            <span className="user-header-name">{user.fullName}</span>
            <span className="user-header-role">{roleLabel}</span>
          </div>
          <DownOutlined className="user-header-chevron" />
        </div>
      </Dropdown>
    </div>
  );
}
