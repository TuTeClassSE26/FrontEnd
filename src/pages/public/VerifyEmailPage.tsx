import { Button, Spin } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { verifyEmail } from '../../features/auth/services/authApi';
import { AuthApiError } from '../../features/auth/types';
import type { AuthErrorCode } from '../../features/auth/types';

type VerificationStage = 'loading' | 'success' | 'error';

export function VerifyEmailPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const tokenRef = useRef(new URLSearchParams(location.search).get('token') ?? '');
  const completionRef = useRef<Promise<string> | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  const [stage, setStage] = useState<VerificationStage>('loading');
  const [error, setError] = useState<string>();
  const [errorCode, setErrorCode] = useState<AuthErrorCode>('UNKNOWN');

  useEffect(() => {
    if (location.search) navigate(location.pathname, { replace: true });
  }, [location.pathname, location.search, navigate]);

  useEffect(() => {
    let active = true;

    const complete = async () => {
      await verifyEmail({ token: tokenRef.current });
      return '/login';
    };

    completionRef.current ??= complete();
    void completionRef.current
      .then((target) => {
        if (!active) return;
        setStage('success');
        timerRef.current = window.setTimeout(() => navigate(target, { replace: true }), 650);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason instanceof Error ? reason.message : 'Không thể xác minh email.');
        setErrorCode(reason instanceof AuthApiError ? reason.code : 'UNKNOWN');
        setStage('error');
      });

    return () => {
      active = false;
      if (timerRef.current !== undefined) window.clearTimeout(timerRef.current);
    };
  }, [attempt, navigate]);

  const retry = () => {
    completionRef.current = null;
    setError(undefined);
    setStage('loading');
    setAttempt((current) => current + 1);
  };

  const canResend = errorCode === 'EMAIL_VERIFICATION_EXPIRED'
    || errorCode === 'EMAIL_VERIFICATION_REPLACED';

  return (
    <main className="oauth-page">
      <section className={`oauth-shell oauth-shell--compact oauth-callback email-verify email-verify--${stage}`}>
        {stage === 'loading' && (
          <>
            <Spin size="large" />
            <h1>Đang xác minh email</h1>
            <p>Chúng tôi đang kiểm tra link xác minh với máy chủ.</p>
          </>
        )}
        {stage === 'success' && (
          <>
            <span className="oauth-status-icon oauth-status-icon--success">✓</span>
            <h1>Email đã được xác minh</h1>
            <p>Tài khoản đã được kích hoạt. Bạn đang được chuyển tới trang đăng nhập.</p>
          </>
        )}
        {stage === 'error' && (
          <>
            <span className="oauth-status-icon oauth-status-icon--error">!</span>
            <h1>Không thể xác minh email</h1>
            <p>{error}</p>
            <div className="oauth-actions oauth-actions--center">
              {canResend ? (
                <Link to="/register/check-email"><Button>Gửi email mới</Button></Link>
              ) : (
                <Link to="/login"><Button>Về đăng nhập</Button></Link>
              )}
              {errorCode === 'UNKNOWN' && (
                <Button type="primary" className="auth-btn-submit" onClick={retry}>Thử lại</Button>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
