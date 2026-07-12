import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, setToken, getToken } from './api';

/* ---------------------------------- Auth ---------------------------------- */
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = getToken();
    if (!t) { setReady(true); return; }
    api.get('/auth/me').then(r => setUser(r.user)).catch(() => setToken(null)).finally(() => setReady(true));
  }, []);

  const login = async (email, password) => {
    const r = await api.post('/auth/login', { email, password });
    setToken(r.token); setUser(r.user); return r.user;
  };
  const signup = async (name, email, password) => {
    const r = await api.post('/auth/signup', { name, email, password });
    setToken(r.token); setUser(r.user); return r.user;
  };
  const logout = () => { setToken(null); setUser(null); };
  const refreshUser = useCallback(() => api.get('/auth/me').then(r => setUser(r.user)).catch(() => {}), []);

  return <AuthCtx.Provider value={{ user, ready, login, signup, logout, refreshUser }}>{children}</AuthCtx.Provider>;
}

/* --------------------------------- Toasts --------------------------------- */
const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const remove = (id) => setToasts(t => t.filter(x => x.id !== id));
  const push = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => remove(id), 4200);
  }, []);
  const toast = {
    success: (m) => push(m, 'success'),
    error: (m) => push(m, 'error'),
    info: (m) => push(m, 'info'),
  };
  return (
    <ToastCtx.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 w-[min(92vw,360px)]">
        {toasts.map(t => (
          <div key={t.id} onClick={() => remove(t.id)}
            className={`animate-fade-in cursor-pointer rounded-xl px-4 py-3 text-sm font-medium shadow-lift border flex items-start gap-2.5
              ${t.type === 'success' ? 'bg-white border-emerald-200 text-slate-800' :
                t.type === 'error' ? 'bg-white border-rose-200 text-slate-800' :
                'bg-white border-slate-200 text-slate-800'}`}>
            <span className={`mt-0.5 h-2 w-2 rounded-full flex-shrink-0 ${t.type === 'success' ? 'bg-emerald-500' : t.type === 'error' ? 'bg-rose-500' : 'bg-brand-500'}`} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
