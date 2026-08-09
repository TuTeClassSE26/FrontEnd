import { Alert, Button, Form, Input } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../../../app/providers/AuthProvider';
import { dashboardPath } from '../../../app/guards/RouteGuards';
import { startGoogleAuth, isMockAuthMode } from '../services/authApi';
import type { LoginInput } from '../types';

function validReturnTo(value: string | null) {
  return value?.startsWith('/') && !value.startsWith('//') ? value : null;
}

export function LoginForm() {
  const [form] = Form.useForm<LoginInput>();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);
  const returnTo = validReturnTo(new URLSearchParams(location.search).get('returnTo'));

  const onFinish = async (values: LoginInput) => {
    setError(undefined);
    setIsPending(true);
    try {
      const user = await login({ ...values, email: values.email.trim().toLowerCase() });
      navigate(returnTo ?? dashboardPath(user.role), { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể đăng nhập. Vui lòng thử lại.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Form form={form} layout="vertical" onFinish={(values) => void onFinish(values)} className="auth-form">
      {error && <Alert type="error" showIcon message={error} className="auth-form__alert" />}
      {isMockAuthMode() && (
        <Alert type="info" showIcon message="Demo: teacher@example.com hoặc student@example.com / Password1!." className="auth-form__alert" />
      )}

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

      <button type="button" className="auth-btn-google" disabled={isPending} onClick={() => startGoogleAuth('login')}>
        <svg className="google-icon-svg" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
        </svg>
        Đăng nhập với Google
      </button>
    </Form>
  );
}
