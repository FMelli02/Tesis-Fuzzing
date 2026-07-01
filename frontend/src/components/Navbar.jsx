import { Link, useLocation } from 'react-router-dom';

export default function Navbar() {
  const { pathname } = useLocation();

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">
        <div className="navbar-logo-icon">F</div>
        <span className="navbar-logo-name">FuzzDash</span>
      </Link>

      <div className="navbar-nav">
        <Link to="/" className={`nav-link ${pathname === '/' ? 'active' : ''}`}>
          Escaneos
        </Link>
      </div>

      <div className="navbar-right">
        <span className="navbar-badge">ZAP · ffuf · SQLMap · n8n</span>
        <a
          href="https://github.com/FMelli02/Tesis-Fuzzing"
          target="_blank"
          rel="noreferrer"
          className="nav-link"
          style={{ fontSize: 12 }}
        >
          GitHub ↗
        </a>
      </div>
    </nav>
  );
}
