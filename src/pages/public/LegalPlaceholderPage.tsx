import { Button } from 'antd';
import { Link } from 'react-router-dom';

interface LegalPlaceholderPageProps {
  title: string;
}

export function LegalPlaceholderPage({ title }: LegalPlaceholderPageProps) {
  return (
    <main className="oauth-page">
      <section className="oauth-shell oauth-shell--compact">
        <span className="oauth-dev-badge">TuteClass</span>
        <h1>{title}</h1>
        <p>Nội dung pháp lý đang được hoàn thiện và sẽ được công bố trước khi hệ thống vận hành chính thức.</p>
        <Link to="/register">
          <Button type="primary" className="auth-btn-submit">Quay lại đăng ký</Button>
        </Link>
      </section>
    </main>
  );
}
