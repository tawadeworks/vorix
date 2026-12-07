import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, inr, fmtDate, asset } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import Modal from '../components/Modal.jsx';

const CANCEL_REASONS = [
  'Ordered the wrong size or item',
  'Delivery is taking too long',
  'Found a better price elsewhere',
  'I changed my mind',
];

const RETURN_REASONS = [
  'Size or fit issue',
  'Product quality issue',
  'Received a wrong or damaged item',
  'Product looks different from the photos',
];
const RETURN_DAYS = 15;
const daysLeft = (o) => Math.ceil(RETURN_DAYS - (Date.now() - new Date(o.deliveredAt || o.updatedAt).getTime()) / 864e5);

// Payment state derived from method + order status.
function payState(o) {
  if (o.status === 'Cancelled') return o.payment === 'COD' ? { t: 'Cancelled — nothing charged', c: 'text-muted' } : { t: 'Refund initiated (5–7 days)', c: 'text-gold' };
  if (o.status === 'Returned') return { t: 'Refund initiated (5–7 days)', c: 'text-gold' };
  if (o.payment === 'COD') return ['Delivered', 'Return Requested'].includes(o.status) ? { t: 'Paid on delivery', c: 'text-success' } : o.status === 'Delivered' ? { t: 'Paid on delivery', c: 'text-success' } : { t: 'Pay on delivery', c: 'text-gold' };
  return { t: 'Paid', c: 'text-success' };
}

const blank = { label: 'Home', name: '', phone: '', line1: '', city: '', state: '', pin: '' };
const TABS = ['Orders', 'Wishlist', 'Addresses', 'Payments', 'Account'];

