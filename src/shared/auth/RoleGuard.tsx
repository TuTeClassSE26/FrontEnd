import type { PropsWithChildren } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { getCurrentRoles } from '@/shared/auth/authClaims'
import { useSessionStatus } from '@/shared/auth/useSessionStatus'
import type { AppRole } from '@/shared/constants/roles'
import { ROUTES } from '@/shared/constants/routes'

interface RoleGuardProps extends PropsWithChildren {
  allowedRoles: AppRole[]
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const location = useLocation()
  const { status, retry } = useSessionStatus()

  if (status === 'refreshing') return <div role="status">Đang khôi phục phiên đăng nhập…</div>
  if (status === 'retry') return <div role="alert">Chưa kết nối được để làm mới phiên. <button type="button" onClick={retry}>Thử lại</button></div>
  if (status === 'unauthenticated') {
    return <Navigate to={ROUTES.login} replace state={{ from: location }} />
  }

  const hasRole = getCurrentRoles().some((role) => allowedRoles.includes(role))
  return hasRole ? children : <Navigate to="/forbidden" replace />
}
