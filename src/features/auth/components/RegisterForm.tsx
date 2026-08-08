import { Alert, Button, Checkbox, Form, Input, Result } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { register, startGoogleAuth } from '../services/authApi';
import type { RegisterInput, UserRole } from '../types';

interface RegisterFormValues extends RegisterInput {
  confirmPassword: string;
}

const passwordPolicy = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

export function RegisterForm() {
  const [form] = Form.useForm<RegisterFormValues>();
  const [searchParams] = useSearchParams();
  const [submittedEmail, setSubmittedEmail] = useState<string>();
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  const initialRole: 'teacher' | 'student' =
    searchParams.get('role') === 'student' ? 'student' : 'teacher';

  const [selectedRole, setSelectedRole] = useState<'teacher' | 'student'>(initialRole);

  if (submittedEmail) {
    return (
      <Result
        status="success"
        title="Đăng ký thành công"
        subTitle={`Tài khoản ${submittedEmail} đang chờ xác minh. Hãy kiểm tra email để kích hoạt tài khoản.`}
        extra={
          <Link to="/login">
            <Button type="primary" className="auth-btn-submit">
              Đến trang đăng nhập
            </Button>
          </Link>
        }
      />
    );
  }

  const onFinish = async (formValues: RegisterFormValues) => {
    const values: RegisterInput = {
      role: selectedRole,
      fullName: formValues.fullName,
      email: formValues.email,
      password: formValues.password,
      termsAccepted: formValues.termsAccepted,
    };
    setError(undefined);
    setIsPending(true);
    try {
      const result = await register({
        ...values,
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
      });
      setSubmittedEmail(result.email);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Không thể tạo tài khoản. Vui lòng thử lại.'
      );
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Form
      form={form}
      initialValues={{ termsAccepted: false }}
      layout="vertical"
      onFinish={(values) => void onFinish(values)}
      className="auth-form"
    >
      {error && <Alert type="error" showIcon message={error} className="auth-form__alert" />}

      {/* Role Card Selector */}
      <div className="auth-role-selector" role="radiogroup" aria-label="Vai trò">
        <div
          tabIndex={0}
          role="radio"
          aria-checked={selectedRole === 'teacher'}
          className={`auth-role-card ${selectedRole === 'teacher' ? 'auth-role-card--active' : ''}`}
          onClick={() => setSelectedRole('teacher')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedRole('teacher'); }}
        >
          <div className="auth-role-card__left">
            <UserOutlined className="auth-role-card__icon" />
            <span>Giáo viên</span>
          </div>
          <div className="auth-role-card__radio">
            {selectedRole === 'teacher' && <div className="auth-role-card__radio-inner"></div>}
          </div>
        </div>

        <div
          tabIndex={0}
          role="radio"
          aria-checked={selectedRole === 'student'}
          className={`auth-role-card ${selectedRole === 'student' ? 'auth-role-card--active' : ''}`}
          onClick={() => setSelectedRole('student')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedRole('student'); }}
        >
          <div className="auth-role-card__left">
            <UserOutlined className="auth-role-card__icon" style={{ color: selectedRole === 'student' ? '#ff5c00' : '#2f7cff' }} />
            <span>Học sinh</span>
          </div>
          <div className="auth-role-card__radio">
            {selectedRole === 'student' && <div className="auth-role-card__radio-inner"></div>}
          </div>
        </div>
      </div>

      <Form.Item
        name="fullName"
        label="Họ và tên"
        rules={[{ required: true, whitespace: true, message: 'Họ và tên là bắt buộc.' }]}
      >
        <Input autoComplete="name" placeholder="Nhập họ và tên đầy đủ" />
      </Form.Item>

      <Form.Item
        name="email"
        label="Email"
        rules={[
          { required: true, message: 'Email là bắt buộc.' },
          { type: 'email', message: 'Email không đúng định dạng.' },
        ]}
      >
        <Input autoComplete="email" placeholder="Nhập email của bạn" />
      </Form.Item>

      <Form.Item
        name="password"
        label="Mật khẩu"
        rules={[
          { required: true, message: 'Mật khẩu là bắt buộc.' },
          {
            validator: (_, value) =>
              !value || passwordPolicy.test(value)
                ? Promise.resolve()
                : Promise.reject(
                    new Error('Mật khẩu cần tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.')
                  ),
          },
        ]}
      >
        <Input.Password autoComplete="new-password" placeholder="Nhập mật khẩu" />
      </Form.Item>

      <Form.Item
        name="confirmPassword"
        label="Xác nhận mật khẩu"
        dependencies={['password']}
        rules={[
          { required: true, message: 'Hãy xác nhận mật khẩu.' },
          ({ getFieldValue }) => ({
            validator: (_, value) =>
              !value || getFieldValue('password') === value
                ? Promise.resolve()
                : Promise.reject(new Error('Xác nhận mật khẩu không khớp.')),
          }),
        ]}
      >
        <Input.Password autoComplete="new-password" placeholder="Nhập lại mật khẩu" />
      </Form.Item>

      <Form.Item
        name="termsAccepted"
        valuePropName="checked"
        rules={[
          {
            validator: (_, value) =>
              value
                ? Promise.resolve()
                : Promise.reject(
                    new Error('Bạn cần đồng ý Điều khoản sử dụng và Chính sách bảo mật.')
                  ),
          },
        ]}
      >
        <Checkbox>
          Tôi đồng ý với{' '}
          <a href="#terms" onClick={(e) => e.preventDefault()} className="terms-link">
            Điều khoản sử dụng
          </a>{' '}
          và{' '}
          <a href="#privacy" onClick={(e) => e.preventDefault()} className="terms-link">
            Chính sách bảo mật
          </a>{' '}
          của TuteClass.
        </Checkbox>
      </Form.Item>

      <Button type="primary" htmlType="submit" block loading={isPending} className="auth-btn-submit">
        Đăng ký
      </Button>

      <div className="auth-divider">hoặc</div>

      <button
        type="button"
        className="auth-btn-google"
        disabled={isPending}
        onClick={() => startGoogleAuth('register', selectedRole)}
      >
        <svg className="google-icon-svg" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
        </svg>
        Đăng ký với Google
      </button>
    </Form>
  );
}
