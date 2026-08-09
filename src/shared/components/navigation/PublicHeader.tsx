import { Link, NavLink, useLocation } from 'react-router-dom';

interface HeaderLinkItem {
  to: string;
  label: string;
  icon?: React.ReactNode;
  end?: boolean;
}

interface PublicHeaderProps {
  onScrollToSection?: (id: string) => void;
  links?: HeaderLinkItem[];
  actions?: React.ReactNode;
  brandTitle?: string;
}

export function PublicHeader({ onScrollToSection, links, actions, brandTitle }: PublicHeaderProps) {
  const location = useLocation();
  const isHomePage = location.pathname === '/';

  const handleNavClick = (id: string, e: React.MouseEvent) => {
    if (isHomePage && onScrollToSection) {
      e.preventDefault();
      onScrollToSection(id);
    }
  };

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="brand">
          <img src="/assets/lam/logo-rmbg.png" alt="TuteClass" className="brand-logo" />
          {brandTitle && <span className="brand-workspace-title">{brandTitle}</span>}
        </Link>

        <nav className="nav-links">
          {links ? (
            links.map((link) => (
              <NavLink key={`${link.to}-${link.label}`} to={link.to} end={link.end} className="nav-link-item">
                {link.icon && <span className="nav-link-icon">{link.icon}</span>}
                <span className="nav-link-label">{link.label}</span>
              </NavLink>
            ))
          ) : (
            <>
              <a href="/#s-solution" onClick={(e) => handleNavClick('s-solution', e)}>
                Tính năng
              </a>
              <a href="/#s-showcase" onClick={(e) => handleNavClick('s-showcase', e)}>
                Demo
              </a>
              <a href="/#s-start" onClick={(e) => handleNavClick('s-start', e)}>
                Bắt đầu
              </a>
            </>
          )}
        </nav>

        <div className="nav-actions">
          {actions ? (
            actions
          ) : (
            <>
              <Link to="/login" className="nav-login">
                Học sinh
              </Link>
              <Link to="/login" className="nav-login">
                Giáo viên
              </Link>
              <Link to="/register" className="nav-register">
                Bắt đầu miễn phí
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
