import { BarChartOutlined, CreditCardOutlined, DesktopOutlined, FolderOutlined, LockOutlined, LogoutOutlined, UserOutlined } from '@ant-design/icons'
import { Dropdown } from 'antd'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { resolveAvatarUrl } from '@/shared/utils/avatar'
import { useSessionControls } from '@/features/auth'
import type { UserProfile } from '@/features/profile'
import { ROUTES } from '@/shared/constants/routes'
import './user-dropdown.css'

export function UserDropdown({ profile, profilePath }: { profile?: UserProfile; profilePath: string }) {
  const [open, setOpen] = useState(false)
  // The header never remounts: remember WHICH url failed, so a new or reloaded avatar is tried again.
  const [failedAvatarSrc, setFailedAvatarSrc] = useState<string | null>(null)
  const controls = useSessionControls()
  const location = useLocation()
  if (!profile) return <div className="workspace-user-skeleton" />
  const initials = profile.fullName.split(' ').slice(-2).map((part) => part[0]).join('').toUpperCase()
  const selected = location.pathname === ROUTES.studentMaterials
    ? 'student-materials'
    : location.pathname === ROUTES.teacherMaterials
      ? 'materials'
      : location.pathname === ROUTES.teacherSubscriptions
    ? 'subscriptions'
    : location.pathname === ROUTES.teacherDashboard
      ? 'teacher-dashboard'
      : location.pathname === ROUTES.studentDashboard
        ? 'dashboard'
        : new URLSearchParams(location.search).get('tab') || 'profile'
  const items = [
    { key: 'profile', icon: <UserOutlined />, label: 'Hồ sơ của tôi', onClick: () => controls.navigateTo(profilePath) },
    { key: 'password', icon: <LockOutlined />, label: 'Đổi mật khẩu', onClick: () => controls.navigateTo(`${profilePath}?tab=password`) },
    { key: 'sessions', icon: <DesktopOutlined />, label: 'Phiên đăng nhập', onClick: () => controls.navigateTo(`${profilePath}?tab=sessions`) },
    ...(profile.roleName === 'Student'
      ? [
          { key: 'student-materials', icon: <FolderOutlined />, label: 'Kho tài liệu', onClick: () => controls.navigateTo(ROUTES.studentMaterials) },
          { key: 'dashboard', icon: <BarChartOutlined />, label: 'Thống kê học tập', onClick: () => controls.navigateTo(ROUTES.studentDashboard) },
        ]
      : []),
    ...(profile.roleName === 'Teacher'
      ? [
          { key: 'subscriptions', icon: <CreditCardOutlined />, label: 'Gói dịch vụ', onClick: () => controls.navigateTo(ROUTES.teacherSubscriptions) },
          { key: 'materials', icon: <FolderOutlined />, label: 'Kho tài liệu', onClick: () => controls.navigateTo(ROUTES.teacherMaterials) },
          { key: 'teacher-dashboard', icon: <BarChartOutlined />, label: 'Dashboard', onClick: () => controls.navigateTo(ROUTES.teacherDashboard) },
        ]
      : []),
    { type: 'divider' as const },
    { key: 'logout', icon: <LogoutOutlined />, danger: true, disabled: controls.isPending, label: controls.isPending ? 'Đang đăng xuất...' : 'Đăng xuất', onClick: () => void controls.signOut() },
  ]
  const avatarSrc = resolveAvatarUrl(profile.avatarUrl)
  const showPhoto = Boolean(avatarSrc) && avatarSrc !== failedAvatarSrc

  return <Dropdown menu={{ items, selectedKeys: [selected] }} trigger={['click']} placement="bottomRight" overlayClassName="workspace-user-menu" open={open} onOpenChange={setOpen}><button type="button" className="workspace-user" aria-label={`Tài khoản ${profile.fullName}`} aria-expanded={open} aria-haspopup="menu" title={profile.fullName}><span className="workspace-avatar">{showPhoto ? <img key={avatarSrc} src={avatarSrc!} alt="" referrerPolicy="no-referrer" onError={() => setFailedAvatarSrc(avatarSrc)} /> : initials}</span></button></Dropdown>
}
