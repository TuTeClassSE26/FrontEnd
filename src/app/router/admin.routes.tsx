import type { RouteObject } from 'react-router-dom'
import { AdminBillingPage, AdminClassesPage, AdminOverviewPage, AdminSubjectsPage, AdminUsersPage } from '@/app/router/lazy.pages'
import { RoleGuard } from '@/shared/auth/RoleGuard'
import { ROLES } from '@/shared/constants/roles'
import { AdminLayout } from '@/shared/layouts/AdminLayout/AdminLayout'

export const adminRoutes: RouteObject[] = [
  {
    element: (
      <RoleGuard allowedRoles={[ROLES.admin]}>
        <AdminLayout />
      </RoleGuard>
    ),
    children: [
      { path: '/admin', element: <AdminOverviewPage /> },
      { path: '/admin/users', element: <AdminUsersPage /> },
      { path: '/admin/classes', element: <AdminClassesPage /> },
      { path: '/admin/subjects', element: <AdminSubjectsPage /> },
      { path: '/admin/billing', element: <AdminBillingPage /> },
    ],
  },
]
