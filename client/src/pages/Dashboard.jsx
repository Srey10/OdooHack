import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../store';
import Icon from '../icons';
import { PageHeader, Loading, Avatar, fmtDate } from '../ui';
import styles from './Dashboard.module.css';

const KPI_DEFS = [
  { key: 'available', label: 'Assets Available', icon: 'box', tone: 'emerald' },
  { key: 'allocated', label: 'Assets Allocated', icon: 'transfer', tone: 'brand' },
  { key: 'maintenance_today', label: 'Maintenance Active', icon: 'wrench', tone: 'amber' },
  { key: 'active_bookings', label: 'Active Bookings', icon: 'calendar', tone: 'violet' },
  { key: 'pending_transfers', label: 'Pending Transfers', icon: 'clock', tone: 'slate' },
  { key: 'upcoming_returns', label: 'Upcoming Returns', icon: 'refresh', tone: 'brand' },
];

const QUICK = [
  {
    label: 'Register Asset',
    desc: 'Add a new asset to the directory',
    icon: 'plus',
    to: '/assets?new=1',
    roles: ['admin', 'asset_manager'],
  },
  { label: 'Book Resource', desc: 'Reserve a room, vehicle or device', icon: 'calendar', to: '/booking' },
  { label: 'Raise Maintenance', desc: 'Report an issue for approval', icon: 'wrench', to: '/maintenance?new=1' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/dashboard')
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) return <Loading label="Building your snapshot" />;

  const quick = QUICK.filter((q) => !q.roles || q.roles.includes(user.role));

  return (
    <div>
      <PageHeader
        title={`Good ${greeting()}, ${user.name.split(' ')[0]}`}
        subtitle="Here's a real-time snapshot of your organization's assets and resources."
      />

      {/* KPI Row */}
      <div className={styles.kpiGrid}>
        {KPI_DEFS.map((k) => {
          const toneClass = styles[`tone_${k.tone}`] || styles.tone_slate;
          return (
            <div key={k.key} className={styles.kpiCard}>
              <div className={`${styles.kpiIconWrapper} ${toneClass}`}>
                <Icon name={k.icon} style={{ width: '1.125rem', height: '1.125rem' }} />
              </div>
              <div className={styles.kpiValue}>{data.kpis[k.key] ?? 0}</div>
              <div className={styles.kpiLabel}>{k.label}</div>
            </div>
          );
        })}
      </div>

      <div className={styles.sectionsGrid}>
        {/* Overdue Returns */}
        <div className={styles.sectionCard}>
          <div className={styles.sectionHeader}>
            <div className={styles.headerLeft}>
              <span className={`${styles.headerIcon} ${styles.headerIconRose}`}>
                <Icon name="alert" style={{ width: '1.125rem', height: '1.125rem' }} />
              </span>
              <div>
                <div className={styles.headerTitleText}>Overdue Returns</div>
                <div className={styles.headerSubtitleText}>Past their expected return date</div>
              </div>
            </div>
            <span className={styles.badgeCount}>{data.overdue.length}</span>
          </div>

          {data.overdue.length === 0 ? (
            <div className={styles.emptyText}>No overdue returns. Everything's on track.</div>
          ) : (
            <div className={styles.list}>
              {data.overdue.map((a) => (
                <button
                  key={a.id}
                  onClick={() => navigate('/allocation')}
                  className={styles.listItem}
                >
                  <Avatar name={a.user_name} size="sm" />
                  <div className={styles.itemContent}>
                    <div className={styles.itemTitle}>
                      {a.asset_name}{' '}
                      <span style={{ color: 'var(--ink-soft)', fontWeight: 'normal' }}>
                        · {a.tag}
                      </span>
                    </div>
                    <div className={styles.itemSubtitle}>Held by {a.user_name || 'department'}</div>
                  </div>
                  <div className={styles.itemMeta}>
                    <div className={styles.itemMetaTitle}>Due {fmtDate(a.expected_return_date)}</div>
                    <div className={styles.itemMetaSubtitle}>
                      {overdueDays(a.expected_return_date)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div className={styles.quickActionsCard}>
          <div className={styles.quickActionsTitle}>Quick Actions</div>
          <div className={styles.quickActionsSubtitle}>Jump straight into common tasks.</div>
          <div className={styles.quickActionsList}>
            {quick.map((q) => (
              <button
                key={q.label}
                onClick={() => navigate(q.to)}
                className={styles.quickActionBtn}
              >
                <span className={styles.quickActionIcon}>
                  <Icon name={q.icon} style={{ width: '1.125rem', height: '1.125rem', color: '#fff' }} />
                </span>
                <span className={styles.quickActionContent}>
                  <span className={styles.quickActionLabel}>{q.label}</span>
                  <span className={styles.quickActionDesc}>{q.desc}</span>
                </span>
                <Icon
                  name="arrowRight"
                  className={styles.quickActionArrow}
                  style={{ width: '1rem', height: '1rem' }}
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming returns */}
      <div className={styles.upcomingReturnsCard}>
        <div className={styles.sectionHeader}>
          <div className={styles.headerLeft}>
            <span className={`${styles.headerIcon} ${styles.headerIconBrand}`}>
              <Icon name="refresh" style={{ width: '1.125rem', height: '1.125rem' }} />
            </span>
            <div>
              <div className={styles.headerTitleText}>Upcoming Returns</div>
              <div className={styles.headerSubtitleText}>Due soon — not yet overdue</div>
            </div>
          </div>
        </div>

        {data.upcoming.length === 0 ? (
          <div className={styles.emptyText}>Nothing due soon.</div>
        ) : (
          <div className={styles.upcomingGrid}>
            {data.upcoming.map((a) => (
              <div key={a.id} className={styles.upcomingCard}>
                <div className={styles.upcomingTagRow}>
                  <Icon
                    name="tag"
                    className={styles.upcomingTagIcon}
                    style={{ width: '0.875rem', height: '0.875rem' }}
                  />
                  {a.tag}
                </div>
                <div className={styles.upcomingTitle}>{a.asset_name}</div>
                <div className={styles.upcomingFooter}>
                  <div className={styles.upcomingUser}>
                    <Avatar name={a.user_name} size="sm" />{' '}
                    <span>{(a.user_name || 'Dept').split(' ')[0]}</span>
                  </div>
                  <div className={styles.upcomingDate}>{fmtDate(a.expected_return_date)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
}

function overdueDays(d) {
  const days = Math.floor(
    (Date.now() - new Date(d.replace(' ', 'T')).getTime()) / 86400000
  );
  return days <= 0 ? 'today' : `${days} day${days > 1 ? 's' : ''} overdue`;
}
