import { Alert, Button, Form, Input } from 'antd';
import { ArrowLeftOutlined, MailOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { ForgotPasswordController } from '../types/controllers/password-recovery.controllers';
import { normalizeEmail, validateEmail } from '../utils/authValidation';

export function ForgotPasswordForm({ auth }: { auth: ForgotPasswordController }) {
  const [form] = Form.useForm<{ email: string }>();
  return (
    <main className="auth-page">
      <div className="auth-card-split auth-card-split--forgot">
        <div className="auth-card-left">
          <div><h1 className="auth-card-title">Quên mật khẩu?</h1><p className="auth-card-sub">TuteClass sẽ gửi mã OTP bảo mật tới email của bạn.</p></div>
          <div className="auth-illustration-wrap"><img src="/assets/sticker/img9.png" alt="Khôi phục mật khẩu" className="auth-illustration-img" /></div>
          <div className="auth-guarantee-pills">
            <div className="guarantee-pill-item"><div className="pill-icon-circle blue"><MailOutlined /></div><div className="pill-text-wrap"><span className="pill-title">Kiểm tra email</span><span className="pill-sub">Nhập mã OTP đặt lại mật khẩu do TuteClass gửi.</span></div></div>
            <div className="guarantee-pill-item"><div className="pill-icon-circle green"><SafetyCertificateOutlined /></div><div className="pill-text-wrap"><span className="pill-title">Liên kết dùng một lần</span><span className="pill-sub">Không chia sẻ mã khôi phục với người khác.</span></div></div>
          </div>
        </div>
        <div className="auth-card-right">
          <div className="auth-top-back"><Link to="/login" className="auth-back-link"><ArrowLeftOutlined /> Quay lại đăng nhập</Link></div>
          <div className="auth-form-head"><h2 className="auth-form-title">Khôi phục tài khoản</h2><p className="auth-form-sub">Nhập email đã đăng ký để nhận mã OTP đặt lại mật khẩu.</p></div>
          {auth.error && <Alert type="error" showIcon title={auth.error} className="auth-form__alert" />}
          <Form
            form={form}
            layout="vertical"
            className="auth-form"
            onFinish={({ email }) => void auth.submit(email)}
            onFinishFailed={({ errorFields }) => auth.logValidationFailure(errorFields.map((field) => String(field.name[0])))}
          >
            <Form.Item name="email" label="Email" rules={[{
              validator: (_, value) => {
                const message = validateEmail(value);
                return message ? Promise.reject(new Error(message)) : Promise.resolve();
              },
            }]}>
              <Input prefix={<MailOutlined className="auth-field-icon" />} autoComplete="email" placeholder="Nhập email của bạn" onBlur={(event) => form.setFieldValue('email', normalizeEmail(event.target.value))} />
            </Form.Item>
            <Button type="primary" htmlType="submit" block loading={auth.isSubmitting} className="auth-btn-submit">Gửi mã OTP đặt lại mật khẩu</Button>
          </Form>
        </div>
      </div>
    </main>
  );
}