export default function Profile() {
  const { user, setUser, logout, wishlist, notifs } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('Orders');
  const [orders, setOrders] = useState(null);
  const [wish, setWish] = useState([]);
  const [addrs, setAddrs] = useState([]);
  const [f, setF] = useState(blank);
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState('');
  const [cancelFor, setCancelFor] = useState(null);
  const [reason, setReason] = useState('');
  const [cErr, setCErr] = useState('');
  const [cBusy, setCBusy] = useState(false);
  const [returnFor, setReturnFor] = useState(null);
  const [rReason, setRReason] = useState('');
  const [pf, setPf] = useState({ name: user.name, phone: user.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pMsg, setPMsg] = useState(null);
  const [wMsg, setWMsg] = useState(null);

  useEffect(() => {
    api('/me/addresses').then(setAddrs).catch(() => {});
  }, []);
  // Reload orders on mount and whenever a new status notification arrives.
  useEffect(() => { api('/orders/mine').then(setOrders).catch(() => setOrders((o) => o ?? [])); }, [notifs.length]);
  // Re-fetch wishlist products whenever ids change (e.g. un-hearting a card).
  useEffect(() => { api('/me/wishlist').then(setWish).catch(() => {}); }, [wishlist]);

  const saveAddr = async (e) => {
    e.preventDefault(); setErr('');
    try { setAddrs(await api('/me/addresses', { method: 'POST', body: f })); setF(blank); setAdding(false); toast('Address saved'); }
    catch (x) { setErr(x.message); }
  };
  const delAddr = async (id) => setAddrs(await api(`/me/addresses/${id}`, { method: 'DELETE' }));
  const openCancel = (o) => { setCancelFor(o); setReason(''); setCErr(''); };
  const confirmCancel = async () => {
    if (!reason) return setCErr('Please select a reason.');
    setCBusy(true); setCErr('');
    try {
      const u = await api(`/orders/${cancelFor._id}/cancel`, { method: 'POST', body: { reason } });
      setOrders((list) => list.map((o) => (o._id === u._id ? u : o)));
      setCancelFor(null);
      toast('Order cancelled');
    } catch (x) { setCErr(x.message); } finally { setCBusy(false); }
  };
  const openReturn = (o) => { setReturnFor(o); setRReason(''); setCErr(''); };
  const confirmReturn = async () => {
    if (!rReason) return setCErr('Please select a reason.');
    setCBusy(true); setCErr('');
    try {
      const u = await api(`/orders/${returnFor._id}/return`, { method: 'POST', body: { reason: rReason } });
      setOrders((list) => list.map((o) => (o._id === u._id ? u : o)));
      setReturnFor(null);
      toast('Return requested');
    } catch (x) { setCErr(x.message); } finally { setCBusy(false); }
  };
  const saveProfile = async (e) => {
    e.preventDefault(); setPMsg(null);
    try { const d = await api('/auth/profile', { method: 'PUT', body: pf }); setUser(d.user); setPMsg({ ok: true, t: 'Profile updated.' }); }
    catch (x) { setPMsg({ ok: false, t: x.message }); }
  };
  const savePw = async (e) => {
    e.preventDefault(); setWMsg(null);
    if (pw.newPassword !== pw.confirm) return setWMsg({ ok: false, t: 'New passwords do not match.' });
    try { await api('/auth/change-password', { method: 'POST', body: pw }); setPw({ currentPassword: '', newPassword: '', confirm: '' }); setWMsg({ ok: true, t: 'Password changed successfully.' }); }
    catch (x) { setWMsg({ ok: false, t: x.message }); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <>
      <div className="card mb-6 flex flex-wrap items-center justify-between gap-3 p-6">
        <div>
          <h1 className="m-0 text-[22px] font-black">{user.name}</h1>
          <p className="mt-1 text-[13px] text-fg2">{user.email}{user.phone && ` • +91 ${user.phone}`}</p>
        </div>
        <button className="btn btn-outline" onClick={logout}>Logout</button>
      </div>

      <div className="mb-5 flex gap-2">
        {TABS.map((t) => <button key={t} onClick={() => setTab(t)} className={`btn btn-pill ${tab === t ? 'btn-accent' : 'btn-outline'}`}>{t}</button>)}
      </div>

      {tab === 'Orders' && (
        <div className="flex flex-col gap-3">
          <h2 className="m-0 text-lg font-extrabold">My Orders</h2>
          {orders === null && <p className="text-fg2">Loading…</p>}
          {orders?.length === 0 && <p className="text-fg2">No orders yet. <Link to="/shop" className="font-bold text-gold">Start shopping</Link></p>}
          {orders?.map((o) => (
            <div key={o._id} className="card p-[18px]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <strong>{o.orderNumber}</strong> <span className="text-xs text-muted">• {fmtDate(o.createdAt)} • {o.payment}</span>
                </div>
                <div className="flex items-center gap-3.5"><strong>{inr(o.total)}</strong><span className={`btn btn-outline btn-pill !text-[11px] ${['Cancelled', 'Returned'].includes(o.status) ? '!text-danger' : ''}`}>{o.status}</span></div>
              </div>
              <div className="mt-3 flex flex-col gap-2">
                {o.items.map((i) => (
                  <div key={i._id} className="flex items-center gap-3 text-[13px]">
                    <img src={asset(i.img)} alt="" className="h-11 w-11 rounded-lg object-cover" />
                    <div className="flex-1"><Link to={`/product/${i.product}`} className="font-semibold">{i.name}</Link><div className="text-xs text-fg2">Size {i.size} × {i.qty} • {inr(i.price)}</div></div>
                    {o.status === 'Delivered' && <Link to={`/product/${i.product}#reviews`} className="btn btn-outline btn-sm">★ Rate &amp; review</Link>}
                  </div>
                ))}
              </div>
              {o.status === 'Cancelled' && o.cancelReason && <div className="mt-3 text-xs text-fg2">Reason: {o.cancelReason}</div>}
              {o.returnReason && <div className="mt-3 text-xs text-fg2">Return reason: {o.returnReason}</div>}
              {o.status === 'Delivered' && (
                daysLeft(o) > 0
                  ? <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" className="btn btn-outline btn-sm" onClick={() => openReturn(o)}>Return order</button><span className="text-xs text-muted">{daysLeft(o)} day{daysLeft(o) > 1 ? 's' : ''} left to return</span></div>
                  : <div className="mt-3 text-xs text-muted">Return window closed</div>
              )}
              {o.status === 'Processing' && (
                <div className="mt-3"><button type="button" className="btn btn-outline btn-sm !text-danger" onClick={() => openCancel(o)}>Cancel order</button></div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'Wishlist' && (
        wish.length === 0 ? <p className="text-fg2">Your wishlist is empty. Tap ♡ on any tee to save it.</p> :
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {wish.filter((p) => wishlist.includes(p._id)).map((p) => <ProductCard key={p._id} p={p} />)}
        </div>
      )}

      {tab === 'Addresses' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="m-0 text-lg font-extrabold">Saved Addresses</h2>
            <button className="btn btn-accent btn-sm" onClick={() => setAdding(!adding)}>{adding ? 'Cancel' : '+ Add address'}</button>
          </div>
          {adding && (
            <form onSubmit={saveAddr} className="card grid gap-2.5 p-5 sm:grid-cols-2">
              <select className="input" value={f.label} onChange={set('label')}><option>Home</option><option>Work</option><option>Other</option></select>
              <input required className="input" placeholder="Full name" value={f.name} onChange={set('name')} />
              <input required className="input" inputMode="numeric" maxLength={10} placeholder="Mobile (10 digits)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} />
              <input required className="input" placeholder="House no., street, area" value={f.line1} onChange={set('line1')} />
              <input required className="input" placeholder="City" value={f.city} onChange={set('city')} />
              <input required className="input" placeholder="State" value={f.state} onChange={set('state')} />
              <input required className="input" inputMode="numeric" maxLength={6} placeholder="6-digit PIN code" value={f.pin} onChange={(e) => setF({ ...f, pin: e.target.value.replace(/\D/g, '') })} />
              <button className="btn btn-accent">Save address</button>
              {err && <div role="alert" className="text-xs text-danger sm:col-span-2">{err}</div>}
            </form>
          )}
          {addrs.length === 0 && !adding && <p className="text-fg2">No saved addresses yet.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {addrs.map((x) => (
              <div key={x._id} className="card p-4 text-[13px]">
                <div className="mb-1 flex justify-between"><span className="chip">{x.label}</span><button onClick={() => delAddr(x._id)} className="text-xs font-bold text-danger">Remove</button></div>
                <strong>{x.name}</strong> • +91 {x.phone}
                <div className="text-fg2">{x.line1}, {x.city}, {x.state} – {x.pin}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'Payments' && (
        <div className="flex flex-col gap-3">
          <h2 className="m-0 text-lg font-extrabold">Payment History</h2>
          {!orders?.length ? <p className="text-fg2">No payments yet.</p> : (
            <div className="card overflow-x-auto">
              <table className="data-table">
                <thead><tr><th>Date</th><th>Order</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  {orders.map((o) => { const p = payState(o); return (
                    <tr key={o._id}><td>{fmtDate(o.createdAt)}</td><td>{o.orderNumber}</td><td>{o.payment}</td><td>{inr(o.total)}</td><td className={`font-bold ${p.c}`}>{p.t}</td></tr>
                  ); })}
                </tbody>
              </table>
            </div>
          )}
          <p className="m-0 text-xs text-muted">Total spent (excluding cancelled): {inr((orders || []).filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0))}</p>
        </div>
      )}

      {tab === 'Account' && (
        <div className="grid gap-5 md:grid-cols-2">
          <form onSubmit={saveProfile} className="card flex flex-col gap-3 p-6">
            <h2 className="m-0 text-lg font-extrabold">Account details</h2>
            <input required className="input" placeholder="Full name" value={pf.name} onChange={(e) => setPf({ ...pf, name: e.target.value })} />
            <input className="input opacity-60" value={user.email} disabled aria-label="Email" />
            <input className="input" inputMode="numeric" maxLength={10} placeholder="Mobile (10 digits)" value={pf.phone} onChange={(e) => setPf({ ...pf, phone: e.target.value.replace(/\D/g, '') })} />
            {pMsg && <div role="alert" className={`text-xs ${pMsg.ok ? 'text-success' : 'text-danger'}`}>{pMsg.t}</div>}
            <button className="btn btn-accent">Save changes</button>
          </form>
          <form onSubmit={savePw} className="card flex flex-col gap-3 p-6">
            <h2 className="m-0 text-lg font-extrabold">Change password</h2>
            <PasswordInput required autoComplete="current-password" placeholder="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
            <PasswordInput required autoComplete="new-password" minLength={6} placeholder="New password (min 6 characters)" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
            <PasswordInput required autoComplete="new-password" placeholder="Confirm new password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
            {wMsg && <div role="alert" className={`text-xs ${wMsg.ok ? 'text-success' : 'text-danger'}`}>{wMsg.t}</div>}
            <button className="btn btn-accent">Update password</button>
          </form>
        </div>
      )}

      {returnFor && (
        <Modal title={`Return order ${returnFor.orderNumber}`} onClose={() => setReturnFor(null)}>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-3 text-sm font-bold">Why do you want to return this order?</legend>
            <div className="flex flex-col gap-2">
              {RETURN_REASONS.map((r) => (
                <label key={r} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-[13px] ${rReason === r ? 'border-accent bg-bg' : 'border-line'}`}>
                  <input type="radio" name="returnReason" className="accent-[var(--accent)]" checked={rReason === r} onChange={() => setRReason(r)} />
                  {r}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="mb-0 mt-3 text-xs text-muted">Once approved, your refund is processed within 5–7 days.</p>
          {cErr && <div role="alert" className="mt-3 text-xs text-danger">{cErr}</div>}
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn btn-outline flex-1" onClick={() => setReturnFor(null)}>Keep order</button>
            <button type="button" className="btn btn-accent flex-1" disabled={cBusy} onClick={confirmReturn}>{cBusy ? 'Submitting…' : 'Request return'}</button>
          </div>
        </Modal>
      )}

      {cancelFor && (
        <Modal title={`Cancel order ${cancelFor.orderNumber}`} onClose={() => setCancelFor(null)}>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-3 text-sm font-bold">What's the problem with your order?</legend>
            <div className="flex flex-col gap-2">
              {CANCEL_REASONS.map((r) => (
                <label key={r} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-[13px] ${reason === r ? 'border-accent bg-bg' : 'border-line'}`}>
                  <input type="radio" name="cancelReason" className="accent-[var(--accent)]" checked={reason === r} onChange={() => setReason(r)} />
                  {r}
                </label>
              ))}
            </div>
          </fieldset>
          {cErr && <div role="alert" className="mt-3 text-xs text-danger">{cErr}</div>}
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn btn-outline flex-1" onClick={() => setCancelFor(null)}>Keep order</button>
            <button type="button" className="btn btn-accent flex-1" disabled={cBusy} onClick={confirmCancel}>{cBusy ? 'Cancelling…' : 'Confirm cancellation'}</button>
          </div>
        </Modal>
      )}
    </>
  );
}