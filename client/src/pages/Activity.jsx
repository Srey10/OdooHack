import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import Icon from '../icons';
import { PageHeader, Loading, EmptyState, Avatar, roleLabel, timeAgo, fmtDateTime } from '../ui';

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
const TONE = { brand: 'bg-brand-50 text-brand-600', emerald: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', violet: 'bg-violet-50 text-violet-600', slate: 'bg-slate-100 text-slate-500' };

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

      <div className="relative mb-5 max-w-md">
        <Icon name="search" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input !pl-10" placeholder="Search actions, people or assets…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {!rows ? <Loading /> : filtered.length === 0 ? (
        <div className="card"><EmptyState icon="activity" title="No activity found" subtitle={q ? 'Try a different search term.' : 'Actions will appear here as people use the platform.'} /></div>
      ) : (
        <div className="space-y-6">
          {groups.map(([day, items]) => (
            <div key={day}>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3">{dayLabel(day)}</div>
              <div className="card divide-y divide-slate-50">
                {items.map(r => {
                  const ic = ICON_FOR(r.action);
                  return (
                    <div key={r.id} className="flex items-start gap-3.5 px-5 py-3.5">
                      <span className={`grid place-items-center h-9 w-9 rounded-lg flex-shrink-0 ${TONE[ic.tone]}`}><Icon name={ic.name} className="w-[18px] h-[18px]" /></span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm text-slate-700">{r.detail || r.action.replace(/_/g, ' ')}</div>
                        <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                          <span className="inline-flex items-center gap-1.5"><Avatar name={r.user_name} size="sm" />{r.user_name || 'System'}</span>
                          {r.role && <span className="text-slate-300">· {roleLabel(r.role)}</span>}
                        </div>
                      </div>
                      <span className="text-xs text-slate-400 whitespace-nowrap flex-shrink-0" title={fmtDateTime(r.created_at)}>{timeAgo(r.created_at)}</span>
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
