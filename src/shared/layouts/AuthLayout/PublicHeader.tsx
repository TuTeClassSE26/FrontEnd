import { Link } from 'react-router-dom'
import '@/shared/layouts/AuthLayout/public-header.css'

export function PublicHeader() {
  return (
    <header className="public-nav">
      <div className="public-nav__inner">
        <Link to="/" className="public-brand">
          <img src="/assets/lam/logo-rmbg.png" alt="TuteClass" />
        </Link>
        <div>
          <Link to="/login">Đăng nhập</Link>
          <Link to="/register" className="public-nav__cta">
            Bắt đầu miễn phí
          </Link>
        </div>
      </div>
    </header>
  )
}
