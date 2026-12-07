import { useCallback, useEffect, useState } from 'react';
import { api, inr, fmtDate, asset } from '../lib/api.js';
import PasswordInput from '../components/PasswordInput.jsx';
import AdminOverview from '../components/AdminOverview.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

const STATUSES = ['Processing', 'Packed', 'Shipped', 'Delivered', 'Return Requested', 'Returned', 'Cancelled'];
const IMGS = ['/images/tee-black.png', '/images/tee-olive.png', '/images/tee-ecru.png', '/images/tee-rust.png'];
const blank = { name: '', fit: 'Oversized', gsm: 240, fabric: '100% Combed Cotton', price: 999, mrp: 1399, stock: 40, badge: 'New', img: IMGS[0] };

function AdminLogin({ onDone }) {
  const [f, setF] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try { const { token } = await api('/admin/login', { method: 'POST', body: f }); localStorage.setItem('vorix_admin_token', token); onDone(); }
    catch (x) { setErr(x.message); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="card flex w-full max-w-[380px] flex-col gap-3 p-7">
        <h1 className="m-0 text-2xl font-black">Admin Login</h1>
        <input className="input" required autoComplete="username" placeholder="Username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
        <PasswordInput required autoComplete="current-password" placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {err && <div role="alert" className="text-xs text-danger">{err}</div>}
        <button className="btn btn-accent !py-3">Sign in</button>
      </form>
    </div>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState(!!localStorage.getItem('vorix_admin_token'));
  const { theme, toggle } = useTheme();
  const [tab, setTab] = useState('Overview');
  const [prods, setProds] = useState([]);
  const [orders, setOrders] = useState([]);
  const [messages, setMessages] = useState([]);
  const [stats, setStats] = useState(null);
  const [form, setForm] = useState(null); // null = closed; object = add/edit
  const [msg, setMsg] = useState('');

  const logout = useCallback(() => { localStorage.removeItem('vorix_admin_token'); setAuthed(false); }, []);
  const guard = useCallback((e) => { if (e.status === 401) logout(); else setMsg(e.message); }, [logout]);

  const load = useCallback(async () => {
    try {
      const [p, o, m, st] = await Promise.all([api('/products'), api('/admin/orders', { admin: true }), api('/admin/messages', { admin: true }), api('/admin/stats', { admin: true })]);
      setProds(p); setOrders(o); setMessages(m); setStats(st);
    } catch (e) { guard(e); }
  }, [guard]);
  useEffect(() => { if (authed) load(); }, [authed, load]);

  if (!authed) return <AdminLogin onDone={() => setAuthed(true)} />;

  const save = async (e) => {
    e.preventDefault(); setMsg('');
    const { _id, createdAt, updatedAt, __v, rating, ...body } = form;
    ['gsm', 'price', 'mrp', 'stock'].forEach((k) => (body[k] = Number(body[k])));
    try {
      await api(_id ? `/admin/products/${_id}` : '/admin/products', { method: _id ? 'PUT' : 'POST', body, admin: true });
      setForm(null); load();
    } catch (x) { guard(x); }
  };
  const del = async (p) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try { await api(`/admin/products/${p._id}`, { method: 'DELETE', admin: true }); load(); } catch (x) { guard(x); }
  };
  const setStock = async (p, stock) => {
    if (!(stock >= 0) || stock === p.stock) return;
    try { await api(`/admin/products/${p._id}`, { method: 'PUT', body: { stock }, admin: true }); load(); } catch (x) { guard(x); }
  };
  const setStatus = async (o, status) => {
    try { await api(`/admin/orders/${o._id}/status`, { method: 'PATCH', body: { status }, admin: true }); load(); } catch (x) { guard(x); }
  };
  const fld = (k, type = 'text') => ({
    className: 'input', required: true, type, value: form[k], placeholder: k,
    onChange: (e) => setForm({ ...form, [k]: e.target.value }),
  });

  return (
    <div className="container-x py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-[28px] font-black">Vorix Admin</h1>
        <div className="flex gap-2">
          <button className="btn btn-outline btn-pill" onClick={toggle}>{theme === 'dark' ? '☀️ Light' : '🌙 Dark'}</button>
          <button className="btn btn-outline btn-pill" onClick={logout}>Logout</button>
        </div>
      </div>
      <div className="mb-5 flex gap-2">
        {['Overview', 'Products', 'Orders', 'Messages'].map((t) => <button key={t} onClick={() => setTab(t)} className={`btn btn-pill ${tab === t ? 'btn-accent' : 'btn-outline'}`}>{t}{t !== 'Overview' && ` (${{ Products: prods, Orders: orders, Messages: messages }[t].length})`}</button>)}
      </div>
      {msg && <div role="alert" className="mb-3 text-xs text-danger">{msg}</div>}

      {tab === 'Overview' && <>
        <div className="mb-4"><button className="btn btn-outline btn-sm" onClick={load}>↻ Refresh</button></div>
        <AdminOverview s={stats} />
      </>}

      {tab === 'Products' && (
        <>
          <div className="mb-4"><button className="btn btn-accent" onClick={() => setForm({ ...blank })}>+ Add T-Shirt SKU</button></div>
          {form && (
            <form onSubmit={save} className="card mb-5 grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <input {...fld('name')} placeholder="T-Shirt name" />
              <select className="input" value={form.fit} onChange={(e) => setForm({ ...form, fit: e.target.value })}>
                {['Oversized', 'Regular', 'Boxy', 'Waffle'].map((x) => <option key={x}>{x}</option>)}
              </select>
              <input {...fld('gsm', 'number')} placeholder="GSM" min="100" />
              <input {...fld('fabric')} placeholder="Fabric" />
              <input {...fld('price', 'number')} placeholder="Price ₹" min="1" />
              <input {...fld('mrp', 'number')} placeholder="MRP ₹" min="1" />
              <input {...fld('stock', 'number')} placeholder="Stock" min="0" />
              <input {...fld('badge')} placeholder="Badge" />
              <select className="input" value={form.img} onChange={(e) => setForm({ ...form, img: e.target.value })}>
                {IMGS.map((x) => <option key={x} value={x}>{x.split('/').pop()}</option>)}
              </select>
              <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                <button className="btn btn-accent">{form._id ? 'Update SKU' : 'Save SKU'}</button>
                <button type="button" className="btn btn-outline" onClick={() => setForm(null)}>Cancel</button>
              </div>
            </form>
          )}
          <div className="card overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Product</th><th>Fit / GSM</th><th>Price</th><th>Stock</th><th>Action</th></tr></thead>
              <tbody>
                {prods.map((p) => (
                  <tr key={p._id}>
                    <td><div className="flex items-center gap-3"><img src={asset(p.img)} alt="" className="h-10 w-10 rounded-lg object-cover" /><strong>{p.name}</strong></div></td>
                    <td>{p.fit} • {p.gsm} GSM</td>
                    <td>{inr(p.price)} <span className="text-xs text-muted line-through">{inr(p.mrp)}</span></td>
                    <td>
                      <input key={p.stock} type="number" min="0" defaultValue={p.stock} aria-label={`Stock for ${p.name}`}
                        className="input !w-20 !py-1.5" onBlur={(e) => setStock(p, Number(e.target.value))}
                        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
                    </td>
                    <td className="whitespace-nowrap">
                      <button className="btn btn-outline btn-sm mr-2" onClick={() => setForm(p)}>Edit</button>
                      <button className="btn btn-outline btn-sm !text-danger" onClick={() => del(p)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'Messages' && (
        <div className="flex flex-col gap-3">
          {messages.length === 0 && <p className="text-fg2">No messages yet.</p>}
          {messages.map((m) => (
            <div key={m._id} className="card p-4 text-[13px]">
              <div className="flex flex-wrap justify-between gap-2"><strong>{m.subject}</strong><span className="text-xs text-muted">{fmtDate(m.createdAt)}</span></div>
              <div className="my-2 whitespace-pre-wrap text-fg2">{m.message}</div>
              <div className="text-xs text-muted">{m.name} • {m.email}{m.phone && ` • +91 ${m.phone}`}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'Orders' && (
        <div className="card overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>
              {orders.length === 0 && <tr><td colSpan="6" className="text-fg2">No orders yet.</td></tr>}
              {orders.map((o) => (
                <tr key={o._id}>
                  <td><strong>{o.orderNumber}</strong><div className="text-xs text-muted">{fmtDate(o.createdAt)}</div></td>
                  <td>{o.user?.name || o.address?.name}<div className="text-xs text-muted">{o.address?.city} {o.address?.pin}</div></td>
                  <td className="max-w-[260px] text-fg2">{o.items.map((i) => `${i.name} (${i.size}) × ${i.qty}`).join(', ')}</td>
                  <td>{inr(o.total)}</td>
                  <td>{o.payment}</td>
                  <td>
                    <select className="input !w-[130px] !py-1.5" value={o.status} disabled={['Cancelled', 'Returned'].includes(o.status)} onChange={(e) => setStatus(o, e.target.value)} aria-label={`Status for ${o.orderNumber}`}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    {o.returnReason && (
                      <div className="mt-1.5 max-w-[190px] text-xs">
                        <span className="font-bold text-gold">Return {o.status === 'Returned' ? 'completed' : 'requested'}</span>
                        <div className="text-fg2">Reason: {o.returnReason}</div>
                        {o.returnRequestedAt && <div className="text-muted">{fmtDate(o.returnRequestedAt)}</div>}
                      </div>
                    )}
                    {o.status === 'Cancelled' && (
                      <div className="mt-1.5 max-w-[190px] text-xs">
                        <span className="font-bold text-danger">{o.cancelReason === 'Cancelled by Vorix' ? 'Cancelled by admin' : 'Cancelled by customer'}</span>
                        {o.cancelReason && o.cancelReason !== 'Cancelled by Vorix' && <div className="text-fg2">Reason: {o.cancelReason}</div>}
                        {o.cancelledAt && <div className="text-muted">{fmtDate(o.cancelledAt)}</div>}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
