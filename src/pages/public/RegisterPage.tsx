import { RegisterForm } from '../../features/auth/components/RegisterForm';

export function RegisterPage() {
  return (
    <main className="auth-page"><section className="auth-page__card"><p className="eyebrow">TuteClass</p><h1>Tạo tài khoản</h1><p>Chọn vai trò và bắt đầu sử dụng TuteClass.</p><RegisterForm /></section></main>
  );
}
