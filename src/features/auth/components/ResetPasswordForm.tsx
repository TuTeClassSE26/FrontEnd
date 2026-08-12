import { Alert, Button, Form, Input } from 'antd';
import { KeyOutlined } from '@ant-design/icons';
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
    <main className="oauth-page">
      <section className="oauth-shell oauth-shell--compact email-auth-card">
        <span className="email-auth-icon"><KeyOutlined /></span>
        <h1>Tạo mật khẩu mới</h1>
        <p>Mật khẩu mới phải đáp ứng chính sách bảo mật của TuteClass.</p>
        {auth.otpSecondsRemaining !== undefined && !auth.success && (
          <Alert
            type={auth.otpSecondsRemaining > 0 ? 'info' : 'warning'}
            showIcon
            message={auth.otpSecondsRemaining > 0
              ? `Mã OTP còn hiệu lực trong ${formatCountdown(auth.otpSecondsRemaining)}.`
              : 'Mã OTP đã hết hạn. Hãy yêu cầu mã mới.'}
          />
        )}
        {!auth.pendingReset && !auth.success && (
          <Alert type="warning" showIcon message="Bạn cần yêu cầu mã OTP trước khi đặt lại mật khẩu." action={<Link to="/forgot-password"><Button size="small">Yêu cầu mã</Button></Link>} />
        )}
        {auth.success ? (
          <>
            <Alert type="success" showIcon title="Đặt lại mật khẩu thành công." />
            <Link to="/login"><Button type="primary" block className="auth-btn-submit">Đăng nhập</Button></Link>
          </>
        ) : (
          <Form<ResetFormValues>
            form={form}
            layout="vertical"
            className="auth-form"
            onFinish={({ newPassword }) => void auth.submit(newPassword)}
            onFinishFailed={({ errorFields }) => auth.logValidationFailure(errorFields.map((field) => String(field.name[0])))}
          >
            {auth.notice && <Alert type="success" showIcon title={auth.notice} className="auth-form__alert" />}
            {auth.error && <Alert type="error" showIcon title={auth.error} className="auth-form__alert" />}
            <div className="ant-form-item">
              <label className="ant-form-item-label">Mã OTP</label>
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
            <Form.Item name="newPassword" label="Mật khẩu mới" rules={[{
              validator: (_, value) => {
                const message = validatePassword(value);
                return message ? Promise.reject(new Error(message)) : Promise.resolve();
              },
            }]}>
              <Input.Password autoComplete="new-password" placeholder="Nhập mật khẩu mới" />
            </Form.Item>
            <Form.Item name="confirmPassword" label="Xác nhận mật khẩu" dependencies={['newPassword']} rules={[({ getFieldValue }) => ({
              validator: (_, value) => {
                const message = validateConfirmPassword(getFieldValue('newPassword'), value);
                return message ? Promise.reject(new Error(message)) : Promise.resolve();
              },
            })]}>
              <Input.Password autoComplete="new-password" placeholder="Nhập lại mật khẩu mới" />
            </Form.Item>
            <div style={{ display: 'flex', gap: 12 }}>
              {auth.pendingReset && (
                <Button
                  style={{ flex: 1 }}
                  loading={auth.isResending}
                  disabled={auth.resendSecondsRemaining > 0}
                  className="auth-btn-submit auth-btn-submit--secondary"
                  onClick={() => void auth.resend()}
                >
                  {auth.resendSecondsRemaining > 0 ? `Gửi lại sau ${auth.resendSecondsRemaining}s` : 'Gửi lại mã'}
                </Button>
              )}
              <Button type="primary" htmlType="submit" style={{ flex: 1 }} loading={auth.isSubmitting} className="auth-btn-submit">Đặt lại mật khẩu</Button>
            </div>
          </Form>
        )}
      </section>
    </main>
  );
}
