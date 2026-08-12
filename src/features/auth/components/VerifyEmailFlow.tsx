import { Button, Spin } from 'antd';
import { Link } from 'react-router-dom';
import type { VerifyEmailController } from '../types/controllers/verification.controllers';

export function VerifyEmailFlow({ auth }: { auth: VerifyEmailController }) {
  return (
    <main className="oauth-page">
      <section className={`oauth-shell oauth-shell--compact oauth-callback email-verify email-verify--${auth.stage}`}>
        {auth.stage === 'loading' && (
          <><Spin size="large" /><h1>Đang xác minh email</h1><p>Chúng tôi đang kiểm tra link xác minh với máy chủ.</p></>
        )}
        {auth.stage === 'success' && (
          <><span className="oauth-status-icon oauth-status-icon--success">✓</span><h1>Email đã được xác minh</h1><p>Tài khoản đã được kích hoạt. Bạn đang được chuyển tới trang đăng nhập.</p></>
        )}
        {auth.stage === 'error' && (
          <>
            <span className="oauth-status-icon oauth-status-icon--error">!</span>
            <h1>Không thể xác minh email</h1>
            <p>{auth.error}</p>
            <div className="oauth-actions oauth-actions--center">
              {auth.canResend
                ? <Link to="/register/check-email"><Button>Gửi email mới</Button></Link>
                : <Link to="/login"><Button>Về đăng nhập</Button></Link>}
              {auth.errorCode === 'UNKNOWN' && <Button type="primary" className="auth-btn-submit" onClick={auth.retry}>Thử lại</Button>}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
