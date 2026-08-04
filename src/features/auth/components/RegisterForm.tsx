import { Alert, Button, Checkbox, Form, Input, Radio, Result, Typography } from 'antd';
import { GoogleOutlined, LockOutlined, MailOutlined, UserOutlined } from '@ant-design/icons';
import { Link, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { register, startGoogleAuth } from '../services/authApi';
import type { RegisterInput } from '../types';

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
  const selectedRole = Form.useWatch('role', form);
  const initialRole = searchParams.get('role') === 'student' ? 'student' : searchParams.get('role') === 'teacher' ? 'teacher' : undefined;

  if (submittedEmail) {
    return <Result status="success" title="Đăng ký thành công" subTitle={`Tài khoản ${submittedEmail} đang chờ xác minh. Hãy kiểm tra email để kích hoạt tài khoản.`} extra={<Link to="/login"><Button type="primary">Đến trang đăng nhập</Button></Link>} />;
  }

  const onFinish = async (formValues: RegisterFormValues) => {
    const values: RegisterInput = {
      role: formValues.role,
      fullName: formValues.fullName,
      email: formValues.email,
      password: formValues.password,
      termsAccepted: formValues.termsAccepted,
    };
    setError(undefined);
    setIsPending(true);
    try {
      const result = await register({ ...values, fullName: values.fullName.trim(), email: values.email.trim().toLowerCase() });
      setSubmittedEmail(result.email);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể tạo tài khoản. Vui lòng thử lại.');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Form form={form} initialValues={{ role: initialRole, termsAccepted: false }} layout="vertical" onFinish={(values) => void onFinish(values)} className="auth-form">
      {error && <Alert type="error" showIcon message={error} className="auth-form__alert" />}
      <Form.Item name="role" label="Bạn là" rules={[{ required: true, message: 'Hãy chọn vai trò.' }]}>
        <Radio.Group optionType="button" buttonStyle="solid" options={[
          { value: 'teacher', label: 'Giáo viên' },
          { value: 'student', label: 'Học sinh' },
        ]} />
      </Form.Item>
      <Form.Item name="fullName" label="Họ và tên" rules={[
        { required: true, whitespace: true, message: 'Họ và tên là bắt buộc.' },
      ]}>
        <Input prefix={<UserOutlined />} autoComplete="name" placeholder="Nguyễn Văn A" />
      </Form.Item>
      <Form.Item name="email" label="Email" rules={[
        { required: true, message: 'Email là bắt buộc.' },
        { type: 'email', message: 'Email không đúng định dạng.' },
      ]}>
        <Input prefix={<MailOutlined />} autoComplete="email" placeholder="ban@vidu.com" />
      </Form.Item>
      <Form.Item name="password" label="Mật khẩu" rules={[
        { required: true, message: 'Mật khẩu là bắt buộc.' },
        { validator: (_, value) => !value || passwordPolicy.test(value)
          ? Promise.resolve()
          : Promise.reject(new Error('Mật khẩu cần tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt.')) },
      ]}>
        <Input.Password prefix={<LockOutlined />} autoComplete="new-password" placeholder="Tạo mật khẩu" />
      </Form.Item>
      <Form.Item name="confirmPassword" label="Xác nhận mật khẩu" dependencies={['password']} rules={[
        { required: true, message: 'Hãy xác nhận mật khẩu.' },
        ({ getFieldValue }) => ({ validator: (_, value) => !value || getFieldValue('password') === value
          ? Promise.resolve()
          : Promise.reject(new Error('Xác nhận mật khẩu không khớp.')) }),
      ]}>
        <Input.Password prefix={<LockOutlined />} autoComplete="new-password" placeholder="Nhập lại mật khẩu" />
      </Form.Item>
      <Form.Item name="termsAccepted" valuePropName="checked" rules={[
        { validator: (_, value) => value ? Promise.resolve() : Promise.reject(new Error('Bạn cần đồng ý Điều khoản sử dụng và Chính sách quyền riêng tư.')) },
      ]}>
        <Checkbox>Tôi đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư.</Checkbox>
      </Form.Item>
      <Button type="primary" htmlType="submit" block loading={isPending}>Đăng ký</Button>
      <Button block icon={<GoogleOutlined />} disabled={!selectedRole || isPending} onClick={() => startGoogleAuth('register', selectedRole)}>
        Đăng ký với Google
      </Button>
      <Typography.Paragraph className="auth-form__footer">Đã có tài khoản? <Link to="/login">Đăng nhập</Link></Typography.Paragraph>
    </Form>
  );
}
