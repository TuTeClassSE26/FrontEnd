import {
  BookOutlined,
  CreditCardOutlined,
  DashboardOutlined,
  LogoutOutlined,
  ReadOutlined,
  SafetyCertificateFilled,
  UserOutlined,
} from '@ant-design/icons'
import { Avatar, Breadcrumb, Dropdown, Layout, Menu, Tag, Typography } from 'antd'
import type { MenuProps } from 'antd'
import { useState, type ReactNode } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { useSessionControls } from '@/features/auth'
import { useProfileDetails } from '@/features/profile'
import { ROUTES } from '@/shared/constants/routes'
import { resolveAvatarUrl } from '@/shared/utils/avatar'
import './AdminLayout.css'

const LOGO_SRC = '/assets/lam/logo-rmbg.png'

interface AdminSection { key: string; label: string; icon: ReactNode; group: string }

const SECTIONS: AdminSection[] = [
  { key: ROUTES.adminOverview, label: 'Tổng quan', icon: <DashboardOutlined />, group: 'Tổng quan' },
  { key: ROUTES.adminUsers, label: 'Người dùng', icon: <UserOutlined />, group: 'Quản lý' },
  { key: ROUTES.adminClasses, label: 'Lớp học', icon: <BookOutlined />, group: 'Quản lý' },
  { key: ROUTES.adminSubjects, label: 'Môn học', icon: <ReadOutlined />, group: 'Quản lý' },
  { key: ROUTES.adminBilling, label: 'Gói đăng ký & AI', icon: <CreditCardOutlined />, group: 'Doanh thu & dịch vụ' },
]

const GROUPS = [...new Set(SECTIONS.map((section) => section.group))]

const menuItems: MenuProps['items'] = GROUPS.map((group) => ({
  type: 'group' as const,
  key: group,
  label: group,
  children: SECTIONS.filter((section) => section.group === group).map((section) => ({
    key: section.key,
    icon: section.icon,
    label: <Link to={section.key}>{section.label}</Link>,
  })),
}))

/** The section the current URL belongs to (the overview route is a prefix of all others, so match longest first). */
export function sectionOf(pathname: string): AdminSection {
  return [...SECTIONS]
    .sort((a, b) => b.key.length - a.key.length)
    .find((section) => pathname === section.key || pathname.startsWith(`${section.key}/`)) ?? SECTIONS[0]
}

const initialsOf = (name: string) => name.split(' ').filter(Boolean).slice(-2).map((part) => part[0]).join('').toUpperCase()

function AdminAccount() {
  const profile = useProfileDetails().data
  const controls = useSessionControls()
  const name = profile?.fullName ?? 'Quản trị viên'
  const email = profile?.email ?? ''
  const avatar = resolveAvatarUrl(profile?.avatarUrl)

  const items: MenuProps['items'] = [
    {
      key: 'identity',
      disabled: true,
      label: (
        <div className="admin-account__identity">
          <strong>{name}</strong>
          <span>{email}</span>
        </div>
      ),
    },
    { type: 'divider' },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      danger: true,
      disabled: controls.isPending,
      label: controls.isPending ? 'Đang đăng xuất...' : 'Đăng xuất',
      onClick: () => void controls.signOut(),
    },
  ]

  return (
    <Dropdown menu={{ items }} trigger={['click']} placement="bottomRight">
      <button type="button" className="admin-account" aria-label={`Tài khoản quản trị ${name}`} aria-haspopup="menu">
        <Avatar size={34} src={avatar ?? undefined} className="admin-account__avatar">{initialsOf(name) || 'AD'}</Avatar>
        <span className="admin-account__text">
          <b>{name}</b>
          <small>Quản trị viên</small>
        </span>
      </button>
    </Dropdown>
  )
}

export function AdminLayout() {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const current = sectionOf(location.pathname)

  return (
    <Layout className="admin-shell">
      <Layout.Sider
        className="admin-sider"
        width={256}
        collapsedWidth={72}
        breakpoint="lg"
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="light"
      >
        <Link to={ROUTES.adminOverview} className="admin-brand" aria-label="TuteClass Admin">
          {collapsed ? (
            <SafetyCertificateFilled className="admin-brand__mark" />
          ) : (
            <>
              <img src={LOGO_SRC} alt="TuteClass" />
              <span className="admin-brand__badge">ADMIN</span>
            </>
          )}
        </Link>
        <Menu mode="inline" selectedKeys={[current.key]} items={menuItems} className="admin-menu" />
      </Layout.Sider>
      <Layout>
        <Layout.Header className="admin-header">
          <Breadcrumb
            items={[
              { title: <span className="admin-header__root"><SafetyCertificateFilled /> TuteClass Admin</span> },
              { title: current.group === current.label ? undefined : current.group },
              { title: <Typography.Text strong>{current.label}</Typography.Text> },
            ].filter((item) => item.title)}
          />
          <div className="admin-header__right">
            <Tag color="orange" className="admin-header__scope">Khu vực quản trị</Tag>
            <AdminAccount />
          </div>
        </Layout.Header>
        <Layout.Content className="admin-content">
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  )
}
