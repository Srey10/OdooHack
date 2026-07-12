import { useEffect } from 'react';
import Icon from './icons';

/* ------------------------------- formatting ------------------------------- */
export const money = (n) => n ? '$' + Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 }) : '—';
export const titleCase = (s) => (s || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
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
  return d.toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
export function timeAgo(s) {
  if (!s) return '';
  const d = new Date(s.replace(' ', 'T'));
  const secs = Math.floor((Date.now() - d.getTime()) / 1000);
  if (secs < 60) return 'just now';
  const m = Math.floor(secs / 60); if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`;
  const dd = Math.floor(h / 24); if (dd < 30) return `${dd}d ago`;
  return fmtDate(s);
}
export const initials = (name) => (name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

/* --------------------------------- badges --------------------------------- */
const STATUS_STYLES = {
  available: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  allocated: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  reserved: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  under_maintenance: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  lost: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  retired: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  disposed: 'bg-slate-100 text-slate-500 ring-slate-500/20',
  pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  approved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  technician_assigned: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  in_progress: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  upcoming: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  ongoing: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  completed: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  cancelled: 'bg-rose-50 text-rose-600 ring-rose-600/20',
  requested: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  inactive: 'bg-slate-100 text-slate-500 ring-slate-500/20',
  open: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  closed: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  verified: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  missing: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  damaged: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  returned: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};
export function StatusBadge({ value }) {
  const cls = STATUS_STYLES[value] || 'bg-slate-100 text-slate-600 ring-slate-500/20';
  return <span className={`pill ring-1 ring-inset ${cls}`}>{titleCase(value)}</span>;
}
const PRIORITY = { low: 'text-slate-500', medium: 'text-amber-600', high: 'text-orange-600', critical: 'text-rose-600' };
export function Priority({ value }) {
  return <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${PRIORITY[value] || 'text-slate-500'}`}>
    <span className="h-1.5 w-1.5 rounded-full bg-current" />{titleCase(value)}
  </span>;
}
const ROLE_LABEL = { admin: 'Admin', asset_manager: 'Asset Manager', dept_head: 'Dept. Head', employee: 'Employee' };
export const roleLabel = (r) => ROLE_LABEL[r] || titleCase(r);

export function Avatar({ name, size = 'md' }) {
  const s = size === 'sm' ? 'h-7 w-7 text-[11px]' : size === 'lg' ? 'h-11 w-11 text-sm' : 'h-9 w-9 text-xs';
  const colors = ['bg-brand-100 text-brand-700', 'bg-emerald-100 text-emerald-700', 'bg-violet-100 text-violet-700', 'bg-amber-100 text-amber-700', 'bg-rose-100 text-rose-700'];
  const c = colors[(name || '').length % colors.length];
  return <span className={`inline-flex items-center justify-center rounded-full font-bold ${s} ${c}`}>{initials(name)}</span>;
}

/* ---------------------------------- form ---------------------------------- */
export function Field({ label, children, hint, required }) {
  return (
    <label className="block">
      {label && <span className="label">{label}{required && <span className="text-rose-500"> *</span>}</span>}
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
    </label>
  );
}
export function Select({ children, ...props }) {
  return (
    <div className="relative">
      <select {...props} className="input appearance-none pr-9">{children}</select>
      <Icon name="chevron" className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
    </div>
  );
}

/* --------------------------------- layout --------------------------------- */
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
      </div>
      {children && <div className="flex items-center gap-2.5">{children}</div>}
    </div>
  );
}
export function Spinner({ className = 'h-5 w-5' }) {
  return <svg className={`animate-spin text-brand-600 ${className}`} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-20" />
    <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>;
}
export function Loading({ label = 'Loading' }) {
  return <div className="flex items-center justify-center gap-3 py-24 text-slate-400 text-sm"><Spinner /> {label}…</div>;
}
export function EmptyState({ icon = 'box', title, subtitle, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="grid place-items-center h-14 w-14 rounded-2xl bg-slate-100 text-slate-400 mb-4"><Icon name={icon} className="w-7 h-7" /></div>
      <p className="font-semibold text-slate-700">{title}</p>
      {subtitle && <p className="text-sm text-slate-400 mt-1 max-w-sm">{subtitle}</p>}
      {action && <div className="mt-5">{action}</div>}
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
    return () => { window.removeEventListener('keydown', h); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-6">
      <div className="fixed inset-0 bg-ink-950/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative card shadow-lift w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} my-8 animate-fade-in`}>
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="btn-subtle -mr-2 -mt-1 !p-2 rounded-lg"><Icon name="x" className="w-5 h-5" /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-slate-100 bg-slate-50/60 rounded-b-2xl">{footer}</div>}
      </div>
    </div>
  );
}

/* --------------------------------- table ---------------------------------- */
export function Table({ columns, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead><tr className="border-b border-slate-100">{columns.map((c, i) => <th key={i} className={`th ${c.right ? 'text-right' : ''}`} style={c.width ? { width: c.width } : undefined}>{c.label}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-50">{children}</tbody>
      </table>
    </div>
  );
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
      {tabs.map(t => (
        <button key={t.value} onClick={() => onChange(t.value)}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${active === t.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
          {t.label}
        </button>
      ))}
    </div>
  );
}
