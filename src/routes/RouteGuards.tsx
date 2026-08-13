import { Navigate, useLocation } from 'react-router-dom';
import { Spin } from 'antd';
import { useEffect } from 'react';
import type { PropsWithChildren } from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../features/auth/types';
import { clearExplicitLogoutMarker, hasExplicitLogoutMarker } from '../services/authTokenStorage';
import { APP_ROUTES, dashboardPath } from '../shared/constants/routes';

function AuthLoading() {
  return <div className="route-loader"><Spin size="large" /></div>;
}

export function RequireGuest({ children }: PropsWithChildren) {
  const { user, isInitializing } = useAuth();
  if (isInitializing) return <AuthLoading />;
  return user ? <Navigate to={dashboardPath(user.role)} replace /> : children;
}

export function RequireRole({ role, children }: PropsWithChildren<{ role: UserRole }>) {
  const { user, isInitializing } = useAuth();
  const location = useLocation();
  const isExplicitLogout = !user && hasExplicitLogoutMarker();

  useEffect(() => {
    if (isExplicitLogout && !isInitializing) clearExplicitLogoutMarker();
  }, [isExplicitLogout, isInitializing]);

  if (isInitializing) return <AuthLoading />;
  if (!user) {
    if (isExplicitLogout) return <Navigate to={APP_ROUTES.home} replace />;
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={`${APP_ROUTES.login}?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }
  if (user.role !== role) return <Navigate to={APP_ROUTES.forbidden} replace />;
  return children;
}
