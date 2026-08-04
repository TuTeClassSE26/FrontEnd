import { Navigate, useLocation } from 'react-router-dom';
import { Spin } from 'antd';
import type { PropsWithChildren } from 'react';
import { useAuth } from '../providers/AuthProvider';
import type { UserRole } from '../../features/auth/types';

function AuthLoading() {
  return <div className="route-loader"><Spin size="large" /></div>;
}

function dashboardPath(role: UserRole) {
  if (role === 'teacher') return '/teacher/overview';
  if (role === 'student') return '/student/overview';
  return '/admin';
}

export function RequireGuest({ children }: PropsWithChildren) {
  const { user, isInitializing } = useAuth();
  if (isInitializing) return <AuthLoading />;
  return user ? <Navigate to={dashboardPath(user.role)} replace /> : children;
}

export function RequireRole({ role, children }: PropsWithChildren<{ role: UserRole }>) {
  const { user, isInitializing } = useAuth();
  const location = useLocation();
  if (isInitializing) return <AuthLoading />;
  if (!user) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }
  if (user.role !== role) return <Navigate to="/forbidden" replace />;
  return children;
}

export { dashboardPath };
