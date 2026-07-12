import { useEffect, useState } from 'react';
import { api } from '../api';
import Icon from '../icons';
import { PageHeader, Loading, EmptyState, StatusBadge, money, titleCase } from '../ui';
import styles from './Reports.module.css';

const STATUS_BAR_MAP = {
  available: styles.bar_available,
  allocated: styles.bar_allocated,
  reserved: styles.bar_reserved,
  under_maintenance: styles.bar_under_maintenance,
  lost: styles.bar_lost,
  retired: styles.bar_retired,
  disposed: styles.bar_disposed,
};

export default function Reports() {
  const [d, setD] = useState(null);
  
  useEffect(() => {
    api
      .get('/reports')
      .then(setD)
      .catch(() => setD(false));
  }, []);

  if (d === null) return <Loading label="Compiling reports" />;
  if (d === false) return <div className={styles.card}><EmptyState icon="chart" title="Couldn't load reports" /></div>;

  const totalAssets = d.byStatus.reduce((s, x) => s + x.c, 0);
  const totalValue = d.byDept.reduce((s, x) => s + (x.value || 0), 0);
  const maxCat = Math.max(1, ...d.byCategory.map((x) => x.c));
  const maxUtil = Math.max(1, ...d.utilization.map((x) => x.allocations));
  const maxHeat = Math.max(1, ...d.heatmap.map((x) => x.count));

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        subtitle="Portfolio health at a glance — composition, value, utilization and booking demand."
      />

      <div className={styles.statsGrid}>
        <Stat icon="box" tone="brand" label="Total Assets" value={totalAssets} />
        <Stat icon="chart" tone="emerald" label="Portfolio Value" value={money(totalValue)} />
        <Stat
          icon="wrench"
          tone="amber"
          label="Maintenance Records"
          value={d.maintByCat.reduce((s, x) => s + x.c, 0)}
        />
        <Stat icon="box" tone="violet" label="Idle & Available" value={d.idle.length} />
      </div>

      <div className={styles.panelsGrid}>
        {/* Status composition */}
        <Panel title="Asset Status Composition" subtitle="Distribution across the lifecycle">
          <div style={{ display: 'flex', height: '0.75rem', borderRadius: 'var(--radius-pill)', overflow: 'hidden', marginBottom: '1rem' }}>
            {d.byStatus
              .filter((s) => s.c)
              .map((s) => {
                const barCls = STATUS_BAR_MAP[s.status] || '';
                return (
                  <div
                    key={s.status}
                    className={barCls}
                    style={{ width: `${(s.c / totalAssets) * 100}%` }}
                    title={`${titleCase(s.status)}: ${s.c}`}
                  />
                );
              })}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {d.byStatus
              .filter((s) => s.c)
              .sort((a, b) => b.c - a.c)
              .map((s) => {
                const barCls = STATUS_BAR_MAP[s.status] || '';
                return (
                  <div key={s.status} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem' }}>
                    <span className={barCls} style={{ width: '0.625rem', height: '0.625rem', borderRadius: '50%' }} />
                    <StatusBadge value={s.status} />
                    <span style={{ marginLeft: 'auto', fontWeight: 600, color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>{s.c}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--ink-soft)', width: '2.5rem', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                      {Math.round((s.c / totalAssets) * 100)}%
                    </span>
                  </div>
                );
              })}
          </div>
        </Panel>

        {/* By category */}
        <Panel title="Assets by Category" subtitle="Register composition by type">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {d.byCategory.map((c) => (
              <div key={c.name}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                  <span style={{ color: 'var(--ink)' }}>{c.name}</span>
                  <span style={{ fontWeight: 600, color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>{c.c}</span>
                </div>
                <div className={styles.progressTrack}>
                  <div className={styles.progressFill} style={{ width: `${(c.c / maxCat) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        {/* By department + value */}
        <Panel title="Value by Department" subtitle="Acquisition cost held per department">
          <div style={{ overflowX: 'auto', margin: '0 -0.25rem' }}>
            <table style={{ width: '100%', fontSize: '0.875rem', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--ink-soft)', borderBottom: '1px solid var(--hairline)' }}>
                  <th style={{ padding: '0.5rem 0', fontWeight: 600 }}>Department</th>
                  <th style={{ padding: '0.5rem 0', fontWeight: 600, textAlign: 'right' }}>Assets</th>
                  <th style={{ padding: '0.5rem 0', fontWeight: 600, textAlign: 'right' }}>Value</th>
                </tr>
              </thead>
              <tbody style={{ divideY: 'none' }}>
                {d.byDept.map((x) => (
                  <tr key={x.name} style={{ borderBottom: '1px solid var(--hairline)' }}>
                    <td style={{ padding: '0.625rem 0', color: 'var(--ink)', fontWeight: 500 }}>{x.name}</td>
                    <td style={{ padding: '0.625rem 0', textAlign: 'right', color: 'var(--ink-soft)', fontVariantNumeric: 'tabular-nums' }}>{x.c}</td>
                    <td style={{ padding: '0.625rem 0', textAlign: 'right', fontWeight: 600, color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>
                      {money(x.value)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {/* Utilization */}
        <Panel title="Most Utilized Assets" subtitle="Ranked by allocation frequency">
          {d.utilization.length === 0 ? (
            <EmptyState icon="chart" title="No allocation data yet" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {d.utilization.map((u) => (
                <div key={u.tag}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {u.name}{' '}
                      <span style={{ color: 'var(--ink-soft)' }}>· {u.tag}</span>
                    </span>
                    <span style={{ fontWeight: 600, color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>{u.allocations}</span>
                  </div>
                  <div className={styles.progressTrack}>
                    <div className={styles.progressFillGreen} style={{ width: `${(u.allocations / maxUtil) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Maintenance by category */}
        <Panel title="Maintenance by Category" subtitle="Where repair demand concentrates">
          {d.maintByCat.length === 0 ? (
            <EmptyState icon="wrench" title="No maintenance records" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {d.maintByCat.map((m) => (
                <div key={m.name} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.875rem' }}>
                  <Icon name="wrench" style={{ width: '1rem', height: '1rem', color: 'var(--status-maintenance)' }} />
                  <span style={{ color: 'var(--ink)' }}>{m.name}</span>
                  <span style={{ marginLeft: 'auto', fontWeight: 600, color: 'var(--ink)', fontVariantNumeric: 'tabular-nums' }}>{m.c}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Idle assets */}
        <Panel title="Idle Assets" subtitle="Available but never allocated">
          {d.idle.length === 0 ? (
            <EmptyState icon="box" title="No idle assets" subtitle="Every available asset has seen use." />
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {d.idle.map((i) => (
                <span
                  key={i.tag}
                  className="pill"
                  style={{
                    backgroundColor: 'var(--surface)',
                    color: 'var(--ink-soft)',
                    fontSize: '0.75rem',
                    border: '1px solid var(--hairline)',
                  }}
                >
                  {i.name} · {i.tag}
                </span>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Booking heatmap */}
      <Panel title="Booking Demand by Hour" subtitle="When shared resources are reserved" className="mt-5">
        <div className={styles.heatmapContainer}>
          {d.heatmap.map((h) => (
            <div key={h.hour} className={styles.heatmapBarWrapper}>
              <div
                className={styles.heatmapBar}
                style={{
                  height: `${(h.count / maxHeat) * 100}%`,
                  minHeight: h.count ? '4px' : '0',
                }}
                title={`${h.hour}:00 — ${h.count} bookings`}
              />
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.625rem', color: 'var(--ink-soft)', marginTop: '0.5rem' }}>
          <span>00:00</span>
          <span>06:00</span>
          <span>12:00</span>
          <span>18:00</span>
          <span>23:00</span>
        </div>
      </Panel>
    </div>
  );
}

function Stat({ icon, tone, label, value }) {
  const toneClass = styles[`tone_${tone}`] || styles.tone_brand;
  return (
    <div className={styles.statCard}>
      <div className={`${styles.statIconWrapper} ${toneClass}`}>
        <Icon name={icon} style={{ width: '1.125rem', height: '1.125rem' }} />
      </div>
      <div className={styles.statValue}>{value}</div>
      <div className={styles.statLabel}>{label}</div>
    </div>
  );
}

function Panel({ title, subtitle, children, className = '' }) {
  return (
    <div className={`${styles.panel} ${className}`}>
      <div className={styles.panelHeader}>
        <div className={styles.panelTitle}>{title}</div>
        {subtitle && <div className={styles.panelSubtitle}>{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}
