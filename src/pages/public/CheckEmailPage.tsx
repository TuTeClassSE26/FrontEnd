import { Alert, Button, Form, Input } from 'antd';
import { MailOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  clearPendingVerificationContext,
  getPendingVerificationContext,
  isMockAuthMode,
  maskEmail,
  resendVerificationEmail,
} from '../../features/auth/services/authApi';
import type { PendingVerificationContext } from '../../features/auth/types';
import { normalizeEmail, validateEmail } from '../../features/auth/validation';

function secondsUntil(value: string, now: number) {
  return Math.max(0, Math.ceil((Date.parse(value) - now) / 1000));
}

function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const seconds = Math.max(0, totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function CheckEmailPage() {
  const [emailForm] = Form.useForm<{ email: string }>();
  const [context, setContext] = useState<PendingVerificationContext | null>(
    getPendingVerificationContext(),
  );
  const [now, setNow] = useState(() => Date.now());
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const requestForEmail = async ({ email }: { email: string }) => {
    setError(undefined);
    setIsSending(true);
    try {
      const result = await resendVerificationEmail({ email: normalizeEmail(email) });
      setContext({
        email: result.email,
        resendAvailableAt: result.resendAvailableAt,
        emailVerificationExpiresAt: result.tokenExpiresAt,
      });
      setNow(Date.now());
      setNotice('Nếu email đang chờ xác minh, một thư mới đã được gửi.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi email xác minh.');
    } finally {
      setIsSending(false);
    }
  };

  if (!context) {
    return (
      <main className="oauth-page">
        <section className="oauth-shell oauth-shell--compact email-auth-card">
          <span className="email-auth-icon"><MailOutlined /></span>
          <h1>Gửi lại email xác minh</h1>
          <p>Nhập email của bạn. Vì lý do bảo mật, kết quả luôn được thông báo theo cách trung tính.</p>
          {error && <Alert type="error" showIcon message={error} />}
          <Form
            form={emailForm}
            layout="vertical"
            className="auth-form email-resend-form"
            onFinish={(values) => void requestForEmail(values)}
          >
            <Form.Item
              name="email"
              label="Email"
              rules={[{
                validator: (_, value) => {
                  const message = validateEmail(value);
                  return message ? Promise.reject(new Error(message)) : Promise.resolve();
                },
              }]}
            >
              <Input
                autoComplete="email"
                placeholder="Nhập email cần xác minh"
                onBlur={(event) => emailForm.setFieldValue('email', normalizeEmail(event.target.value))}
              />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={isSending} className="auth-btn-submit">
              Gửi email xác minh
            </Button>
          </Form>
          <div className="oauth-actions oauth-actions--center">
            <Link to="/login"><Button>Về đăng nhập</Button></Link>
            <Link to="/register"><Button>Đăng ký tài khoản</Button></Link>
          </div>
        </section>
      </main>
    );
  }

  const remainingSeconds = secondsUntil(context.resendAvailableAt, now);
  const verificationRemainingSeconds = context.emailVerificationExpiresAt
    ? secondsUntil(context.emailVerificationExpiresAt, now)
    : undefined;

  const resend = async () => {
    if (remainingSeconds > 0 || isSending) return;
    setError(undefined);
    setNotice(undefined);
    setIsSending(true);
    try {
      const result = await resendVerificationEmail({ email: context.email });
      setContext({
        email: result.email,
        resendAvailableAt: result.resendAvailableAt,
        emailVerificationExpiresAt: result.tokenExpiresAt,
      });
      setNow(Date.now());
      setNotice('Email xác minh mới đã được gửi. Link cũ không còn hiệu lực.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi lại email xác minh.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main className="oauth-page">
      <section className="oauth-shell oauth-shell--compact email-auth-card">
        <span className="email-auth-icon"><MailOutlined /></span>
        <span className="oauth-dev-badge">Xác minh email</span>
        <h1>Kiểm tra hộp thư của bạn</h1>
        <p>
          Chúng tôi đã gửi link xác minh tới <strong>{maskEmail(context.email)}</strong>.
          Bạn cần xác minh email trước khi truy cập profile.
        </p>

        <div className="email-auth-hint">
          <SafetyCertificateOutlined />
          <span>
            {verificationRemainingSeconds !== undefined
              ? `Link còn hiệu lực trong ${formatCountdown(verificationRemainingSeconds)}.`
              : 'Link có hiệu lực 1 giờ.'}
            {' '}Hãy kiểm tra cả thư mục Spam hoặc Quảng cáo.
          </span>
        </div>

        {context.deliveryWarning && <Alert type="warning" showIcon message={context.deliveryWarning} />}
        {notice && <Alert type="success" showIcon message={notice} />}
        {error && <Alert type="error" showIcon message={error} />}

        <Button
          type="primary"
          block
          className="auth-btn-submit"
          loading={isSending}
          disabled={remainingSeconds > 0}
          onClick={() => void resend()}
        >
          {remainingSeconds > 0 ? `Gửi lại sau ${remainingSeconds}s` : 'Gửi lại email xác minh'}
        </Button>

        {isMockAuthMode() && (
          <Link to="/auth/email/mock" className="email-mock-link">
            Mở Mock inbox — Development only
          </Link>
        )}

        <Link
          to="/register"
          className="auth-form__forgot-link"
          onClick={clearPendingVerificationContext}
        >
          Dùng email khác
        </Link>
      </section>
    </main>
  );
}
