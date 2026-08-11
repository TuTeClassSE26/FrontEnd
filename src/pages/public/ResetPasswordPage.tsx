import { Alert, Button, Form, Input } from 'antd';
import { KeyOutlined } from '@ant-design/icons';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { resetPasswordWithToken } from '../../features/auth/services/authApi';
import { validateConfirmPassword, validatePassword } from '../../features/auth/validation';

interface ResetFormValues {
  newPassword: string;
  confirmPassword: string;
}

export function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const tokenRef = useRef(new URLSearchParams(location.search).get('token') ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (location.search) navigate(location.pathname, { replace: true });
  }, [location.pathname, location.search, navigate]);

  const submit = async ({ newPassword }: ResetFormValues) => {
    if (!tokenRef.current) {
      setError('Liên kết đặt lại mật khẩu bị thiếu token.');
      return;
    }
    setError(undefined);
    setIsSubmitting(true);
    try {
      await resetPasswordWithToken(tokenRef.current, newPassword);
      tokenRef.current = '';
      setSuccess(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể đặt lại mật khẩu.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="oauth-page">
      <section className="oauth-shell oauth-shell--compact email-auth-card">
        <span className="email-auth-icon"><KeyOutlined /></span>
        <h1>Tạo mật khẩu mới</h1>
        <p>Mật khẩu mới phải đáp ứng chính sách bảo mật của TuteClass.</p>

        {success ? (
          <>
            <Alert type="success" showIcon title="Đặt lại mật khẩu thành công." />
            <Link to="/login"><Button type="primary" block className="auth-btn-submit">Đăng nhập</Button></Link>
          </>
        ) : (
          <Form<ResetFormValues> layout="vertical" className="auth-form" onFinish={(values) => void submit(values)}>
            {error && <Alert type="error" showIcon title={error} className="auth-form__alert" />}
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
            <Button type="primary" htmlType="submit" block loading={isSubmitting} className="auth-btn-submit">
              Đặt lại mật khẩu
            </Button>
          </Form>
        )}
      </section>
    </main>
  );
}
