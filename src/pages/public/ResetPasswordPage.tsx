import { Alert, Button, Form, Input } from 'antd';
import { KeyOutlined } from '@ant-design/icons';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getPendingPasswordResetContext,
  isMockAuthMode,
  requestPasswordReset,
  resetPasswordWithOtp,
} from '../../features/auth/services/authApi';
import { validateConfirmPassword, validatePassword } from '../../features/auth/validation';

interface ResetFormValues {
  newPassword: string;
  confirmPassword: string;
}

function formatCountdown(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const seconds = Math.max(0, totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function ResetPasswordPage() {
  const [form] = Form.useForm<ResetFormValues>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(() => Array(6).fill(''));
  const [now, setNow] = useState(() => Date.now());
  const [pendingReset, setPendingReset] = useState(() => getPendingPasswordResetContext());
  const [isResending, setIsResending] = useState(false);
  const [notice, setNotice] = useState<string>();
  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!pendingReset?.otpExpiresAt) return undefined;
    const timerId = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timerId);
  }, [pendingReset?.otpExpiresAt]);

  const otp = otpDigits.join('');
  const otpExpiresAt = pendingReset?.otpExpiresAt;
  const resendAvailableAt = pendingReset?.resendAvailableAt;
  const otpSecondsRemaining = useMemo(() => {
    if (!otpExpiresAt) return undefined;
    return Math.max(0, Math.ceil((Date.parse(otpExpiresAt) - now) / 1000));
  }, [now, otpExpiresAt]);
  const resendSecondsRemaining = useMemo(() => {
    if (!resendAvailableAt) return 0;
    return Math.max(0, Math.ceil((Date.parse(resendAvailableAt) - now) / 1000));
  }, [now, resendAvailableAt]);

  const updateOtpDigits = (nextDigits: string[]) => {
    setOtpDigits(nextDigits);
    if (error === 'Mã OTP phải gồm 6 chữ số.') setError(undefined);
  };

  const setDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const nextDigits = [...otpDigits];
    nextDigits[index] = digit;
    updateOtpDigits(nextDigits);
    if (digit && index < 5) otpInputRefs.current[index + 1]?.focus();
  };

  const pasteOtp = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 6).split('');
    if (digits.length === 0) return;
    const nextDigits = Array(6).fill('');
    digits.forEach((digit, index) => { nextDigits[index] = digit; });
    updateOtpDigits(nextDigits);
    otpInputRefs.current[Math.min(digits.length, 6) - 1]?.focus();
  };

  const submit = async ({ newPassword }: ResetFormValues) => {
    if (!/^\d{6}$/.test(otp)) {
      setError('Mã OTP phải gồm 6 chữ số.');
      otpInputRefs.current[0]?.focus();
      return;
    }
    setError(undefined);
    setIsSubmitting(true);
    try {
      await resetPasswordWithOtp(otp, newPassword);
      setSuccess(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể đặt lại mật khẩu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resendOtp = async () => {
    if (!pendingReset?.email || resendSecondsRemaining > 0 || isResending) return;
    setError(undefined);
    setNotice(undefined);
    setIsResending(true);
    try {
      const result = await requestPasswordReset(pendingReset.email);
      setPendingReset(getPendingPasswordResetContext());
      setOtpDigits(Array(6).fill(''));
      setNow(Date.now());
      setNotice(result.message);
      otpInputRefs.current[0]?.focus();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi lại mã OTP.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <main className="oauth-page">
      <section className="oauth-shell oauth-shell--compact email-auth-card">
        <span className="email-auth-icon"><KeyOutlined /></span>
        <h1>Tạo mật khẩu mới</h1>
        <p>Mật khẩu mới phải đáp ứng chính sách bảo mật của TuteClass.</p>
        {otpSecondsRemaining !== undefined && !success && (
          <Alert
            type={otpSecondsRemaining > 0 ? 'info' : 'warning'}
            showIcon
            message={otpSecondsRemaining > 0
              ? `Mã OTP còn hiệu lực trong ${formatCountdown(otpSecondsRemaining)}.`
              : 'Mã OTP đã hết hạn. Hãy yêu cầu mã mới.'}
          />
        )}
        {!pendingReset && !success && (
          <Alert
            type="warning"
            showIcon
            message="Bạn cần yêu cầu mã OTP trước khi đặt lại mật khẩu."
            action={<Link to="/forgot-password"><Button size="small">Yêu cầu mã</Button></Link>}
          />
        )}

        {success ? (
          <>
            <Alert type="success" showIcon title="Đặt lại mật khẩu thành công." />
            <Link to="/login"><Button type="primary" block className="auth-btn-submit">Đăng nhập</Button></Link>
          </>
        ) : (
          <Form<ResetFormValues> form={form} layout="vertical" className="auth-form" onFinish={(values) => void submit(values)}>
            {notice && <Alert type="success" showIcon title={notice} className="auth-form__alert" />}
            {error && <Alert type="error" showIcon title={error} className="auth-form__alert" />}
            <div className="ant-form-item">
              <label className="ant-form-item-label">Mã OTP</label>
              <div className="otp-input-container">
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(element) => { otpInputRefs.current[index] = element; }}
                    className={`otp-input-box ${digit ? 'otp-input-box--filled' : ''}`}
                    inputMode="numeric"
                    autoComplete={index === 0 ? 'one-time-code' : 'off'}
                    maxLength={1}
                    value={digit}
                    aria-label={`OTP digit ${index + 1}`}
                    onChange={(event) => setDigit(index, event.target.value)}
                    onPaste={(event) => {
                      event.preventDefault();
                      pasteOtp(event.clipboardData.getData('text'));
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Backspace' && !otpDigits[index] && index > 0) {
                        otpInputRefs.current[index - 1]?.focus();
                      }
                    }}
                  />
                ))}
              </div>
            </div>
            <Form.Item
              name="newPassword"
              label="Mật khẩu mới"
              rules={[{
                validator: (_, value) => {
                  const message = validatePassword(value);
                  return message ? Promise.reject(new Error(message)) : Promise.resolve();
                },
              }]}
            >
              <Input.Password autoComplete="new-password" placeholder="Nhập mật khẩu mới" />
            </Form.Item>
            <Form.Item
              name="confirmPassword"
              label="Xác nhận mật khẩu"
              dependencies={['newPassword']}
              rules={[({ getFieldValue }) => ({
                validator: (_, value) => {
                  const message = validateConfirmPassword(getFieldValue('newPassword'), value);
                  return message ? Promise.reject(new Error(message)) : Promise.resolve();
                },
              })]}
            >
              <Input.Password autoComplete="new-password" placeholder="Nhập lại mật khẩu mới" />
            </Form.Item>
            <div style={{ display: 'flex', gap: 12 }}>
              {pendingReset && (
                <Button
                  style={{ flex: 1 }}
                  loading={isResending}
                  disabled={resendSecondsRemaining > 0}
                  className="auth-btn-submit auth-btn-submit--secondary"
                  onClick={() => void resendOtp()}
                >
                  {resendSecondsRemaining > 0 ? `Gửi lại sau ${resendSecondsRemaining}s` : 'Gửi lại mã'}
                </Button>
              )}
              <Button
                type="primary"
                htmlType="submit"
                style={{ flex: 1 }}
                loading={isSubmitting}
                className="auth-btn-submit"
              >
                Đặt lại mật khẩu
              </Button>
            </div>
            {isMockAuthMode() && pendingReset && (
              <Link to="/auth/email/mock" className="email-mock-link">Mở Mock inbox — Development only</Link>
            )}
          </Form>
        )}
      </section>
    </main>
  );
}
