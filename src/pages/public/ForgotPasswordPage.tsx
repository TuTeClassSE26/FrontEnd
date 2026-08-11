import { Alert, Button, Form, Input } from 'antd';
import { ArrowLeftOutlined, MailOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { isMockAuthMode, requestPasswordReset } from '../../features/auth/services/authApi';
import { normalizeEmail, validateEmail } from '../../features/auth/validation';

export function ForgotPasswordPage() {
  const [form] = Form.useForm<{ email: string }>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();

  const submit = async ({ email }: { email: string }) => {
    setError(undefined);
    setNotice(undefined);
    setIsSubmitting(true);
    try {
      const result = await requestPasswordReset(normalizeEmail(email));
      setNotice(result.message);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể gửi liên kết đặt lại mật khẩu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-card-split auth-card-split--forgot">
        <div className="auth-card-left">
          <div>
            <h1 className="auth-card-title">Quên mật khẩu?</h1>
            <p className="auth-card-sub">TuteClass sẽ gửi một liên kết bảo mật tới email của bạn.</p>
          </div>
          <div className="auth-illustration-wrap">
            <img src="/assets/sticker/img9.png" alt="Khôi phục mật khẩu" className="auth-illustration-img" />
          </div>
          <div className="auth-guarantee-pills">
            <div className="guarantee-pill-item">
              <div className="pill-icon-circle blue"><MailOutlined /></div>
              <div className="pill-text-wrap">
                <span className="pill-title">Kiểm tra email</span>
                <span className="pill-sub">Mở liên kết đặt lại mật khẩu do TuteClass gửi.</span>
              </div>
            </div>
            <div className="guarantee-pill-item">
              <div className="pill-icon-circle green"><SafetyCertificateOutlined /></div>
              <div className="pill-text-wrap">
                <span className="pill-title">Liên kết dùng một lần</span>
                <span className="pill-sub">Không chia sẻ liên kết khôi phục với người khác.</span>
              </div>
            </div>
          </div>
        </div>

        <div className="auth-card-right">
          <div className="auth-top-back">
            <Link to="/login" className="auth-back-link"><ArrowLeftOutlined /> Quay lại đăng nhập</Link>
          </div>
          <div className="auth-form-head">
            <h2 className="auth-form-title">Khôi phục tài khoản</h2>
            <p className="auth-form-sub">Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.</p>
          </div>

          {notice && <Alert type="success" showIcon title={notice} className="auth-form__alert" />}
          {error && <Alert type="error" showIcon title={error} className="auth-form__alert" />}

          <Form form={form} layout="vertical" className="auth-form" onFinish={(values) => void submit(values)}>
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
                prefix={<MailOutlined className="auth-field-icon" />}
                autoComplete="email"
                placeholder="Nhập email của bạn"
                onBlur={(event) => form.setFieldValue('email', normalizeEmail(event.target.value))}
              />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={isSubmitting} className="auth-btn-submit">
              Gửi liên kết đặt lại mật khẩu
            </Button>
          </Form>

          {isMockAuthMode() && notice && (
            <Link to="/auth/email/mock" className="email-mock-link">Mở Mock inbox — Development only</Link>
          )}
        </div>
      </div>
    </main>
  );
}
