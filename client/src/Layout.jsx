import { useEffect, useState, useRef } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from './store';
import { api } from './api';
import Icon from './icons';
import { Avatar, roleLabel, timeAgo } from './ui';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/organization', label: 'Organization', icon: 'building', roles: ['admin'] },
  { to: '/assets', label: 'Assets', icon: 'box' },
  { to: '/allocation', label: 'Allocation & Transfers', icon: 'transfer' },
  { to: '/booking', label: 'Resource Booking', icon: 'calendar' },
  { to: '/maintenance', label: 'Maintenance', icon: 'wrench' },
  { to: '/audit', label: 'Audits', icon: 'audit' },
  { to: '/reports', label: 'Reports', icon: 'chart', roles: ['admin', 'asset_manager', 'dept_head'] },
  { to: '/activity', label: 'Activity & Logs', icon: 'activity' },
];

function Logo() {
  return (
    <div className="flex items-center gap-2.5 px-1">
      <div className="grid place-items-center h-9 w-9 rounded-xl bg-brand-600 shadow-lg shadow-brand-600/30">
        <Icon name="activity" className="w-5 h-5 text-white" strokeWidth={2.2} />
      </div>
      <div className="leading-tight">
        <div className="text-white font-extrabold tracking-tight text-[15px]">AssetFlow</div>
        <div className="text-[10px] uppercase tracking-[0.18em] text-slate-400">Resource ERP</div>
      </div>
    </div>
  );
}

function Notifications() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const ref = useRef();
  const navigate = useNavigate();
  const load = () => api.get('/notifications').then(setItems).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);
  const unread = items.filter(i => !i.read).length;
  const markAll = () => api.post('/notifications/read', {}).then(load);
  const go = (n) => { api.post('/notifications/read', { id: n.id }).then(load); if (n.link) navigate(n.link); setOpen(false); };
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(o => !o)} className="relative btn-ghost !px-2.5 !py-2.5 rounded-xl">
        <Icon name="bell" className="w-5 h-5 text-slate-600" />
        {unread > 0 && <span className="absolute -top-1 -right-1 grid place-items-center h-4.5 min-w-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[360px] card shadow-lift z-40 animate-fade-in overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <span className="font-semibold text-sm text-slate-800">Notifications</span>
            {unread > 0 && <button onClick={markAll} className="text-xs font-semibold text-brand-600 hover:text-brand-700">Mark all read</button>}
          </div>
          <div className="max-h-[380px] overflow-y-auto">
            {items.length === 0 && <div className="px-4 py-10 text-center text-sm text-slate-400">You're all caught up.</div>}
            {items.map(n => (
              <button key={n.id} onClick={() => go(n)} className={`w-full text-left px-4 py-3 flex gap-3 hover:bg-slate-50 border-b border-slate-50 ${!n.read ? 'bg-brand-50/40' : ''}`}>
                <span className={`mt-1 h-2 w-2 rounded-full flex-shrink-0 ${n.read ? 'bg-slate-300' : 'bg-brand-500'}`} />
                <span className="min-w-0">
                  <span className="block text-sm text-slate-700 leading-snug">{n.message}</span>
                  <span className="block text-[11px] text-slate-400 mt-0.5">{timeAgo(n.created_at)}</span>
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
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(o => !o)} className="flex items-center gap-2.5 rounded-xl pl-1.5 pr-2.5 py-1.5 hover:bg-slate-100">
        <Avatar name={user.name} size="sm" />
        <span className="hidden sm:block text-left leading-tight">
          <span className="block text-sm font-semibold text-slate-800">{user.name}</span>
          <span className="block text-[11px] text-slate-400">{roleLabel(user.role)}</span>
        </span>
        <Icon name="chevron" className="w-4 h-4 text-slate-400" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-56 card shadow-lift z-40 animate-fade-in overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <div className="text-sm font-semibold text-slate-800">{user.name}</div>
            <div className="text-xs text-slate-400 truncate">{user.email}</div>
          </div>
          <button onClick={logout} className="w-full flex items-center gap-2.5 px-4 py-3 text-sm font-medium text-rose-600 hover:bg-rose-50">
            <Icon name="logout" className="w-4.5 h-4.5" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const nav = NAV.filter(n => !n.roles || n.roles.includes(user.role));

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-[264px] bg-ink-900 flex flex-col transition-transform lg:static lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="h-16 flex items-center px-5 border-b border-white/5"><Logo /></div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {nav.map(n => (
            <NavLink key={n.to} to={n.to} onClick={() => setMobileOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
              <Icon name={n.icon} className="w-[18px] h-[18px]" /> {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="p-3 border-t border-white/5">
          <div className="rounded-xl bg-white/5 p-3">
            <div className="flex items-center gap-2 text-slate-300 text-xs font-semibold"><Icon name="shield" className="w-4 h-4" /> {roleLabel(user.role)}</div>
            <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">Role-based access is enforced across every module.</p>
          </div>
        </div>
      </aside>
      {mobileOpen && <div className="fixed inset-0 z-30 bg-ink-950/40 lg:hidden" onClick={() => setMobileOpen(false)} />}

      {/* Main */}
      <div className="flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 h-16 bg-white/85 backdrop-blur border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 lg:px-8">
          <button className="btn-ghost !px-2.5 !py-2.5 lg:hidden" onClick={() => setMobileOpen(true)}><Icon name="menu" className="w-5 h-5" /></button>
          <div className="hidden lg:block text-sm text-slate-400">Enterprise Asset &amp; Resource Management</div>
          <div className="flex items-center gap-2.5">
            <Notifications />
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <UserMenu />
          </div>
        </header>
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-7 max-w-[1400px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
