import { Alert, Button } from 'antd';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GoogleMark } from '../../features/auth/components/GoogleAuthButton';
import {
  clearPendingGoogleOAuthRequest,
  getMockGoogleAccounts,
  getPendingGoogleOAuthRequest,
  isMockAuthMode,
  oauthBackPath,
  previewMockGoogleOAuthResult,
} from '../../features/auth/services/authApi';

function initials(fullName: string) {
  return fullName
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function MockGoogleOAuthPage() {
  const navigate = useNavigate();
  const request = getPendingGoogleOAuthRequest();
  const accounts = request ? getMockGoogleAccounts(request.intent) : [];
  const [selectedAccountId, setSelectedAccountId] = useState(accounts[0]?.id ?? '');
  const [showPayload, setShowPayload] = useState(false);

  let result = null;
  if (request && selectedAccountId) {
    try {
      result = previewMockGoogleOAuthResult(request, selectedAccountId);
    } catch {
      result = null;
    }
  }

  if (!isMockAuthMode()) {
    return <Navigate to="/login" replace />;
  }

  if (!request) {
    return (
      <main className="oauth-page">
        <section className="oauth-shell oauth-shell--compact">
          <div className="oauth-brand-mark"><GoogleMark /></div>
          <span className="oauth-dev-badge">Development only</span>
          <h1>Google OAuth Mock</h1>
          <Alert
            type="error"
            showIcon
            message="Phiên OAuth không hợp lệ hoặc đã hết hạn."
            description="Hãy bắt đầu lại từ trang Đăng nhập hoặc Đăng ký."
          />
          <Button type="primary" className="auth-btn-submit" onClick={() => navigate('/login', { replace: true })}>
            Về trang đăng nhập
          </Button>
        </section>
      </main>
    );
  }

  const cancel = () => {
    const backPath = oauthBackPath(request);
    clearPendingGoogleOAuthRequest();
    navigate(backPath, { replace: true });
  };

  const continueToCallback = () => {
    if (!selectedAccountId) return;
    navigate(`/auth/callback?mockAccountId=${encodeURIComponent(selectedAccountId)}`, { replace: true });
  };

  const requestPayload = {
    intent: request.intent,
    role: request.role ?? null,
    termsAccepted: request.termsAccepted ?? null,
    returnUrl: request.returnUrl,
    returnTo: request.returnTo ?? null,
  };

  return (
    <main className="oauth-page">
      <section className="oauth-shell">
        <header className="oauth-shell__header">
          <div className="oauth-brand-mark"><GoogleMark /></div>
          <div>
            <div className="oauth-title-row">
              <h1>Google OAuth Mock</h1>
              <span className="oauth-dev-badge">Development only</span>
            </div>
            <p>
              Công cụ nội bộ để kiểm thử payload và callback. Đây không phải giao diện do Google cung cấp.
            </p>
          </div>
        </header>

        <Alert
          type="info"
          showIcon
          message={request.intent === 'register'
            ? `Đăng ký tài khoản mới với vai trò ${request.role === 'teacher' ? 'Giáo viên' : 'Học sinh'}.`
            : 'Đăng nhập bằng một tài khoản Google đã liên kết.'}
        />

        <div className="oauth-account-list" role="radiogroup" aria-label="Tài khoản Google mock">
          {accounts.map((account) => {
            const selected = selectedAccountId === account.id;
            return (
              <button
                type="button"
                key={account.id}
                role="radio"
                aria-checked={selected}
                className={`oauth-account ${selected ? 'oauth-account--selected' : ''}`}
                onClick={() => setSelectedAccountId(account.id)}
              >
                <span className="oauth-account__avatar">{initials(account.fullName)}</span>
                <span className="oauth-account__identity">
                  <strong>{account.fullName}</strong>
                  <small>{account.email}</small>
                </span>
                <span className="oauth-account__role">
                  {request.intent === 'register'
                    ? 'Tài khoản mới'
                    : account.existingRole === 'teacher'
                      ? 'Teacher'
                      : account.existingRole === 'student' ? 'Student' : 'Admin'}
                </span>
                <span className="oauth-account__radio" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div className="oauth-payload">
          <button
            type="button"
            className="oauth-payload__toggle"
            aria-expanded={showPayload}
            onClick={() => setShowPayload((current) => !current)}
          >
            <span>Xem payload kiểm thử</span>
            <span aria-hidden="true">{showPayload ? '−' : '+'}</span>
          </button>
          {showPayload && (
            <div className="oauth-payload__content">
              <section>
                <h2>Request JSON</h2>
                <pre>{JSON.stringify(requestPayload, null, 2)}</pre>
              </section>
              <section>
                <h2>Session response JSON</h2>
                <pre>{JSON.stringify(result, null, 2)}</pre>
              </section>
            </div>
          )}
        </div>

        <footer className="oauth-actions">
          <Button onClick={cancel}>Hủy</Button>
          <Button type="primary" className="auth-btn-submit" disabled={!result} onClick={continueToCallback}>
            Tiếp tục tới callback
          </Button>
        </footer>
      </section>
    </main>
  );
}
