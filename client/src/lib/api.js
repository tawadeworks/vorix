const tokenKey = (admin) => (admin ? 'vorix_admin_token' : 'vorix_token');

export async function api(path, { method = 'GET', body, admin = false } = {}) {
  const token = localStorage.getItem(tokenKey(admin));
  const res = await fetch('/api' + path, {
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
