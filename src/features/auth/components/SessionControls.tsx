import { Dropdown } from 'antd';
import {
  BellOutlined,
  DesktopOutlined,
  DownOutlined,
  LockOutlined,
  LogoutOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { SessionControlsController } from '../types/controllers/session.controllers';

export function SessionControls({ auth }: { auth: SessionControlsController }) {
  const {
    user, isPending, roleLabel, profilePath, notificationsPath, isProfileActive,
    initials, messageContextHolder, navigateTo, signOut,
  } = auth;

  if (!user) return null;

  const menuItems = [
    {
      key: 'profile',
      label: (
        <div className={`user-menu-item ${isProfileActive ? 'user-menu-item--active' : ''}`} onClick={() => navigateTo(profilePath)}>
          <UserOutlined className="user-menu-icon" />
          <span>Hồ sơ của tôi</span>
        </div>
      ),
    },
    {
      key: 'password',
      label: (
        <div className="user-menu-item" onClick={() => navigateTo(`${profilePath}?tab=password`)}>
          <LockOutlined className="user-menu-icon" />
          <span>Đổi mật khẩu</span>
        </div>
      ),
    },
    {
      key: 'sessions',
      label: (
        <div className="user-menu-item" onClick={() => navigateTo(`${profilePath}?tab=sessions`)}>
          <DesktopOutlined className="user-menu-icon" />
          <span>Phiên đăng nhập</span>
        </div>
      ),
    },
    {
      key: 'notifications',
      label: (
        <div className="user-menu-item" onClick={() => navigateTo(notificationsPath)}>
          <BellOutlined className="user-menu-icon" />
          <span>Thông báo</span>
        </div>
      ),
    },
    { type: 'divider' as const },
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
      {messageContextHolder}
      <div className="header-v-divider" />
      <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight" overlayClassName="user-menu-dropdown-overlay">
        <div className="user-header-trigger" role="button" tabIndex={0}>
          <div className="user-header-avatar">
            {user.avatarUrl ? <img src={user.avatarUrl} alt={user.fullName} /> : <span>{initials}</span>}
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
