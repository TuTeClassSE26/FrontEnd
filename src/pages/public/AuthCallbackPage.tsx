import { Button, Spin } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { dashboardPath } from '../../app/guards/RouteGuards';
import { useAuth } from '../../app/providers/AuthProvider';
import { GoogleMark } from '../../features/auth/components/GoogleAuthButton';
import {
  clearPendingGoogleOAuthRequest,
  completeMockGoogleLogin,
  getPendingGoogleOAuthRequest,
  isMockAuthMode,
  isSafeReturnTo,
  oauthBackPath,
  startGoogleAuth,
} from '../../features/auth/services/authApi';

type CallbackStage = 'loading' | 'success' | 'error';

export function AuthCallbackPage() {
  const [params] = useSearchParams();
  const { refreshSession } = useAuth();
  const navigate = useNavigate();
  const requestRef = useRef(getPendingGoogleOAuthRequest());
  const completionRef = useRef<Promise<string> | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [stage, setStage] = useState<CallbackStage>('loading');
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;

    const finish = async (): Promise<string> => {
      try {
        if (!isMockAuthMode()) {
          throw new Error('Route callback chỉ được sử dụng trong Google OAuth mock.');
        }
        const providerError = params.get('error_description') ?? params.get('error');
        if (providerError) {
          throw new Error(providerError === 'access_denied'
            ? 'Bạn đã hủy quyền truy cập Google.'
            : providerError);
        }

        const accountId = params.get('mockAccountId');
        if (!requestRef.current) {
          throw new Error('State Google OAuth mock bị thiếu hoặc không hợp lệ.');
        }
        if (!accountId) {
          throw new Error('Chưa có tài khoản Google mock được chọn.');
        }
        await completeMockGoogleLogin(accountId, requestRef.current);

        const user = await refreshSession();
        if (!user) {
          throw new Error('Không thể tạo phiên đăng nhập từ Google.');
        }

        const requestedPath = requestRef.current?.returnTo;
        const target = isSafeReturnTo(requestedPath) ? requestedPath : dashboardPath(user.role);
        clearPendingGoogleOAuthRequest();
        return target;
      } catch (reason) {
        clearPendingGoogleOAuthRequest();
        throw reason;
      }
    };

    completionRef.current ??= finish();
    void completionRef.current
      .then((target) => {
        if (!active) return;
        setStage('success');
        timerRef.current = window.setTimeout(() => navigate(target, { replace: true }), 550);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : 'Google OAuth thất bại.');
        setStage('error');
      });

    return () => {
      active = false;
      if (timerRef.current !== undefined) window.clearTimeout(timerRef.current);
    };
  }, [navigate, params, refreshSession]);

  const retry = () => {
    const request = requestRef.current;
    if (!request) {
      navigate('/login', { replace: true });
      return;
    }
    try {
      startGoogleAuth({
        intent: request.intent,
        role: request.role,
        termsAccepted: request.termsAccepted,
        returnTo: request.returnTo,
      });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể thử lại Google OAuth.');
    }
  };

  const goBack = () => {
    clearPendingGoogleOAuthRequest();
    navigate(oauthBackPath(requestRef.current), { replace: true });
  };

  return (
    <main className="oauth-page">
      <section className={`oauth-shell oauth-shell--compact oauth-callback oauth-callback--${stage}`}>
        <div className="oauth-brand-mark"><GoogleMark /></div>
        {stage === 'loading' && (
          <>
            <Spin size="large" />
            <h1>Đang hoàn tất xác thực</h1>
            <p>TuteClass đang kiểm tra phản hồi và khởi tạo phiên đăng nhập an toàn.</p>
          </>
        )}
        {stage === 'success' && (
          <>
            <span className="oauth-status-icon oauth-status-icon--success">✓</span>
            <h1>Xác thực thành công</h1>
            <p>Phiên đăng nhập đã sẵn sàng. Bạn đang được chuyển tới workspace.</p>
          </>
        )}
        {stage === 'error' && (
          <>
            <span className="oauth-status-icon oauth-status-icon--error">!</span>
            <h1>Xác thực Google thất bại</h1>
            <p>{error}</p>
            <div className="oauth-actions oauth-actions--center">
              <Button onClick={goBack}>Quay lại</Button>
              <Button type="primary" className="auth-btn-submit" onClick={retry}>Thử lại</Button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
