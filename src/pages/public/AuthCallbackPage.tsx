import { Result, Spin } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { dashboardPath } from '../../app/guards/RouteGuards';
import { useAuth } from '../../app/providers/AuthProvider';
import { completeMockGoogleLogin, isMockAuthMode } from '../../features/auth/services/authApi';
import type { UserRole } from '../../features/auth/types';

export function AuthCallbackPage() {
  const [params] = useSearchParams();
  const { refreshSession } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string>();

  useEffect(() => {
    const finish = async () => {
      try {
        const mockRole = params.get('mockRole');
        if (isMockAuthMode() && (mockRole === 'teacher' || mockRole === 'student' || mockRole === 'admin')) {
          const user = await completeMockGoogleLogin(mockRole as UserRole);
          await refreshSession();
          navigate(dashboardPath(user.role), { replace: true });
          return;
        }
        const user = await refreshSession();
        if (!user) throw new Error('Không thể xác thực tài khoản Google.');
        navigate(dashboardPath(user.role), { replace: true });
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Google OAuth thất bại.');
      }
    };
    void finish();
  }, [navigate, params, refreshSession]);

  if (error) return <Result status="error" title="Xác thực Google thất bại" subTitle={error} extra={<a href="/login">Quay lại đăng nhập</a>} />;
  return <div className="route-loader"><Spin size="large" tip="Đang hoàn tất đăng nhập..." /></div>;
}
