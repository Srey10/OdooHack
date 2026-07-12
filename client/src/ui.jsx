import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from './icons';
import { springConfigs } from './motion';
import styles from './ui.module.css';

/* ------------------------------- formatting ------------------------------- */
export const money = (n) =>
  n ? '$' + Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 }) : '—';

export const titleCase = (s) =>
  (s || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function fmtDate(s) {
  if (!s) return '—';
  const d = new Date(s.replace(' ', 'T'));
  if (isNaN(d)) return s;
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtDateTime(s) {
  if (!s) return '—';
  const d = new Date(s.replace(' ', 'T'));
  if (isNaN(d)) return s;
  return d.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(s) {
  if (!s) return '';
  const d = new Date(s.replace(' ', 'T'));
  const secs = Math.floor((Date.now() - d.getTime()) / 1000);
  if (secs < 60) return 'just now';
  const m = Math.floor(secs / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const dd = Math.floor(h / 24);
  if (dd < 30) return `${dd}d ago`;
  return fmtDate(s);
}

export const initials = (name) =>
  (name || '?')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/* --------------------------------- badges --------------------------------- */
export function StatusBadge({ value }) {
  const normalized = (value || '').toLowerCase();
  const cls = styles[normalized] || '';
  return <span className={`${styles.badge} ${cls}`}>{titleCase(value)}</span>;
}

export function Priority({ value }) {
  const normalized = (value || '').toLowerCase();
  const cls = styles[`pri_${normalized}`] || '';
  return (
    <span className={`${styles.priority} ${cls}`}>
      <span className={styles.dot} />
      {titleCase(value)}
    </span>
  );
}

const ROLE_LABEL = {
  admin: 'Admin',
  asset_manager: 'Asset Manager',
  dept_head: 'Dept. Head',
  employee: 'Employee',
};
export const roleLabel = (r) => ROLE_LABEL[r] || titleCase(r);

export function Avatar({ name, size = 'md' }) {
  const sizeCls = styles[`avatar_${size}`] || styles.avatar_md;
  const colors = [
    { bg: 'rgba(255, 106, 61, 0.1)', color: 'var(--brand)' },
    { bg: 'rgba(47, 158, 91, 0.1)', color: 'var(--status-available)' },
    { bg: 'rgba(138, 92, 246, 0.1)', color: 'var(--status-reserved)' },
    { bg: 'rgba(217, 154, 27, 0.1)', color: 'var(--status-maintenance)' },
    { bg: 'rgba(214, 69, 69, 0.1)', color: 'var(--status-lost)' },
  ];
  const color = colors[(name || '').length % colors.length];

  return (
    <span
      className={`${styles.avatar} ${sizeCls}`}
      style={{ backgroundColor: color.bg, color: color.color }}
    >
      {initials(name)}
    </span>
  );
}

/* ---------------------------------- form ---------------------------------- */
export function Field({ label, children, hint, required }) {
  return (
    <label className={styles.field}>
      {label && (
        <span className={styles.fieldLabel}>
          {label}
          {required && <span style={{ color: 'var(--status-lost)' }}> *</span>}
        </span>
      )}
      {children}
      {hint && <span className={styles.fieldHint}>{hint}</span>}
    </label>
  );
}

export function Select({ children, ...props }) {
  return (
    <div className={styles.selectWrapper}>
      <select {...props} className={styles.selectInput}>
        {children}
      </select>
      <Icon
        name="chevron"
        style={{
          width: '1rem',
          height: '1rem',
          position: 'absolute',
          right: '0.875rem',
          top: '50%',
          transform: 'translateY(-50%)',
          color: 'var(--ink-soft)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}

/* --------------------------------- layout --------------------------------- */
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className={styles.pageHeader}>
      <div>
        <h1 className={styles.headerTitle}>{title}</h1>
        {subtitle && <p className={styles.headerSubtitle}>{subtitle}</p>}
      </div>
      {children && <div className={styles.headerActions}>{children}</div>}
    </div>
  );
}

export function Spinner({ className = '' }) {
  return (
    <svg
      className={`${styles.spinner} ${className}`}
      style={{ width: '1.25rem', height: '1.25rem' }}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" style={{ opacity: 0.2 }} />
      <path
        d="M22 12a10 10 0 0 1-10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Loading({ label = 'Loading' }) {
  return (
    <div className={styles.loadingWrapper}>
      <Spinner /> {label}…
    </div>
  );
}

export function EmptyState({ icon = 'box', title, subtitle, action }) {
  return (
    <div className={styles.emptyState}>
      <div className={styles.emptyIconWrapper}>
        <Icon name={icon} style={{ width: '1.75rem', height: '1.75rem' }} />
      </div>
      <p className={styles.emptyTitle}>{title}</p>
      {subtitle && <p className={styles.emptySubtitle}>{subtitle}</p>}
      {action && <div className={styles.emptyAction}>{action}</div>}
    </div>
  );
}

/* --------------------------------- modal ---------------------------------- */
export function Modal({ open, onClose, title, subtitle, children, footer, wide }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', h);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className={styles.modalOverlay}>
          {/* Backdrop */}
          <motion.div
            className={styles.modalBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={springConfigs.modalBackdrop}
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            className={`${styles.modalPanel} ${wide ? styles.modalWide : ''}`}
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 28, scale: 0.96 }}
            transition={springConfigs.modalPanel}
          >
            <div className={styles.modalHeader}>
              <div>
                <h3 className={styles.modalTitle}>{title}</h3>
                {subtitle && <p className={styles.modalSubtitle}>{subtitle}</p>}
              </div>
              <button onClick={onClose} className={styles.modalCloseBtn} aria-label="Close modal">
                <Icon name="x" style={{ width: '1.25rem', height: '1.25rem' }} />
              </button>
            </div>
            <div className={styles.modalBody}>{children}</div>
            {footer && <div className={styles.modalFooter}>{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------------- table ---------------------------------- */
export function Table({ columns, children }) {
  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th
                key={i}
                className={`${styles.th} ${c.right ? styles.thRight : ''}`}
                style={c.width ? { width: c.width } : undefined}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className={styles.tabsContainer}>
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={`${styles.tabBtn} ${active === t.value ? styles.tabActive : ''}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
