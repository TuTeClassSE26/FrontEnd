import { useState, useEffect, useRef } from 'react';
import { Input, message } from 'antd';
import {
  MailOutlined,
  ArrowLeftOutlined,
  SafetyCertificateOutlined,
  CustomerServiceOutlined,
  CheckCircleOutlined,
  LockOutlined,
  KeyOutlined,
} from '@ant-design/icons';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  sendForgotPasswordOtp,
  verifyForgotPasswordOtp,
  resetPasswordWithToken,
  resendForgotPasswordOtp,
  startGoogleAuth,
} from '../../features/auth/services/authApi';
import {
  validateEmail,
  validateOtp,
  validatePassword,
  validateConfirmPassword,
} from '../../features/auth/validation';

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [messageApi, contextHolder] = message.useMessage();

  // Step state: 'request' = Input Email, 'verify' = OTP + Reset Password
  const initialEmail = searchParams.get('email') ?? '';
  const initialStep = searchParams.get('step') === 'verify' || Boolean(initialEmail) ? 'verify' : 'request';

  const [step, setStep] = useState<'request' | 'verify'>(initialStep);
  const [email, setEmail] = useState(initialEmail);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState<number>(60);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Timer countdown for resend OTP
  useEffect(() => {
    let timer: NodeJS.Timeout | undefined;
    if (step === 'verify' && resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [step, resendCooldown]);

  // Handle Email submission (Step 1 -> Send OTP)
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailError = validateEmail(email);
    if (emailError) {
      messageApi.warning(emailError);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await sendForgotPasswordOtp(email);
      messageApi.success(res.message || 'Mã OTP đã được gửi đến email của bạn!');
      setStep('verify');
      setResendCooldown(60);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể gửi mã OTP. Vui lòng thử lại sau.';
      messageApi.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // OTP 6-Digit Box handlers
  const handleOtpChange = (index: number, value: string) => {
    const digitsOnly = value.replace(/\D/g, '');
    if (!digitsOnly) {
      const nextOtp = [...otpDigits];
      nextOtp[index] = '';
      setOtpDigits(nextOtp);
      return;
    }

    // Single digit input
    const nextOtp = [...otpDigits];
    nextOtp[index] = digitsOnly.slice(-1);
    setOtpDigits(nextOtp);

    // Auto advance to next slot
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedData) {
      const nextOtp = ['', '', '', '', '', ''];
      for (let i = 0; i < pastedData.length; i++) {
        nextOtp[i] = pastedData[i]!;
      }
      setOtpDigits(nextOtp);
      const targetIndex = Math.min(pastedData.length, 5);
      otpInputRefs.current[targetIndex]?.focus();
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isResending) return;
    const emailError = validateEmail(email);
    if (emailError) {
      messageApi.warning(emailError);
      return;
    }

    setIsResending(true);
    try {
      const res = await resendForgotPasswordOtp(email);
      messageApi.success(res.message || 'Mã OTP mới đã được gửi!');
      setResendCooldown(60);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể gửi lại OTP.';
      messageApi.error(msg);
    } finally {
      setIsResending(false);
    }
  };

  // Submit Reset Password (Step 2)
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const otpString = otpDigits.join('');

    const otpError = validateOtp(otpString);
    if (otpError) {
      messageApi.warning(otpError);
      return;
    }

    const pwdError = validatePassword(newPassword);
    if (pwdError) {
      messageApi.warning(pwdError);
      return;
    }

    const confirmError = validateConfirmPassword(newPassword, confirmPassword);
    if (confirmError) {
      messageApi.warning(confirmError);
      return;
    }

    setIsSubmitting(true);
    try {
      // Step A: Verify OTP to get resetToken
      const verifyRes = await verifyForgotPasswordOtp(email, otpString);
      const resetToken = verifyRes.resetToken;

      // Step B: Reset password with token (Payload does NOT send confirmPassword)
      await resetPasswordWithToken(resetToken, newPassword);

      messageApi.success('Đặt lại mật khẩu thành công! Đang chuyển đến trang đăng nhập...');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Đặt lại mật khẩu thất bại. Vui lòng kiểm tra lại mã OTP.';
      messageApi.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = () => {
    startGoogleAuth({ intent: 'login' });
  };

  return (
    <main className="auth-page">
      {contextHolder}
      <div className="auth-card-split auth-card-split--forgot">
        {step === 'request' ? (
          /* ==========================================================================
             STEP 1: FORGOT PASSWORD (INPUT EMAIL -> GỬI OTP)
             ========================================================================== */
          <>
            {/* LEFT COLUMN: HERO & GUARANTEE PILLS */}
            <div className="auth-card-left">
              <div>
                <h1 className="auth-card-title">Quên mật khẩu?</h1>
                <p className="auth-card-sub">
                  TuteClass luôn sẵn sàng<br />để giúp bạn.
                </p>
              </div>

              <div className="auth-illustration-wrap">
                <img
                  src="/assets/sticker/img9.png"
                  alt="Forgot Password Illustration"
                  className="auth-illustration-img"
                />
              </div>

              <div className="auth-guarantee-pills">
                <div className="guarantee-pill-item">
                  <div className="pill-icon-circle blue">
                    <MailOutlined />
                  </div>
                  <div className="pill-text-wrap">
                    <span className="pill-title">Khôi phục nhanh chóng</span>
                    <span className="pill-sub">
                      Nhận mã OTP xác minh<br />qua email của bạn.
                    </span>
                  </div>
                </div>

                <div className="guarantee-pill-item">
                  <div className="pill-icon-circle green">
                    <SafetyCertificateOutlined />
                  </div>
                  <div className="pill-text-wrap">
                    <span className="pill-title">An toàn & bảo mật</span>
                    <span className="pill-sub">
                      Chúng tôi đảm bảo thông tin của bạn<br />được bảo vệ tuyệt đối.
                    </span>
                  </div>
                </div>

                <div className="guarantee-pill-item">
                  <div className="pill-icon-circle sky">
                    <CustomerServiceOutlined />
                  </div>
                  <div className="pill-text-wrap">
                    <span className="pill-title">Hỗ trợ khi bạn cần</span>
                    <span className="pill-sub">
                      Đội ngũ TuteClass luôn sẵn sàng<br />hỗ trợ bạn.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: REQUEST FORM */}
            <div className="auth-card-right">
              <div className="auth-top-back">
                <Link to="/login" className="auth-back-link">
                  <ArrowLeftOutlined /> Quay lại đăng nhập
                </Link>
              </div>

              <div className="auth-form-head">
                <h2 className="auth-form-title">Quên mật khẩu</h2>
                <p className="auth-form-sub">Nhập email của bạn để nhận mã OTP xác minh.</p>
              </div>

              <form onSubmit={handleSendOtp} className="auth-form">
                <div className="auth-input-group">
                  <label htmlFor="email" className="auth-input-label">
                    Email
                  </label>
                  <Input
                    id="email"
                    size="large"
                    prefix={<MailOutlined className="auth-field-icon" />}
                    placeholder="Nhập email của bạn"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="auth-input-field"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="auth-submit-btn-orange"
                >
                  {isSubmitting ? 'Đang gửi OTP...' : 'Gửi OTP'}
                </button>
              </form>

              <div className="auth-divider">
                <span>hoặc</span>
              </div>

              <button
                type="button"
                className="auth-google-btn"
                onClick={handleGoogleLogin}
              >
                <svg className="google-icon" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Tiếp tục với Google
              </button>

              <p className="auth-footer-text">
                Nhớ mật khẩu?{' '}
                <Link to="/login" className="auth-switch-link">
                  Đăng nhập ngay
                </Link>
              </p>
            </div>
          </>
        ) : (
          /* ==========================================================================
             STEP 2: OTP VERIFICATION & CREATE NEW PASSWORD (100% REFERENCE MATCH)
             ========================================================================== */
          <>
            {/* LEFT COLUMN: HERO & GUARANTEE PILLS MATCHING IMAGE 2 */}
            <div className="auth-card-left">
              <div>
                <h1 className="auth-card-title">Tạo mật khẩu mới</h1>
                <span className="auth-card-sub-highlight">Cho tài khoản của bạn</span>
                <p className="auth-card-sub" style={{ marginTop: 6 }}>
                  Vui lòng tạo mật khẩu mới để bảo mật và truy cập tài khoản.
                </p>
              </div>

              <div className="auth-illustration-wrap">
                <img
                  src="/assets/sticker/img9.png"
                  alt="Create New Password Illustration"
                  className="auth-illustration-img"
                />
              </div>

              <div className="auth-guarantee-pills">
                <div className="guarantee-pill-item">
                  <div className="pill-icon-circle blue">
                    <SafetyCertificateOutlined />
                  </div>
                  <div className="pill-text-wrap">
                    <span className="pill-title">Bảo mật tài khoản</span>
                    <span className="pill-sub">
                      Mật khẩu mạnh giúp bảo vệ tài khoản<br />của bạn an toàn hơn.
                    </span>
                  </div>
                </div>

                <div className="guarantee-pill-item">
                  <div className="pill-icon-circle blue">
                    <LockOutlined />
                  </div>
                  <div className="pill-text-wrap">
                    <span className="pill-title">Dễ dàng khôi phục</span>
                    <span className="pill-sub">
                      Sau khi đặt lại, bạn có thể đăng nhập<br />với mật khẩu mới.
                    </span>
                  </div>
                </div>

                <div className="guarantee-pill-item">
                  <div className="pill-icon-circle blue">
                    <CheckCircleOutlined />
                  </div>
                  <div className="pill-text-wrap">
                    <span className="pill-title">Truy cập mọi lúc</span>
                    <span className="pill-sub">
                      Sử dụng tài khoản để học tập & giảng dạy<br />trên mọi thiết bị.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: OTP & RESET PASSWORD FORM */}
            <div className="auth-card-right">
              <div className="auth-top-back">
                <button
                  type="button"
                  onClick={() => setStep('request')}
                  className="auth-back-link"
                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                >
                  <ArrowLeftOutlined /> Quay lại nhập email
                </button>
              </div>

              <div className="auth-form-head" style={{ textAlign: 'left', margin: '10px 0 14px' }}>
                <p className="auth-eyebrow-orange">XÁC MINH OTP</p>
                <h2 className="auth-form-title" style={{ textAlign: 'left' }}>Tạo mật khẩu mới</h2>
                <p className="auth-form-sub" style={{ textAlign: 'left', marginTop: 4 }}>
                  Mã OTP đã được gửi tới <strong>{email || 'email của bạn'}</strong> và có hiệu lực trong 5 phút.
                </p>
              </div>

              {/* Green Success Alert Box */}
              <div className="auth-alert-banner">
                <CheckCircleOutlined className="auth-alert-banner__icon" />
                <span>Nếu email tồn tại, mã OTP đã được gửi. Mã có hiệu lực trong 5 phút.</span>
              </div>

              <form onSubmit={handleResetPassword} className="auth-form">
                {/* OTP 6-Digit Input */}
                <div className="auth-input-group">
                  <label className="auth-input-label">Mã OTP</label>
                  <div className="otp-input-container" onPaste={handleOtpPaste}>
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpInputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className={`otp-input-box ${digit ? 'otp-input-box--filled' : ''}`}
                        placeholder="0"
                      />
                    ))}
                  </div>
                </div>

                {/* New Password Input */}
                <div className="auth-input-group">
                  <label htmlFor="newPassword" className="auth-input-label">
                    Mật khẩu mới
                  </label>
                  <Input.Password
                    id="newPassword"
                    size="large"
                    prefix={<KeyOutlined className="auth-field-icon" />}
                    placeholder="Ít nhất 8 ký tự, có chữ hoa, thường và số"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="auth-input-field"
                  />
                </div>

                {/* Confirm Password Input */}
                <div className="auth-input-group">
                  <label htmlFor="confirmPassword" className="auth-input-label">
                    Xác nhận mật khẩu
                  </label>
                  <Input.Password
                    id="confirmPassword"
                    size="large"
                    prefix={<KeyOutlined className="auth-field-icon" />}
                    placeholder="Nhập lại mật khẩu mới"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="auth-input-field"
                  />
                </div>

                {/* Orange Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || otpDigits.join('').length < 6}
                  className="auth-submit-btn-orange"
                >
                  {isSubmitting ? 'Đang đặt lại...' : 'Đặt lại mật khẩu'}
                </button>
              </form>

              {/* Resend OTP Link with Cooldown */}
              <div className="auth-resend-wrap">
                Chưa nhận được mã?{' '}
                <button
                  type="button"
                  disabled={resendCooldown > 0 || isResending}
                  onClick={handleResendOtp}
                  className="auth-resend-btn"
                >
                  {isResending
                    ? 'Đang gửi...'
                    : resendCooldown > 0
                    ? `Gửi lại OTP (${resendCooldown}s)`
                    : 'Gửi lại OTP'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
