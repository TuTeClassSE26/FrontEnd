import { BookOutlined, CreditCardOutlined, ReadOutlined, DashboardOutlined, UserOutlined } from '@ant-design/icons'
import { AppLayout } from '@/shared/layouts/AppLayout'
import { ROUTES } from '@/shared/constants/routes'

const adminMenu = [
  { key: ROUTES.adminOverview, icon: <DashboardOutlined />, label: 'Tổng quan' },
  { key: ROUTES.adminUsers, icon: <UserOutlined />, label: 'Người dùng' },
  { key: ROUTES.adminClasses, icon: <BookOutlined />, label: 'Lớp học' },
  { key: ROUTES.adminSubjects, icon: <ReadOutlined />, label: 'Môn học' },
  { key: ROUTES.adminBilling, icon: <CreditCardOutlined />, label: 'Gói đăng ký & AI' },
]

export function AdminLayout() {
  return <AppLayout menuItems={adminMenu} homePath={ROUTES.adminOverview} roleLabel="Quản trị viên" />
}
