import { LoginForm } from '../../features/auth/components/LoginForm';

export function LoginPage() {
  return (
    <main className="auth-page"><section className="auth-page__card"><p className="eyebrow">TuteClass</p><h1>Đăng nhập</h1><p>Truy cập không gian dạy và học của bạn.</p><LoginForm /></section></main>
  );
}
