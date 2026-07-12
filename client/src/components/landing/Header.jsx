import { Link } from 'react-router-dom';
import { useAuth } from '../../store';
import { useLenisCtx } from '../../hooks/useLenis.jsx';
import styles from './Header.module.css';

export default function Header({ onDemoOpen, onMenuOpen }) {
  const { scrollTo } = useLenisCtx() || {};
  const { user } = useAuth() || {};

  const handleNavClick = (e, target) => {
    e.preventDefault();
    if (scrollTo) {
      scrollTo(target, { duration: 1.2 });
    } else {
      const el = document.querySelector(target);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className={styles.header}>
      {/* Left Nav */}
      <nav className={styles.leftNav}>
        <a href="#modules" onClick={(e) => handleNavClick(e, '#modules')} className={styles.navLink}>
          Modules
        </a>
        <a href="#platform" onClick={(e) => handleNavClick(e, '#platform')} className={styles.navLink}>
          Platform
        </a>
      </nav>

      {/* Center Brand */}
      <div className={styles.centerBrand}>
        <svg
          className={styles.brandMark}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="4" y="4" width="16" height="16" rx="4" />
          <circle cx="16" cy="8" r="1.6" fill="currentColor" stroke="none" />
          <path d="M9 15l3-3 3 3" />
        </svg>
        <span className={styles.brandName}>AssetFlow</span>
      </div>

      {/* Right nav group */}
      <div className={styles.rightNav}>
        {user ? (
          <Link to="/dashboard" className={styles.demoBtn} style={{ textDecoration: 'none' }}>
            Go to App
          </Link>
        ) : (
          <button onClick={onDemoOpen} className={styles.demoBtn}>
            Book a Demo
          </button>
        )}
        <button onClick={onMenuOpen} className={styles.burgerBtn} aria-label="Open menu">
          <span className={styles.burgerLine} />
          <span className={styles.burgerLine} />
        </button>
      </div>
    </header>
  );
}
