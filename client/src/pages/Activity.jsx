import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import Icon from '../icons';
import { PageHeader, Loading, EmptyState, Avatar, roleLabel, timeAgo, fmtDateTime } from '../ui';
import styles from './Activity.module.css';

const ICON_FOR = (action) => {
  if (action.includes('alloc')) return { name: 'transfer', tone: 'brand' };
  if (action.includes('transfer')) return { name: 'transfer', tone: 'violet' };
  if (action.includes('return')) return { name: 'refresh', tone: 'emerald' };
  if (action.includes('book')) return { name: 'calendar', tone: 'violet' };
  if (action.includes('maintenance')) return { name: 'wrench', tone: 'amber' };
  if (action.includes('audit')) return { name: 'audit', tone: 'brand' };
  if (action.includes('registered') || action.includes('asset')) return { name: 'box', tone: 'slate' };
  if (action.includes('role') || action.includes('signup')) return { name: 'user', tone: 'emerald' };
  if (action.includes('created') || action.includes('department') || action.includes('category')) return { name: 'building', tone: 'slate' };
  return { name: 'activity', tone: 'slate' };
};

export default function Activity() {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  useEffect(() => { api.get('/activity').then(setRows); }, []);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const t = q.trim().toLowerCase();
    if (!t) return rows;
    return rows.filter(r => (r.detail || '').toLowerCase().includes(t) || (r.user_name || '').toLowerCase().includes(t) || (r.action || '').toLowerCase().includes(t));
  }, [rows, q]);

  const groups = useMemo(() => {
    const map = {};
    filtered.forEach(r => { const key = (r.created_at || '').slice(0, 10); (map[key] = map[key] || []).push(r); });
    return Object.entries(map).sort(([a], [b]) => b.localeCompare(a));
  }, [filtered]);

  const dayLabel = (key) => {
    const today = new Date().toISOString().slice(0, 10);
    const yst = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (key === today) return 'Today';
    if (key === yst) return 'Yesterday';
    return new Date(key + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', day: '2-digit', month: 'long' });
  };

  return (
    <div>
      <PageHeader title="Activity Log" subtitle="A complete, chronological audit trail of every action across the platform." />

      <div className={styles.searchWrapper} style={{ marginBottom: '1.25rem', maxWidth: '28rem' }}>
        <Icon name="search" className={styles.searchIcon} style={{ width: '1rem', height: '1rem' }} />
        <input className={styles.searchInput} style={{ paddingLeft: '2.5rem' }} placeholder="Search actions, people or assets…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {!rows ? <Loading /> : filtered.length === 0 ? (
        <div className={styles.card}>
          <EmptyState icon="activity" title="No activity found" subtitle={q ? 'Try a different search term.' : 'Actions will appear here as people use the platform.'} />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {groups.map(([day, items]) => (
            <div key={day}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--ink-soft)', marginBottom: '0.75rem' }}>
                {dayLabel(day)}
              </div>
              <div className={styles.card}>
                {items.map(r => {
                  const ic = ICON_FOR(r.action);
                  const toneClass = styles[`tone_${ic.tone}`] || styles.tone_slate;
                  return (
                    <div key={r.id} className={styles.itemRow}>
                      <span className={`${styles.iconBox} ${toneClass}`}>
                        <Icon name={ic.name} style={{ width: '1.125rem', height: '1.125rem' }} />
                      </span>
                      <div className={styles.itemBody}>
                        <div className={styles.itemDetail}>{r.detail || r.action.replace(/_/g, ' ')}</div>
                        <div className={styles.itemMeta}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
                            <Avatar name={r.user_name} size="sm" />
                            {r.user_name || 'System'}
                          </span>
                          {r.role && <span style={{ color: 'var(--hairline)' }}>· {roleLabel(r.role)}</span>}
                        </div>
                      </div>
                      <span className={styles.itemTime} title={fmtDateTime(r.created_at)}>{timeAgo(r.created_at)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
