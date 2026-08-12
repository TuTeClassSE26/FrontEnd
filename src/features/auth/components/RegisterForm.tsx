import { Alert, Button, Checkbox, Form, Input } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { GoogleAuthButton } from './GoogleAuthButton';
import type { GoogleAuthController } from '../types/controllers/login.controllers';
import type { RegisterController, RegisterFormSubmission } from '../types/controllers/registration.controllers';
import {
  normalizeEmail,
  normalizeFullName,
  validateEmail,
  validateFullName,
} from '../utils/authValidation';
import { validatePassword } from '../../../utils/passwordValidation';

interface RegisterFormValues extends RegisterFormSubmission {
  confirmPassword: string;
}

export function RegisterForm({ auth, google }: { auth: RegisterController; google: GoogleAuthController }) {
  const [form] = Form.useForm<RegisterFormValues>();
  const {
    error,
    isPending,
    selectedRole,
    setSelectedRole,
    submit,
    logValidationFailure,
    setTermsAccepted,
  } = auth;

  return (
    <Form
      form={form}
      initialValues={{ termsAccepted: false }}
      onValuesChange={(changed) => {
        if ('termsAccepted' in changed) setTermsAccepted(Boolean(changed.termsAccepted));
      }}
      layout="vertical"
      onFinish={(values) => void submit(values)}
      onFinishFailed={({ errorFields }) => logValidationFailure(errorFields.map(({ name }) => name.join('.')))}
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
        rules={[{
          validator: (_, value) => {
            const message = validateFullName(value);
            return message ? Promise.reject(new Error(message)) : Promise.resolve();
          },
        }]}
      >
        <Input
          autoComplete="name"
          placeholder="Nhập họ và tên đầy đủ"
          onBlur={(event) => form.setFieldValue('fullName', normalizeFullName(event.target.value))}
        />
      </Form.Item>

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
          autoComplete="email"
          placeholder="Nhập email của bạn"
          onBlur={(event) => form.setFieldValue('email', normalizeEmail(event.target.value))}
        />
      </Form.Item>

      <Form.Item
        name="password"
        label="Mật khẩu"
        extra="8–100 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt; không dùng khoảng trắng."
        rules={[{
          validator: (_, value) => {
            const message = validatePassword(value);
            return message ? Promise.reject(new Error(message)) : Promise.resolve();
          },
        }]}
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
          <Link to="/terms" target="_blank" className="terms-link">
            Điều khoản sử dụng
          </Link>{' '}
          và{' '}
          <Link to="/privacy" target="_blank" className="terms-link">
            Chính sách bảo mật
          </Link>{' '}
          của TuteClass.
        </Checkbox>
      </Form.Item>

      <Button type="primary" htmlType="submit" block loading={isPending} className="auth-btn-submit">
        Đăng ký
      </Button>

      <div className="auth-divider">hoặc</div>

      <GoogleAuthButton
        intent="register"
        google={google}
      />
    </Form>
  );
}
