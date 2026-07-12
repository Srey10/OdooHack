import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../store';
import Icon from '../icons';
import { PageHeader, Loading, Avatar, StatusBadge, fmtDate, timeAgo } from '../ui';

const KPI_DEFS = [
  { key: 'available', label: 'Assets Available', icon: 'box', tone: 'emerald' },
  { key: 'allocated', label: 'Assets Allocated', icon: 'transfer', tone: 'brand' },
  { key: 'maintenance_today', label: 'Maintenance Active', icon: 'wrench', tone: 'amber' },
  { key: 'active_bookings', label: 'Active Bookings', icon: 'calendar', tone: 'violet' },
  { key: 'pending_transfers', label: 'Pending Transfers', icon: 'clock', tone: 'slate' },
  { key: 'upcoming_returns', label: 'Upcoming Returns', icon: 'refresh', tone: 'brand' },
];
const TONE = {
  emerald: 'bg-emerald-50 text-emerald-600', brand: 'bg-brand-50 text-brand-600',
  amber: 'bg-amber-50 text-amber-600', violet: 'bg-violet-50 text-violet-600', slate: 'bg-slate-100 text-slate-500',
};

const QUICK = [
  { label: 'Register Asset', desc: 'Add a new asset to the directory', icon: 'plus', to: '/assets?new=1', roles: ['admin', 'asset_manager'] },
  { label: 'Book Resource', desc: 'Reserve a room, vehicle or device', icon: 'calendar', to: '/booking' },
  { label: 'Raise Maintenance', desc: 'Report an issue for approval', icon: 'wrench', to: '/maintenance?new=1' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const navigate = useNavigate();
  useEffect(() => { api.get('/dashboard').then(setData).catch(() => {}); }, []);
  if (!data) return <Loading label="Building your snapshot" />;
  const quick = QUICK.filter(q => !q.roles || q.roles.includes(user.role));

  return (
    <div>
      <PageHeader title={`Good ${greeting()}, ${user.name.split(' ')[0]}`} subtitle="Here's a real-time snapshot of your organization's assets and resources." />

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {KPI_DEFS.map(k => (
          <div key={k.key} className="card p-4 hover:shadow-lift transition-shadow">
            <div className={`grid place-items-center h-9 w-9 rounded-lg ${TONE[k.tone]}`}><Icon name={k.icon} className="w-[18px] h-[18px]" /></div>
            <div className="mt-3 text-[26px] font-bold tracking-tight text-slate-900 tabular-nums">{data.kpis[k.key] ?? 0}</div>
            <div className="text-xs text-slate-500 mt-0.5">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mt-6">
        {/* Overdue */}
        <div className="card lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <span className="grid place-items-center h-8 w-8 rounded-lg bg-rose-50 text-rose-600"><Icon name="alert" className="w-4.5 h-4.5" /></span>
              <div><div className="font-semibold text-slate-800">Overdue Returns</div><div className="text-xs text-slate-400">Past their expected return date</div></div>
            </div>
            <span className="pill bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-600/20">{data.overdue.length}</span>
          </div>
          {data.overdue.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-400">No overdue returns. Everything's on track.</div>
          ) : (
            <div className="divide-y divide-slate-50">
              {data.overdue.map(a => (
                <button key={a.id} onClick={() => navigate('/allocation')} className="w-full flex items-center gap-3 px-5 py-3 hover:bg-slate-50 text-left">
                  <Avatar name={a.user_name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-800 truncate">{a.asset_name} <span className="text-slate-400 font-normal">· {a.tag}</span></div>
                    <div className="text-xs text-slate-400">Held by {a.user_name || 'department'}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-semibold text-rose-600">Due {fmtDate(a.expected_return_date)}</div>
                    <div className="text-[11px] text-slate-400">{overdueDays(a.expected_return_date)}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div className="card p-5">
          <div className="font-semibold text-slate-800 mb-1">Quick Actions</div>
          <div className="text-xs text-slate-400 mb-4">Jump straight into common tasks.</div>
          <div className="space-y-2.5">
            {quick.map(q => (
              <button key={q.label} onClick={() => navigate(q.to)} className="w-full flex items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3 hover:border-brand-300 hover:bg-brand-50/40 transition-colors text-left">
                <span className="grid place-items-center h-9 w-9 rounded-lg bg-brand-600 text-white flex-shrink-0"><Icon name={q.icon} className="w-[18px] h-[18px]" /></span>
                <span className="min-w-0"><span className="block text-sm font-semibold text-slate-800">{q.label}</span><span className="block text-xs text-slate-400 truncate">{q.desc}</span></span>
                <Icon name="arrowRight" className="w-4 h-4 text-slate-300 ml-auto" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming returns */}
      <div className="card mt-5 overflow-hidden">
        <div className="flex items-center gap-2.5 px-5 py-4 border-b border-slate-100">
          <span className="grid place-items-center h-8 w-8 rounded-lg bg-brand-50 text-brand-600"><Icon name="refresh" className="w-4.5 h-4.5" /></span>
          <div><div className="font-semibold text-slate-800">Upcoming Returns</div><div className="text-xs text-slate-400">Due soon — not yet overdue</div></div>
        </div>
        {data.upcoming.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-400">Nothing due soon.</div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 p-4">
            {data.upcoming.map(a => (
              <div key={a.id} className="rounded-xl border border-slate-200 p-3.5">
                <div className="flex items-center gap-2 text-xs text-slate-400"><Icon name="tag" className="w-3.5 h-3.5" />{a.tag}</div>
                <div className="text-sm font-semibold text-slate-800 mt-1 truncate">{a.asset_name}</div>
                <div className="flex items-center justify-between mt-2.5">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500"><Avatar name={a.user_name} size="sm" /> {(a.user_name || 'Dept').split(' ')[0]}</div>
                  <div className="text-xs font-semibold text-slate-600">{fmtDate(a.expected_return_date)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function greeting() { const h = new Date().getHours(); return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'; }
function overdueDays(d) {
  const days = Math.floor((Date.now() - new Date(d.replace(' ', 'T')).getTime()) / 86400000);
  return days <= 0 ? 'today' : `${days} day${days > 1 ? 's' : ''} overdue`;
}
