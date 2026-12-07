// In dev Vite proxies /api; on GitHub Pages VITE_API_URL points at the Render backend.
const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') + '/api';
// Public files live under Vite's base path ('/' locally, '/vorix/' on GitHub Pages).
export const asset = (p) => (p && p.startsWith('/') ? import.meta.env.BASE_URL.replace(/\/$/, '') + p : p);

const tokenKey = (admin) => (admin ? 'vorix_admin_token' : 'vorix_token');

export async function api(path, { method = 'GET', body, admin = false } = {}) {
  const token = localStorage.getItem(tokenKey(admin));
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
export const pctOff = (p) => Math.round(((p.mrp - p.price) / p.mrp) * 100);
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
