import { Alert, Button, Form, Input } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../../../app/providers/AuthProvider';
import { dashboardPath } from '../../../app/guards/RouteGuards';
import { isMockAuthMode, isSafeReturnTo } from '../services/authApi';
import type { LoginInput, RegistrationRole } from '../types';
import { AuthApiError } from '../types';
import { GoogleAuthButton } from './GoogleAuthButton';
import { normalizeEmail } from '../validation';

export function LoginForm() {
  const [form] = Form.useForm<LoginInput>();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);
  const [googleRole, setGoogleRole] = useState<RegistrationRole>('student');
  const requestedReturnTo = new URLSearchParams(location.search).get('returnTo');
  const returnTo = isSafeReturnTo(requestedReturnTo) ? requestedReturnTo : null;

  const onFinish = async (values: LoginInput) => {
    setError(undefined);
    setIsPending(true);
    try {
      const user = await login({ ...values, email: normalizeEmail(values.email) });
      navigate(returnTo ?? dashboardPath(user.role), { replace: true });
    } catch (reason) {
      if (reason instanceof AuthApiError && reason.code === 'ACCOUNT_UNVERIFIED') {
        navigate('/register/check-email', { replace: true });
        return;
      }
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
        onError={setError}
      />
    </Form>
  );
}
