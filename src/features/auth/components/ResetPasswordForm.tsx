import { Alert, Button, Form, Input } from 'antd';
import { ArrowLeftOutlined, KeyOutlined, LockOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { ResetPasswordController } from '../types/controllers/password-recovery.controllers';
import { validateConfirmPassword, validatePassword } from '../../../utils/passwordValidation';

interface ResetFormValues {
  newPassword: string;
  confirmPassword: string;
}

function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const seconds = Math.max(0, totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function ResetPasswordForm({ auth }: { auth: ResetPasswordController }) {
  const [form] = Form.useForm<ResetFormValues>();

  return (
    <main className="auth-page">
      <section
        className="email-auth-card"
        style={{
          width: 'min(580px, 94%)',
          padding: '36px 42px',
          borderRadius: 24,
          border: '1px solid #ecd9bd',
          background: '#ffffff',
          boxShadow: '0 16px 40px rgba(15, 47, 102, 0.08)',
        }}
      >
        <div style={{ marginBottom: 16 }}>
          <Link to="/login" className="auth-back-link" style={{ fontSize: 13.5, fontWeight: 600, color: '#0b2f66', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <ArrowLeftOutlined /> Quay lại đăng nhập
          </Link>
        </div>

        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <span
            style={{
              display: 'inline-grid',
              placeItems: 'center',
              width: 52,
              height: 52,
              borderRadius: 16,
              background: '#fff0e2',
              color: '#ff5c00',
              fontSize: 24,
              marginBottom: 12,
            }}
          >
            <KeyOutlined />
          </span>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: '#0b2f66' }}>Tạo mật khẩu mới</h1>
          <p style={{ margin: '6px 0 0', color: '#64748b', fontSize: 13.5 }}>
            Mật khẩu mới phải đáp ứng chính sách bảo mật của TuteClass.
          </p>
        </div>

        {auth.otpSecondsRemaining !== undefined && !auth.success && (
          <Alert
            type={auth.otpSecondsRemaining > 0 ? 'info' : 'warning'}
            showIcon
            style={{ marginBottom: 16, borderRadius: 12 }}
            message={auth.otpSecondsRemaining > 0
              ? `Mã OTP còn hiệu lực trong ${formatCountdown(auth.otpSecondsRemaining)}.`
              : 'Mã OTP đã hết hạn. Hãy yêu cầu mã mới.'}
          />
        )}

        {!auth.pendingReset && !auth.success && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16, borderRadius: 12 }}
            message="Bạn cần yêu cầu mã OTP trước khi đặt lại mật khẩu."
            action={
              <Link to="/forgot-password">
                <Button size="small" type="primary" style={{ background: '#ff5c00', borderColor: '#ff5c00', borderRadius: 8 }}>
                  Yêu cầu mã
                </Button>
              </Link>
            }
          />
        )}

        {auth.success ? (
          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Alert type="success" showIcon title="Đặt lại mật khẩu thành công!" style={{ borderRadius: 12 }} />
            <Link to="/login">
              <Button type="primary" block style={{ height: 46, borderRadius: 12, background: '#0b2f66', fontWeight: 700, fontSize: 14.5 }}>
                Đăng nhập ngay
              </Button>
            </Link>
          </div>
        ) : (
          <Form<ResetFormValues>
            form={form}
            layout="vertical"
            className="auth-form"
            onFinish={({ newPassword }) => void auth.submit(newPassword)}
            onFinishFailed={({ errorFields }) => auth.logValidationFailure(errorFields.map((field) => String(field.name[0])))}
          >
            {auth.notice && <Alert type="success" showIcon title={auth.notice} style={{ marginBottom: 16, borderRadius: 12 }} />}
            {auth.error && <Alert type="error" showIcon title={auth.error} style={{ marginBottom: 16, borderRadius: 12 }} />}

            <div className="ant-form-item" style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', color: '#0b2f66', fontWeight: 700, fontSize: 13.5, marginBottom: 8 }}>
                Mã OTP (6 chữ số)
              </label>
              <div className="otp-input-container">
                {auth.otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => { auth.otpInputRefs.current[index] = element; }}
                    className={`otp-input-box ${digit ? 'otp-input-box--filled' : ''}`}
                    inputMode="numeric"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    maxLength={1}
                    value={digit}
                    aria-label={`OTP digit ${index + 1}`}
                    onChange={(event) => auth.setDigit(index, event.target.value)}
                    onPaste={(event) => { event.preventDefault(); auth.pasteOtp(event.clipboardData.getData('text')); }}
                    onKeyDown={(event) => {
                      if (event.key === 'Backspace' && !auth.otpDigits[index] && index > 0) auth.otpInputRefs.current[index - 1]?.focus();
                    }}
                  />
                ))}
              </div>
            </div>

            <Form.Item
              name="newPassword"
              label={<span style={{ color: '#0b2f66', fontWeight: 700, fontSize: 13.5 }}>Mật khẩu mới</span>}
              rules={[{
                validator: (_, value) => {
                  const message = validatePassword(value);
                  return message ? Promise.reject(new Error(message)) : Promise.resolve();
                },
              }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#94a3b8', marginRight: 6 }} />}
                autoComplete="new-password"
                placeholder="Nhập mật khẩu mới"
                style={{ height: 46, borderRadius: 12, borderColor: '#cbd5e1' }}
              />
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label={<span style={{ color: '#0b2f66', fontWeight: 700, fontSize: 13.5 }}>Xác nhận mật khẩu</span>}
              dependencies={['newPassword']}
              rules={[({ getFieldValue }) => ({
                validator: (_, value) => {
                  const message = validateConfirmPassword(getFieldValue('newPassword'), value);
                  return message ? Promise.reject(new Error(message)) : Promise.resolve();
                },
              })]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#94a3b8', marginRight: 6 }} />}
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu mới"
                style={{ height: 46, borderRadius: 12, borderColor: '#cbd5e1' }}
              />
            </Form.Item>

            <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
              {auth.pendingReset && (
                <Button
                  style={{ flex: 1, height: 46, borderRadius: 12, fontWeight: 700, borderColor: '#cbd5e1', color: '#0b2f66' }}
                  loading={auth.isResending}
                  disabled={auth.resendSecondsRemaining > 0}
                  onClick={() => void auth.resend()}
                >
                  {auth.resendSecondsRemaining > 0 ? `Gửi lại sau ${auth.resendSecondsRemaining}s` : 'Gửi lại mã'}
                </Button>
              )}
              <Button
                type="primary"
                htmlType="submit"
                style={{ flex: 1, height: 46, borderRadius: 12, background: '#0b2f66', borderColor: '#0b2f66', fontWeight: 700, fontSize: 14.5 }}
                loading={auth.isSubmitting}
              >
                Đặt lại mật khẩu
              </Button>
            </div>
          </Form>
        )}
      </section>
    </main>
  );
}
