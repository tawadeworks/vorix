import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { useToast } from './ToastContext.jsx';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const toast = useToast();
  const [wishlist, setWishlist] = useState([]); // product ids
  const [notifs, setNotifs] = useState([]);
  const seen = useRef(null); // ids already known, so only genuinely new ones toast

  const loadWishlist = useCallback(async () => {
    try { setWishlist((await api('/me/wishlist')).map((p) => p._id)); } catch { setWishlist([]); }
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('vorix_token')) { setReady(true); return; }
    api('/auth/me')
      .then(async (d) => { setUser(d.user); await loadWishlist(); })
      .catch(() => localStorage.removeItem('vorix_token'))
      .finally(() => setReady(true));
  }, [loadWishlist]);

  // Poll for order-status notifications while logged in.
  useEffect(() => {
    if (!user) { setNotifs([]); seen.current = null; return; }
    let live = true;
    const tick = async () => {
      try {
        const list = await api('/me/notifications');
        if (!live) return;
        if (seen.current) list.filter((n) => !seen.current.has(n._id)).reverse().forEach((n) => toast(n.message));
        seen.current = new Set(list.map((n) => n._id));
        setNotifs(list);
      } catch { /* ignore transient errors */ }
    };
    tick();
    const t = setInterval(tick, 15000);
    const onVis = () => document.visibilityState === 'visible' && tick();
    document.addEventListener('visibilitychange', onVis);
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, [user, toast]);

  const markRead = async () => {
    if (!notifs.some((n) => !n.read)) return;
    setNotifs((l) => l.map((n) => ({ ...n, read: true })));
    try { await api('/me/notifications/read', { method: 'POST' }); } catch { /* ignore */ }
  };

  const finish = async (d) => {
    localStorage.setItem('vorix_token', d.token);
    setUser(d.user);
    await loadWishlist();
  };
  const login = async (email, password) => finish(await api('/auth/login', { method: 'POST', body: { email, password } }));
  const signup = async (form) => finish(await api('/auth/signup', { method: 'POST', body: form }));
  const logout = () => { localStorage.removeItem('vorix_token'); setUser(null); setWishlist([]); };

  const toggleWish = async (id) => {
    const has = wishlist.includes(id);
    await api(`/me/wishlist/${id}`, { method: has ? 'DELETE' : 'POST' });
    setWishlist((w) => (has ? w.filter((x) => x !== id) : [...w, id]));
    return !has;
  };

  return <Ctx.Provider value={{ user, setUser, notifs, markRead, ready, wishlist, login, signup, logout, toggleWish }}>{children}</Ctx.Provider>;
}
