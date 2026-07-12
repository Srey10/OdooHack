import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useToast } from '../store';
import { api } from '../api';
import Icon from '../icons';
import { Field, Spinner } from '../ui';
import styles from './Login.module.css';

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
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const u = await login(form.email, form.password);
        toast.success(`Welcome back, ${u.name.split(' ')[0]}.`);
      } else if (mode === 'signup') {
        const u = await signup(form.name, form.email, form.password);
        toast.success(`Account created. Welcome, ${u.name.split(' ')[0]}.`);
      } else {
        await api.post('/auth/forgot', { email: form.email });
        toast.info('If that email exists, a reset link is on its way.');
        setMode('login');
        setBusy(false);
        return;
      }
      navigate('/dashboard');
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };

  const fillDemo = (d) => {
    setMode('login');
    setForm({ name: '', email: d.email, password: d.password });
    setErr('');
  };

  return (
    <div className={styles.container}>
      {/* Brand panel */}
      <div className={styles.brandPanel}>
        <div className={styles.glow1} />
        <div className={styles.glow2} />
        <div className={styles.logoRow}>
          <div className={styles.logoIcon}>
            <Icon name="activity" style={{ width: '1.5rem', height: '1.5rem', color: '#fff' }} strokeWidth={2.2} />
          </div>
          <div>
            <div className={styles.logoTitle}>AssetFlow</div>
            <div className={styles.logoSubtitle}>Enterprise Resource ERP</div>
          </div>
        </div>
        <div className={styles.brandContent}>
          <h1 className={styles.brandTitle}>Know who holds what, where it is, and its condition.</h1>
          <p className={styles.brandDesc}>
            A centralized platform to track, allocate, and maintain physical assets and shared resources — without the spreadsheets.
          </p>
          <div className={styles.featuresGrid}>
            {FEATURES.map(([icon, title, desc]) => (
              <div key={title} className={styles.featureCard}>
                <Icon name={icon} className={styles.featureIcon} style={{ width: '1.25rem', height: '1.25rem' }} />
                <div className={styles.featureTitle}>{title}</div>
                <div className={styles.featureDesc}>{desc}</div>
              </div>
            ))}
          </div>
        </div>
        <div className={styles.footer}>© {new Date().getFullYear()} AssetFlow · Built for the enterprise.</div>
      </div>

      {/* Form panel */}
      <div className={styles.formPanel}>
        <div className={styles.formWrapper}>
          <div className={styles.logoRowMobile}>
            <div className={styles.logoIconMobile}>
              <Icon name="activity" style={{ width: '1.25rem', height: '1.25rem', color: '#fff' }} strokeWidth={2.2} />
            </div>
            <div className={styles.logoTitleMobile}>AssetFlow</div>
          </div>
          <h2 className={styles.formHeaderTitle}>
            {mode === 'login' ? 'Sign in to your workspace' : mode === 'signup' ? 'Create your account' : 'Reset your password'}
          </h2>
          <p className={styles.formHeaderSubtitle}>
            {mode === 'login'
              ? 'Enter your credentials to continue.'
              : mode === 'signup'
              ? 'New accounts start as Employee. An admin assigns higher roles.'
              : "We'll email you a link to reset it."}
          </p>

          <form onSubmit={submit} className={styles.form}>
            {mode === 'signup' && (
              <Field label="Full name" required>
                <input
                  className={styles.formInput}
                  value={form.name}
                  onChange={set('name')}
                  placeholder="Jordan Rivera"
                  required
                  autoFocus
                />
              </Field>
            )}
            <Field label="Work email" required>
              <input
                className={styles.formInput}
                type="email"
                value={form.email}
                onChange={set('email')}
                placeholder="you@company.com"
                required
                autoFocus={mode !== 'signup'}
              />
            </Field>
            {mode !== 'forgot' && (
              <Field label="Password" required>
                <input
                  className={styles.formInput}
                  type="password"
                  value={form.password}
                  onChange={set('password')}
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </Field>
            )}
            
            {err && (
              <div className={styles.errAlert}>
                <Icon name="alert" className={styles.errIcon} style={{ width: '1.125rem', height: '1.125rem' }} />
                {err}
              </div>
            )}

            {mode === 'login' && (
              <div className={styles.forgotPwdRow}>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setErr('');
                  }}
                  className={styles.forgotPwdLink}
                >
                  Forgot password?
                </button>
              </div>
            )}
            
            <button className={styles.submitBtn} disabled={busy}>
              {busy ? (
                <Spinner style={{ width: '1.25rem', height: '1.25rem', color: '#fff' }} />
              ) : mode === 'login' ? (
                'Sign in'
              ) : mode === 'signup' ? (
                'Create account'
              ) : (
                'Send reset link'
              )}
            </button>
          </form>

          <div className={styles.switchModeRow}>
            {mode === 'login' && (
              <>
                New here?{' '}
                <button
                  onClick={() => {
                    setMode('signup');
                    setErr('');
                  }}
                  className={styles.switchModeBtn}
                >
                  Create an account
                </button>
              </>
            )}
            {mode !== 'login' && (
              <button
                onClick={() => {
                  setMode('login');
                  setErr('');
                }}
                className={styles.switchModeBtn}
              >
                ← Back to sign in
              </button>
            )}
          </div>

          <div className={styles.demoSection}>
            <div className={styles.demoHeader}>
              <Icon name="sparkle" className={styles.demoIcon} style={{ width: '1rem', height: '1rem' }} /> Demo accounts — click to fill
            </div>
            <div className={styles.demoGrid}>
              {DEMO.map((d) => (
                <button key={d.email} onClick={() => fillDemo(d)} className={styles.demoCard}>
                  <div className={styles.demoRole}>{d.role}</div>
                  <div className={styles.demoEmail}>{d.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
