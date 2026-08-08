import { useState } from 'react';
import { Input, message } from 'antd';
import { MailOutlined, ArrowLeftOutlined, SafetyCertificateOutlined, CustomerServiceOutlined } from '@ant-design/icons';
import { Link, useNavigate } from 'react-router-dom';
import { PublicHeader } from '../../shared/components/navigation/PublicHeader';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      messageApi.warning('Vui lòng nhập email của bạn.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      messageApi.success('Hướng dẫn đặt lại mật khẩu đã được gửi đến email của bạn!');
    }, 1000);
  };

  const handleGoogleLogin = () => {
    messageApi.info('Đăng nhập Google đang được kết nối.');
  };

  return (
    <main className="auth-page">
      {contextHolder}
      <div className="auth-card-split auth-card-split--forgot">

          {/* LEFT COLUMN: HERO & TRUST PILLS (Matched to Screenshot) */}
          <div className="auth-card-left">
            <div>
              <h1 className="auth-card-title">Quên mật khẩu?</h1>
              <p className="auth-card-sub">
                TuteClass luôn sẵn sàng<br />để giúp bạn.
              </p>
            </div>

            <div className="auth-illustration-wrap">
              <img
                src="/assets/lam/sticker/img9.png"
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
                    Nhận hướng dẫn đặt lại mật khẩu<br />qua email của bạn.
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

          {/* RIGHT COLUMN: FORGOT PASSWORD FORM (Matched to Screenshot) */}
          <div className="auth-card-right">

            {/* Back to Login Link */}
            <div className="auth-top-back">
              <Link to="/login" className="auth-back-link">
                <ArrowLeftOutlined /> Quay lại đăng nhập
              </Link>
            </div>

            <div className="auth-form-head">
              <h2 className="auth-form-title">Quên mật khẩu</h2>
              <p className="auth-form-sub">Nhập email của bạn để nhận hướng dẫn đặt lại mật khẩu.</p>
            </div>

            <form onSubmit={handleSubmit} className="auth-form">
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
                className="btn-navy-primary auth-submit-btn-full"
              >
                {isSubmitting ? 'Đang gửi...' : 'Gửi hướng dẫn đặt lại mật khẩu'}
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

        </div>
      </main>
  );
}
