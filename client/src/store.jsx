import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, setToken, getToken } from './api';
import styles from './store.module.css';

/* ---------------------------------- Auth ---------------------------------- */
const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = getToken();
    if (!t) {
      setReady(true);
      return;
    }
    api
      .get('/auth/me')
      .then((r) => setUser(r.user))
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);

  const login = async (email, password) => {
    const r = await api.post('/auth/login', { email, password });
    setToken(r.token);
    setUser(r.user);
    return r.user;
  };
  const signup = async (name, email, password) => {
    const r = await api.post('/auth/signup', { name, email, password });
    setToken(r.token);
    setUser(r.user);
    return r.user;
  };
  const logout = () => {
    setToken(null);
    setUser(null);
  };
  const refreshUser = useCallback(
    () =>
      api
        .get('/auth/me')
        .then((r) => setUser(r.user))
        .catch(() => {}),
    []
  );

  return (
    <AuthCtx.Provider value={{ user, ready, login, signup, logout, refreshUser }}>
      {children}
    </AuthCtx.Provider>
  );
}

/* --------------------------------- Toasts --------------------------------- */
const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const remove = (id) => setToasts((t) => t.filter((x) => x.id !== id));
  const push = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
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
      <div className={styles.toastContainer}>
        {toasts.map((t) => {
          const borderClass =
            t.type === 'success'
              ? styles.successBorder
              : t.type === 'error'
              ? styles.errorBorder
              : styles.infoBorder;
          const dotClass =
            t.type === 'success'
              ? styles.successDot
              : t.type === 'error'
              ? styles.errorDot
              : styles.infoDot;
          return (
            <div
              key={t.id}
              onClick={() => remove(t.id)}
              className={`${styles.toast} ${borderClass}`}
            >
              <span className={`${styles.dot} ${dotClass}`} />
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}
