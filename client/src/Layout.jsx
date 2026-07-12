import { useEffect, useState, useRef } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { useAuth } from './store';
import { api } from './api';
import Icon from './icons';
import { Avatar, roleLabel, timeAgo } from './ui';
import styles from './Layout.module.css';

const NAV = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', section: 'Overview' },
  { to: '/dashboard', label: 'Overview', icon: 'activity', section: 'Overview' },
  { to: '/organization', label: 'Organization', icon: 'building', roles: ['admin'], section: 'Admin' },
  { to: '/assets', label: 'Assets', icon: 'box', section: 'Assets' },
  { to: '/allocation', label: 'Allocation & Transfers', icon: 'transfer', section: 'Assets' },
  { to: '/booking', label: 'Resource Booking', icon: 'calendar', section: 'Resources' },
  { to: '/maintenance', label: 'Maintenance', icon: 'wrench', section: 'Operations' },
  { to: '/audit', label: 'Audits', icon: 'audit', section: 'Operations' },
  { to: '/reports', label: 'Reports', icon: 'chart', roles: ['admin', 'asset_manager', 'dept_head'], section: 'Insights' },
  { to: '/activity', label: 'Activity & Logs', icon: 'activity', section: 'Insights' },
];

function Logo() {
  return (
    <div className={styles.logoWrapper}>
      <div className={styles.logoIcon}>
        <Icon name="activity" style={{ width: '1.25rem', height: '1.25rem', color: '#fff' }} strokeWidth={2.2} />
      </div>
      <div className={styles.logoText}>
        <span className={styles.logoTitle}>AssetFlow</span>
        <span className={styles.logoSubtitle}>Resource ERP</span>
      </div>
    </div>
  );
}

function Notifications() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const ref = useRef();
  const navigate = useNavigate();

  const load = () =>
    api
      .get('/notifications')
      .then(setItems)
      .catch(() => {});

  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const unread = items.filter((i) => !i.read).length;
  const markAll = () => api.post('/notifications/read', {}).then(load);
  const go = (n) => {
    api.post('/notifications/read', { id: n.id }).then(load);
    if (n.link) navigate(n.link);
    setOpen(false);
  };

  return (
    <div className={styles.notifWrapper} ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className={styles.notifBtn} aria-label="Notifications">
        <Icon name="bell" style={{ width: '1.25rem', height: '1.25rem' }} />
        {unread > 0 && <span className={styles.badgeCount}>{unread}</span>}
      </button>
      {open && (
        <div className={styles.notifDropdown}>
          <div className={styles.notifDropdownHeader}>
            <span className={styles.notifTitle}>Notifications</span>
            {unread > 0 && (
              <button onClick={markAll} className={styles.markReadBtn}>
                Mark all read
              </button>
            )}
          </div>
          <div className={styles.notifList}>
            {items.length === 0 && <div className={styles.emptyNotif}>You're all caught up.</div>}
            {items.map((n) => (
              <button
                key={n.id}
                onClick={() => go(n)}
                className={`${styles.notifItem} ${!n.read ? styles.notifUnread : ''}`}
              >
                <span className={!n.read ? styles.unreadDot : styles.readDot} />
                <span className={styles.notifBody}>
                  <span className={styles.notifMessage}>{n.message}</span>
                  <span className={styles.notifTime}>{timeAgo(n.created_at)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  return (
    <div className={styles.userMenuWrapper} ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className={styles.userMenuBtn}>
        <Avatar name={user.name} size="sm" />
        <span className={styles.userInfo}>
          <span className={styles.userName}>{user.name}</span>
          <span className={styles.userRole}>{roleLabel(user.role)}</span>
        </span>
        <Icon name="chevron" style={{ width: '1rem', height: '1rem', color: 'var(--ink-soft)' }} />
      </button>
      {open && (
        <div className={styles.userDropdown}>
          <div className={styles.userDropdownHeader}>
            <div className={styles.userDropdownName}>{user.name}</div>
            <div className={styles.userDropdownEmail}>{user.email}</div>
          </div>
          <button onClick={logout} className={styles.signOutBtn}>
            <Icon name="logout" style={{ width: '1.1rem', height: '1.1rem' }} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const nav = NAV.filter((n) => !n.roles || n.roles.includes(user.role));

  // Group nav items by section
  const sections = {};
  nav.forEach((item) => {
    if (!sections[item.section]) sections[item.section] = [];
    sections[item.section].push(item);
  });

  return (
    <div className={styles.layoutWrapper}>
      {/* Sidebar */}
      <aside
        className={`${styles.sidebar} ${
          mobileOpen ? styles.sidebarVisible : styles.sidebarHidden
        }`}
      >
        <div className={styles.sidebarHeader}>
          <Link to="/" style={{ textDecoration: 'none', display: 'block', width: '100%' }}>
            <Logo />
          </Link>
        </div>
        <nav className={styles.sidebarNav}>
          {Object.entries(sections).map(([sectionName, items]) => (
            <div key={sectionName} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <span className={styles.navSectionLabel}>{sectionName}</span>
              {items.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                  }
                >
                  <Icon name={n.icon} style={{ width: '1.125rem', height: '1.125rem' }} />{' '}
                  {n.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className={styles.sidebarFooter}>
          <div className={styles.roleInfoBox}>
            <div className={styles.roleLabel}>
              <Icon name="shield" style={{ width: '1rem', height: '1rem' }} /> {roleLabel(user.role)}
            </div>
            <p className={styles.roleText}>
              Role-based access is enforced across every module.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className={styles.mobileOverlay} onClick={() => setMobileOpen(false)} />
      )}

      {/* Main Container */}
      <div className={styles.mainContainer}>
        <header className={styles.header}>
          <button className={styles.menuToggleBtn} onClick={() => setMobileOpen(true)}>
            <Icon name="menu" style={{ width: '1.25rem', height: '1.25rem' }} />
          </button>
          <div className={styles.headerSub}>
            Enterprise Asset &amp; Resource Management
          </div>
          <div className={styles.headerRight}>
            <Notifications />
            <div className={styles.divider} />
            <UserMenu />
          </div>
        </header>
        <main className={styles.main}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
