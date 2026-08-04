import { Alert, Button, Checkbox, Form, Input, Typography } from 'antd';
import { GoogleOutlined, LockOutlined, MailOutlined } from '@ant-design/icons';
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
      {isMockAuthMode() && <Alert type="info" showIcon message="Demo: dùng teacher@example.com hoặc student@example.com với mật khẩu Password1!." className="auth-form__alert" />}
      <Form.Item name="email" label="Email" rules={[
        { required: true, message: 'Email là bắt buộc.' },
        { type: 'email', message: 'Email không đúng định dạng.' },
      ]}>
        <Input prefix={<MailOutlined />} autoComplete="email" placeholder="ban@vidu.com" />
      </Form.Item>
      <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: 'Mật khẩu là bắt buộc.' }]}>
        <Input.Password prefix={<LockOutlined />} autoComplete="current-password" placeholder="Nhập mật khẩu" />
      </Form.Item>
      <div className="auth-form__row">
        <Checkbox>Ghi nhớ phiên đăng nhập</Checkbox>
        <Link to="/forgot-password">Quên mật khẩu?</Link>
      </div>
      <Button type="primary" htmlType="submit" block loading={isPending}>Đăng nhập</Button>
      <Button block icon={<GoogleOutlined />} disabled={isPending} onClick={() => startGoogleAuth('login')}>Tiếp tục với Google</Button>
      <Typography.Paragraph className="auth-form__footer">Chưa có tài khoản? <Link to="/register">Đăng ký ngay</Link></Typography.Paragraph>
    </Form>
  );
}
