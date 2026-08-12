import { Alert, Button, Form, Input } from 'antd';
import { ArrowLeftOutlined, CustomerServiceOutlined, MailOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { ForgotPasswordController } from '../types/controllers/password-recovery.controllers';
import { normalizeEmail, validateEmail } from '../utils/authValidation';
import { GoogleMark } from './GoogleAuthButton';

export function ForgotPasswordForm({ auth }: { auth: ForgotPasswordController }) {
  const [form] = Form.useForm<{ email: string }>();

  return (
    <main className="auth-page">
      <div className="auth-card-split auth-card-split--forgot">
        {/* Left Column matching Image 1 */}
        <div className="auth-card-left">
          <div>
            <h1 className="auth-card-title">Quên mật khẩu?</h1>
            <p className="auth-card-sub">
              TuteClass luôn sẵn sàng<br />để giúp bạn.
            </p>
          </div>

          <div className="auth-illustration-wrap">
            <img
              src="/assets/auth/forgotpassword-amico.png"
              alt="Quên mật khẩu illustration"
              className="auth-illustration-img"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/assets/sticker/img9.png';
              }}
            />
          </div>

          <div className="auth-guarantee-pills">
            <div className="guarantee-pill-item">
              <div className="pill-icon-circle blue">
                <MailOutlined />
              </div>
              <div className="pill-text-wrap">
                <span className="pill-title">Khôi phục nhanh chóng</span>
                <span className="pill-sub">Nhận hướng dẫn đặt lại mật khẩu qua email của bạn.</span>
              </div>
            </div>

            <div className="guarantee-pill-item">
              <div className="pill-icon-circle green">
                <SafetyCertificateOutlined />
              </div>
              <div className="pill-text-wrap">
                <span className="pill-title">An toàn & bảo mật</span>
                <span className="pill-sub">Chúng tôi đảm bảo thông tin của bạn được bảo vệ tuyệt đối.</span>
              </div>
            </div>

            <div className="guarantee-pill-item">
              <div className="pill-icon-circle sky">
                <CustomerServiceOutlined />
              </div>
              <div className="pill-text-wrap">
                <span className="pill-title">Hỗ trợ khi bạn cần</span>
                <span className="pill-sub">Đội ngũ TuteClass luôn sẵn sàng hỗ trợ bạn.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column Form matching Image 1 */}
        <div className="auth-card-right">
          <div className="auth-top-back">
            <Link to="/login" className="auth-back-link">
              <ArrowLeftOutlined /> Quay lại đăng nhập
            </Link>
          </div>

          <div style={{ margin: 'auto 0', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div className="auth-form-head">
              <h2 className="auth-form-title">Quên mật khẩu</h2>
              <p className="auth-form-sub">Nhập email của bạn để nhận hướng dẫn đặt lại mật khẩu.</p>
            </div>

            {auth.error && <Alert type="error" showIcon title={auth.error} className="auth-form__alert" />}

            <Form
              form={form}
              layout="vertical"
              className="auth-form"
              onFinish={({ email }) => void auth.submit(email)}
              onFinishFailed={({ errorFields }) => auth.logValidationFailure(errorFields.map((field) => String(field.name[0])))}
            >
              <Form.Item
                name="email"
                label={<span style={{ color: '#0b2f66', fontWeight: 700, fontSize: '13.5px' }}>Email</span>}
                rules={[{
                  validator: (_, value) => {
                    const message = validateEmail(value);
                    return message ? Promise.reject(new Error(message)) : Promise.resolve();
                  },
                }]}
              >
                <Input
                  prefix={<MailOutlined className="auth-field-icon" style={{ color: '#94a3b8', marginRight: '6px' }} />}
                  autoComplete="email"
                  placeholder="Nhập email của bạn"
                  onBlur={(event) => form.setFieldValue('email', normalizeEmail(event.target.value))}
                  style={{ height: '46px', borderRadius: '12px', borderColor: '#cbd5e1' }}
                />
              </Form.Item>

              <Button
                type="primary"
                htmlType="submit"
                block
                loading={auth.isSubmitting}
                className="auth-btn-submit"
                style={{
                  height: '46px',
                  borderRadius: '12px',
                  background: '#0b2f66',
                  borderColor: '#0b2f66',
                  fontWeight: 700,
                  fontSize: '14.5px',
                }}
              >
                Gửi hướng dẫn đặt lại mật khẩu
              </Button>
            </Form>

            <div style={{ display: 'flex', alignItems: 'center', margin: '6px 0', color: '#94a3b8', fontSize: '13px' }}>
              <div style={{ flex: 1, borderTop: '1px solid #e2e8f0' }} />
              <span style={{ padding: '0 12px', color: '#94a3b8' }}>hoặc</span>
              <div style={{ flex: 1, borderTop: '1px solid #e2e8f0' }} />
            </div>

            <Link to="/login" style={{ width: '100%', textDecoration: 'none' }}>
              <button type="button" className="auth-btn-google auth-btn-google--custom">
                <GoogleMark />
                Tiếp tục với Google
              </button>
            </Link>

            <div style={{ textAlign: 'center', marginTop: '8px', fontSize: '13.5px', color: '#385178' }}>
              Nhớ mật khẩu?{' '}
              <Link to="/login" style={{ color: '#ff5c00', fontWeight: 700, textDecoration: 'none' }}>
                Đăng nhập ngay
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
