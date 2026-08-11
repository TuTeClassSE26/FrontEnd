import { Alert, Button } from 'antd';
import { MailOutlined } from '@ant-design/icons';
import { Link, Navigate } from 'react-router-dom';
import {
  getMockVerificationEmails,
  getMockPasswordResetEmails,
  isMockAuthMode,
} from '../../features/auth/services/authApi';

function formatTime(value: string) {
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(new Date(value));
}

export function MockEmailInboxPage() {
  if (!isMockAuthMode()) return <Navigate to="/login" replace />;

  const messages = getMockVerificationEmails();
  const resetMessages = getMockPasswordResetEmails();
  return (
    <main className="oauth-page">
      <section className="oauth-shell email-inbox">
        <header className="oauth-shell__header">
          <span className="email-auth-icon email-auth-icon--small"><MailOutlined /></span>
          <div>
            <div className="oauth-title-row">
              <h1>Mock Email Inbox</h1>
              <span className="oauth-dev-badge">Development only</span>
            </div>
            <p>Hộp thư nội bộ để kiểm thử link xác minh. Không có email thật nào được gửi.</p>
          </div>
        </header>

        <Alert
          type="warning"
          showIcon
          message="Token chỉ xuất hiện bên trong URL của nút xác minh mock và không được đưa vào payload inspector."
        />

        <div className="email-message-list">
          {messages.length === 0 && resetMessages.length === 0 && (
            <div className="email-message-empty">
              <MailOutlined />
              <p>Chưa có email xác minh nào.</p>
            </div>
          )}
          {messages.map((message) => (
            <article className="email-message" key={message.id}>
              <div className="email-message__meta">
                <span className="email-message__avatar">{message.fullName.slice(0, 1).toUpperCase()}</span>
                <div>
                  <strong>Xác minh tài khoản TuteClass</strong>
                  <small>Gửi tới {message.email}</small>
                </div>
              </div>
              <p>Xin chào {message.fullName}, hãy xác minh email để kích hoạt tài khoản và truy cập profile.</p>
              <dl className="email-message__times">
                <div><dt>Đã gửi</dt><dd>{formatTime(message.sentAt)}</dd></div>
                <div><dt>Hết hạn</dt><dd>{formatTime(message.expiresAt)}</dd></div>
              </dl>
              <Link to={message.verificationUrl}>
                <Button type="primary" className="auth-btn-submit">Xác minh email này</Button>
              </Link>
            </article>
          ))}
          {resetMessages.map((message) => (
            <article className="email-message" key={message.id}>
              <div className="email-message__meta">
                <span className="email-message__avatar">K</span>
                <div>
                  <strong>Khôi phục mật khẩu TuteClass</strong>
                  <small>Gửi tới {message.email}</small>
                </div>
              </div>
              <p>Mở liên kết bên dưới để đặt mật khẩu mới. Liên kết chỉ dùng được một lần.</p>
              <dl className="email-message__times">
                <div><dt>Đã gửi</dt><dd>{formatTime(message.sentAt)}</dd></div>
                <div><dt>Hết hạn</dt><dd>{formatTime(message.expiresAt)}</dd></div>
              </dl>
              <Link to={message.resetUrl}>
                <Button type="primary" className="auth-btn-submit">Đặt lại mật khẩu</Button>
              </Link>
            </article>
          ))}
        </div>

        <footer className="oauth-actions">
          <Link to="/register/check-email"><Button>Quay lại trang chờ</Button></Link>
        </footer>
      </section>
    </main>
  );
}
