import { Alert, Button, Form, Input } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import type { LoginInput } from '../types';
import { GoogleAuthButton } from './GoogleAuthButton';
import { useLogin } from '../hooks/useLogin';

export function LoginForm() {
  const [form] = Form.useForm<LoginInput>();
  const {
    error,
    googleRole,
    isPending,
    returnTo,
    setGoogleRole,
    setExternalError,
    submit,
    logValidationFailure,
  } = useLogin();

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={(values) => void submit(values)}
      onFinishFailed={({ errorFields }) => logValidationFailure(errorFields.map(({ name }) => name.join('.')))}
      className="auth-form"
    >
      {error && <Alert type="error" showIcon message={error} className="auth-form__alert" />}

      <Form.Item
        name="email"
        label="Email"
        rules={[
          { required: true, message: 'Email là bắt buộc.' },
          { type: 'email', message: 'Email không đúng định dạng.' },
        ]}
      >
        <Input prefix={<MailOutlined style={{ color: '#94a3b8' }} />} autoComplete="email" placeholder="Nhập email của bạn" />
      </Form.Item>

      <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: 'Mật khẩu là bắt buộc.' }]}>
        <Input.Password prefix={<LockOutlined style={{ color: '#94a3b8' }} />} autoComplete="current-password" placeholder="Nhập mật khẩu" />
      </Form.Item>

      <div className="auth-form__row-between">
        <Link to="/forgot-password" className="auth-form__forgot-link">
          Quên mật khẩu?
        </Link>
      </div>

      <Button type="primary" htmlType="submit" block loading={isPending} className="auth-btn-submit">
        Đăng nhập
      </Button>

      <div className="auth-divider">hoặc</div>

      <div className="google-login-role">
        <span className="google-login-role__label">Nếu đăng nhập Google lần đầu</span>
        <div className="google-login-role__options" role="radiogroup" aria-label="Vai trò Google login lần đầu">
          <button
            type="button"
            className={`google-login-role__option ${googleRole === 'student' ? 'google-login-role__option--active' : ''}`}
            aria-checked={googleRole === 'student'}
            role="radio"
            onClick={() => setGoogleRole('student')}
          >
            Học sinh
          </button>
          <button
            type="button"
            className={`google-login-role__option ${googleRole === 'teacher' ? 'google-login-role__option--active' : ''}`}
            aria-checked={googleRole === 'teacher'}
            role="radio"
            onClick={() => setGoogleRole('teacher')}
          >
            Giáo viên
          </button>
        </div>
      </div>

      <GoogleAuthButton
        intent="login"
        role={googleRole}
        returnTo={returnTo ?? undefined}
        disabled={isPending}
        onError={setExternalError}
      />
    </Form>
  );
}
