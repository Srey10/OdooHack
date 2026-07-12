import { useEffect, useState } from 'react';
import { api } from '../api';
import Icon from '../icons';
import { PageHeader, Loading, EmptyState, StatusBadge, money, titleCase } from '../ui';

const STATUS_BAR = {
  available: 'bg-emerald-500', allocated: 'bg-brand-500', reserved: 'bg-violet-500',
  under_maintenance: 'bg-amber-500', lost: 'bg-rose-500', retired: 'bg-slate-400', disposed: 'bg-slate-300',
};

export default function Reports() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/reports').then(setD).catch(() => setD(false)); }, []);
  if (d === null) return <Loading label="Compiling reports" />;
  if (d === false) return <div className="card"><EmptyState icon="chart" title="Couldn't load reports" /></div>;

  const totalAssets = d.byStatus.reduce((s, x) => s + x.c, 0);
  const totalValue = d.byDept.reduce((s, x) => s + (x.value || 0), 0);
  const maxCat = Math.max(1, ...d.byCategory.map(x => x.c));
  const maxUtil = Math.max(1, ...d.utilization.map(x => x.allocations));
  const maxHeat = Math.max(1, ...d.heatmap.map(x => x.count));

  return (
    <div>
      <PageHeader title="Reports & Analytics" subtitle="Portfolio health at a glance — composition, value, utilization and booking demand." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat icon="box" tone="brand" label="Total Assets" value={totalAssets} />
        <Stat icon="chart" tone="emerald" label="Portfolio Value" value={money(totalValue)} />
        <Stat icon="wrench" tone="amber" label="Maintenance Records" value={d.maintByCat.reduce((s, x) => s + x.c, 0)} />
        <Stat icon="box" tone="violet" label="Idle & Available" value={d.idle.length} />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Status composition */}
        <Panel title="Asset Status Composition" subtitle="Distribution across the lifecycle">
          <div className="flex h-3 rounded-full overflow-hidden mb-4">
            {d.byStatus.filter(s => s.c).map(s => <div key={s.status} className={STATUS_BAR[s.status] || 'bg-slate-300'} style={{ width: `${(s.c / totalAssets) * 100}%` }} title={`${titleCase(s.status)}: ${s.c}`} />)}
          </div>
          <div className="space-y-2.5">
            {d.byStatus.filter(s => s.c).sort((a, b) => b.c - a.c).map(s => (
              <div key={s.status} className="flex items-center gap-3 text-sm">
                <span className={`h-2.5 w-2.5 rounded-full ${STATUS_BAR[s.status] || 'bg-slate-300'}`} />
                <StatusBadge value={s.status} />
                <span className="ml-auto font-semibold text-slate-700 tabular-nums">{s.c}</span>
                <span className="text-xs text-slate-400 w-10 text-right tabular-nums">{Math.round((s.c / totalAssets) * 100)}%</span>
              </div>
            ))}
          </div>
        </Panel>

        {/* By category */}
        <Panel title="Assets by Category" subtitle="Register composition by type">
          <div className="space-y-3">
            {d.byCategory.map(c => (
              <div key={c.name}>
                <div className="flex justify-between text-sm mb-1"><span className="text-slate-600">{c.name}</span><span className="font-semibold text-slate-700 tabular-nums">{c.c}</span></div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-brand-500 rounded-full" style={{ width: `${(c.c / maxCat) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </Panel>

        {/* By department + value */}
        <Panel title="Value by Department" subtitle="Acquisition cost held per department">
          <div className="overflow-x-auto -mx-1">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wide text-slate-400"><th className="py-2 font-semibold">Department</th><th className="py-2 font-semibold text-right">Assets</th><th className="py-2 font-semibold text-right">Value</th></tr></thead>
              <tbody className="divide-y divide-slate-50">
                {d.byDept.map(x => (
                  <tr key={x.name}><td className="py-2.5 text-slate-700 font-medium">{x.name}</td><td className="py-2.5 text-right text-slate-600 tabular-nums">{x.c}</td><td className="py-2.5 text-right font-semibold text-slate-800 tabular-nums">{money(x.value)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {/* Utilization */}
        <Panel title="Most Utilized Assets" subtitle="Ranked by allocation frequency">
          {d.utilization.length === 0 ? <EmptyState icon="chart" title="No allocation data yet" /> : (
            <div className="space-y-3">
              {d.utilization.map(u => (
                <div key={u.tag}>
                  <div className="flex justify-between text-sm mb-1"><span className="text-slate-600 truncate">{u.name} <span className="text-slate-400">· {u.tag}</span></span><span className="font-semibold text-slate-700 tabular-nums">{u.allocations}</span></div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(u.allocations / maxUtil) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Maintenance by category */}
        <Panel title="Maintenance by Category" subtitle="Where repair demand concentrates">
          {d.maintByCat.length === 0 ? <EmptyState icon="wrench" title="No maintenance records" /> : (
            <div className="space-y-2.5">
              {d.maintByCat.map(m => (
                <div key={m.name} className="flex items-center gap-3 text-sm">
                  <Icon name="wrench" className="w-4 h-4 text-amber-500" />
                  <span className="text-slate-600">{m.name}</span>
                  <span className="ml-auto font-semibold text-slate-700 tabular-nums">{m.c}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Idle assets */}
        <Panel title="Idle Assets" subtitle="Available but never allocated">
          {d.idle.length === 0 ? <EmptyState icon="box" title="No idle assets" subtitle="Every available asset has seen use." /> : (
            <div className="flex flex-wrap gap-2">
              {d.idle.map(i => <span key={i.tag} className="pill bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15">{i.name} · {i.tag}</span>)}
            </div>
          )}
        </Panel>
      </div>

      {/* Booking heatmap */}
      <Panel title="Booking Demand by Hour" subtitle="When shared resources are reserved" className="mt-5">
        <div className="flex items-end gap-1 h-32">
          {d.heatmap.map(h => (
            <div key={h.hour} className="flex-1 flex flex-col items-center justify-end group">
              <div className="w-full rounded-t bg-brand-500/80 group-hover:bg-brand-600 transition-colors" style={{ height: `${(h.count / maxHeat) * 100}%`, minHeight: h.count ? '4px' : '0' }} title={`${h.hour}:00 — ${h.count} bookings`} />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-[10px] text-slate-400 mt-2"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div>
      </Panel>
    </div>
  );
}

function Stat({ icon, tone, label, value }) {
  const t = { brand: 'bg-brand-50 text-brand-600', emerald: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', violet: 'bg-violet-50 text-violet-600' }[tone];
  return (
    <div className="card p-4">
      <div className={`grid place-items-center h-9 w-9 rounded-lg ${t}`}><Icon name={icon} className="w-[18px] h-[18px]" /></div>
      <div className="mt-3 text-[22px] font-bold tracking-tight text-slate-900 tabular-nums">{value}</div>
      <div className="text-xs text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}

function Panel({ title, subtitle, children, className = '' }) {
  return (
    <div className={`card p-5 ${className}`}>
      <div className="mb-4"><div className="font-semibold text-slate-800">{title}</div>{subtitle && <div className="text-xs text-slate-400 mt-0.5">{subtitle}</div>}</div>
      {children}
    </div>
  );
}
