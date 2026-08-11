import { Alert, Button, Form, Input } from 'antd';
import { MailOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { useCheckEmail, secondsUntil } from '../hooks/useEmailVerification';
import { maskEmail } from '../services/authService';
import { normalizeEmail, validateEmail } from '../validation';

function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const seconds = Math.max(0, totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function CheckEmailFlow() {
  const [form] = Form.useForm<{ email: string }>();
  const auth = useCheckEmail();

  if (!auth.context) {
    return (
      <main className="oauth-page">
        <section className="oauth-shell oauth-shell--compact email-auth-card">
          <span className="email-auth-icon"><MailOutlined /></span>
          <h1>Gửi lại email xác minh</h1>
          <p>Nhập email của bạn. Vì lý do bảo mật, kết quả luôn được thông báo theo cách trung tính.</p>
          {auth.error && <Alert type="error" showIcon message={auth.error} />}
          <Form
            form={form}
            layout="vertical"
            className="auth-form email-resend-form"
            onFinish={({ email }) => void auth.requestForEmail(email)}
            onFinishFailed={({ errorFields }) => auth.logValidationFailure(
              errorFields.map((field) => String(field.name[0])),
            )}
          >
            <Form.Item name="email" label="Email" rules={[{
              validator: (_, value) => {
                const message = validateEmail(value);
                return message ? Promise.reject(new Error(message)) : Promise.resolve();
              },
            }]}>
              <Input
                autoComplete="email"
                placeholder="Nhập email cần xác minh"
                onBlur={(event) => form.setFieldValue('email', normalizeEmail(event.target.value))}
              />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={auth.isSending} className="auth-btn-submit">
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

  const remainingSeconds = secondsUntil(auth.context.resendAvailableAt, auth.now) ?? 0;
  const verificationRemainingSeconds = secondsUntil(auth.context.emailVerificationExpiresAt, auth.now);

  return (
    <main className="oauth-page">
      <section className="oauth-shell oauth-shell--compact email-auth-card">
        <span className="email-auth-icon"><MailOutlined /></span>
        <span className="oauth-dev-badge">Xác minh email</span>
        <h1>Kiểm tra hộp thư của bạn</h1>
        <p>
          Chúng tôi đã gửi link xác minh tới <strong>{maskEmail(auth.context.email)}</strong>.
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
        {auth.context.deliveryWarning && <Alert type="warning" showIcon message={auth.context.deliveryWarning} />}
        {auth.notice && <Alert type="success" showIcon message={auth.notice} />}
        {auth.error && <Alert type="error" showIcon message={auth.error} />}
        <Button
          type="primary"
          block
          className="auth-btn-submit"
          loading={auth.isSending}
          disabled={remainingSeconds > 0}
          onClick={() => void auth.resend()}
        >
          {remainingSeconds > 0 ? `Gửi lại sau ${remainingSeconds}s` : 'Gửi lại email xác minh'}
        </Button>
        <Link to="/register" className="auth-form__forgot-link" onClick={auth.clearContext}>
          Dùng email khác
        </Link>
      </section>
    </main>
  );
}
