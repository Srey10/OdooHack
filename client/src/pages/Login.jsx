import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../store';
import { api } from '../api';
import Icon from '../icons';
import { Field, Spinner } from '../ui';

const DEMO = [
  { role: 'Admin', email: 'admin@assetflow.io', password: 'admin123' },
  { role: 'Asset Manager', email: 'manager@assetflow.io', password: 'manager123' },
  { role: 'Dept. Head', email: 'head@assetflow.io', password: 'head123' },
  { role: 'Employee', email: 'priya@assetflow.io', password: 'employee123' },
];

const FEATURES = [
  ['box', 'Full asset lifecycle', 'Track every asset from Available to Disposed with a complete audit trail.'],
  ['transfer', 'Conflict-safe allocation', 'Double-allocation is blocked automatically — transfers route through approval.'],
  ['calendar', 'Overlap-free booking', 'Time-slot validation stops two people booking the same resource.'],
  ['shield', 'Role-based workflows', 'Realistic account creation — roles are granted, never self-assigned.'],
];

export default function Login() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const { login, signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      if (mode === 'login') { const u = await login(form.email, form.password); toast.success(`Welcome back, ${u.name.split(' ')[0]}.`); }
      else if (mode === 'signup') { const u = await signup(form.name, form.email, form.password); toast.success(`Account created. Welcome, ${u.name.split(' ')[0]}.`); }
      else { await api.post('/auth/forgot', { email: form.email }); toast.info('If that email exists, a reset link is on its way.'); setMode('login'); setBusy(false); return; }
      navigate('/dashboard');
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  const fillDemo = (d) => { setMode('login'); setForm({ name: '', email: d.email, password: d.password }); setErr(''); };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden lg:flex flex-col justify-between p-12 bg-ink-900 overflow-hidden">
        <div className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-brand-600/20 blur-3xl" />
        <div className="absolute bottom-0 -left-20 h-80 w-80 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="grid place-items-center h-11 w-11 rounded-xl bg-brand-600 shadow-lg shadow-brand-600/40"><Icon name="activity" className="w-6 h-6 text-white" strokeWidth={2.2} /></div>
          <div><div className="text-white font-extrabold text-lg tracking-tight">AssetFlow</div><div className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Enterprise Resource ERP</div></div>
        </div>
        <div className="relative">
          <h1 className="text-white text-[32px] leading-tight font-bold tracking-tight max-w-md">Know who holds what, where it is, and its condition.</h1>
          <p className="text-slate-400 mt-4 max-w-md leading-relaxed">A centralized platform to track, allocate, and maintain physical assets and shared resources — without the spreadsheets.</p>
          <div className="grid grid-cols-2 gap-4 mt-10 max-w-lg">
            {FEATURES.map(([icon, title, desc]) => (
              <div key={title} className="rounded-2xl bg-white/[0.04] border border-white/5 p-4">
                <Icon name={icon} className="w-5 h-5 text-brand-300" />
                <div className="text-white font-semibold text-sm mt-2.5">{title}</div>
                <div className="text-slate-400 text-xs mt-1 leading-snug">{desc}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-slate-500 text-xs">© {new Date().getFullYear()} AssetFlow · Built for the enterprise.</div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="grid place-items-center h-10 w-10 rounded-xl bg-brand-600"><Icon name="activity" className="w-5 h-5 text-white" strokeWidth={2.2} /></div>
            <div className="font-extrabold text-lg tracking-tight">AssetFlow</div>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            {mode === 'login' ? 'Sign in to your workspace' : mode === 'signup' ? 'Create your account' : 'Reset your password'}
          </h2>
          <p className="text-sm text-slate-500 mt-1.5">
            {mode === 'login' ? 'Enter your credentials to continue.' : mode === 'signup' ? 'New accounts start as Employee. An admin assigns higher roles.' : 'We\'ll email you a link to reset it.'}
          </p>

          <form onSubmit={submit} className="mt-7 space-y-4">
            {mode === 'signup' && (
              <Field label="Full name" required>
                <input className="input" value={form.name} onChange={set('name')} placeholder="Jordan Rivera" required autoFocus />
              </Field>
            )}
            <Field label="Work email" required>
              <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="you@company.com" required autoFocus={mode !== 'signup'} />
            </Field>
            {mode !== 'forgot' && (
              <Field label="Password" required>
                <input className="input" type="password" value={form.password} onChange={set('password')} placeholder="••••••••" required minLength={6} />
              </Field>
            )}
            {err && <div className="flex items-start gap-2 text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3.5 py-2.5"><Icon name="alert" className="w-4.5 h-4.5 mt-0.5 flex-shrink-0" />{err}</div>}

            {mode === 'login' && (
              <div className="flex justify-end -mt-1">
                <button type="button" onClick={() => { setMode('forgot'); setErr(''); }} className="text-sm font-semibold text-brand-600 hover:text-brand-700">Forgot password?</button>
              </div>
            )}
            <button className="btn-primary w-full !py-3" disabled={busy}>
              {busy ? <Spinner className="h-5 w-5 text-white" /> : mode === 'login' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset link'}
            </button>
          </form>

          <div className="mt-5 text-center text-sm text-slate-500">
            {mode === 'login' && <>New here? <button onClick={() => { setMode('signup'); setErr(''); }} className="font-semibold text-brand-600 hover:text-brand-700">Create an account</button></>}
            {mode !== 'login' && <button onClick={() => { setMode('login'); setErr(''); }} className="font-semibold text-brand-600 hover:text-brand-700">← Back to sign in</button>}
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400 mb-3"><Icon name="sparkle" className="w-4 h-4" /> Demo accounts — click to fill</div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO.map(d => (
                <button key={d.email} onClick={() => fillDemo(d)} className="text-left rounded-xl border border-slate-200 bg-white px-3 py-2 hover:border-brand-300 hover:bg-brand-50/40 transition-colors">
                  <div className="text-xs font-bold text-slate-700">{d.role}</div>
                  <div className="text-[11px] text-slate-400 truncate">{d.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
