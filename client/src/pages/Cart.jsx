import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, inr, asset } from '../lib/api.js';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const blank = { name: '', phone: '', line1: '', city: '', state: '', pin: '' };

export default function Cart() {
  const { items, change, clear } = useCart();
  const { user } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [pay, setPay] = useState('UPI');
  const [cpIn, setCpIn] = useState('');
  const [coupon, setCoupon] = useState('');
  const [addrs, setAddrs] = useState([]);
  const [a, setA] = useState(blank);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    api('/me/addresses').then((list) => {
      setAddrs(list);
      if (list[0]) setA(list[0]);
      else setA((x) => ({ ...x, name: user.name, phone: user.phone || '' }));
    }).catch(() => {});
  }, [user]);

  if (!items.length)
    return (
      <div className="card mx-auto max-w-xl p-10 text-center">
        <h2 className="mb-4 text-xl font-bold">Your bag is empty</h2>
        <Link to="/shop" className="btn btn-accent">Browse T-Shirts</Link>
      </div>
    );

  const sub = items.reduce((s, i) => s + i.price * i.qty, 0);
  const disc = coupon === 'FIRST10' ? Math.round(sub * 0.1) : coupon === 'VORIX200' && sub >= 799 ? 200 : 0;
  const ship = sub - disc >= 999 ? 0 : 79;
  const cod = pay === 'COD' ? 49 : 0;
  const total = Math.max(0, sub - disc + ship + cod);
  const set = (k) => (e) => setA({ ...a, [k]: e.target.value });

  const applyCoupon = () => {
    const c = cpIn.trim().toUpperCase();
    if (!c) return setCoupon('');
    if (c === 'FIRST10' || (c === 'VORIX200' && sub >= 799)) { setCoupon(c); toast(`${c} applied`); }
    else { setCoupon(''); toast('Invalid or ineligible promo code'); }
  };

  const place = async (e) => {
    e.preventDefault();
    setErr('');
    if (!/^\d{6}$/.test(a.pin)) return setErr('Enter a valid 6-digit PIN code.');
    if (!/^[6-9]\d{9}$/.test(a.phone)) return setErr('Enter a valid 10-digit Indian mobile number.');
    setBusy(true);
    try {
      await api('/orders', {
        method: 'POST',
        body: { items: items.map(({ productId, size, qty }) => ({ productId, size, qty })), address: a, payment: pay, coupon },
      });
      clear();
      toast('Order placed!');
      nav('/profile');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  const row = (l, v, cls = '') => <div className={`flex justify-between ${cls}`}><span>{l}</span><span>{v}</span></div>;

  return (
    <>
      <h1 className="mb-5 text-[28px] font-black">Shopping Bag &amp; Checkout</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          {items.map((it, idx) => (
            <div key={it.productId + it.size} className="card mb-3 flex items-center gap-3.5 p-3.5">
              <img src={asset(it.img)} alt="" className="h-[72px] w-[72px] rounded-[10px] object-cover" />
              <div className="flex-1">
                <strong>{it.name}</strong>
                <div className="text-xs text-fg2">Size: {it.size}</div>
                <div className="font-extrabold">{inr(it.price)}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => change(idx, -1)} aria-label="Decrease">−</button>
                <strong>{it.qty}</strong>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => change(idx, 1)} aria-label="Increase">+</button>
              </div>
            </div>
          ))}
          <div className="card flex gap-2 p-3.5">
            <input className="input" value={cpIn} onChange={(e) => setCpIn(e.target.value)} placeholder="Promo: FIRST10 or VORIX200" />
            <button type="button" className="btn btn-accent" onClick={applyCoupon}>Apply</button>
          </div>
        </div>

        <form onSubmit={place} className="card flex flex-col gap-3 p-6">
          <h2 className="m-0 text-lg font-extrabold">Checkout (India)</h2>
          {!user ? (
            <div className="rounded-xl border border-line bg-bg p-4 text-[13px]">
              Please <Link to="/login" state={{ from: '/cart' }} className="font-bold text-gold">log in</Link> or{' '}
              <Link to="/signup" state={{ from: '/cart' }} className="font-bold text-gold">sign up</Link> to place your order. Your bag is saved.
            </div>
          ) : (
            <>
              {addrs.length > 0 && (
                <select className="input" onChange={(e) => setA(addrs.find((x) => x._id === e.target.value) || blank)} defaultValue={addrs[0]._id}>
                  {addrs.map((x) => <option key={x._id} value={x._id}>{x.label} — {x.line1}, {x.city} {x.pin}</option>)}
                  <option value="">+ Enter a new address</option>
                </select>
              )}
              <input required className="input" placeholder="Full name" value={a.name} onChange={set('name')} />
              <input required className="input" inputMode="numeric" maxLength={10} placeholder="Mobile (10 digits)" value={a.phone} onChange={(e) => setA({ ...a, phone: e.target.value.replace(/\D/g, '') })} />
              <input required className="input" placeholder="House no., street, area" value={a.line1} onChange={set('line1')} />
              <div className="grid grid-cols-2 gap-2">
                <input required className="input" placeholder="City" value={a.city} onChange={set('city')} />
                <input required className="input" placeholder="State" value={a.state} onChange={set('state')} />
              </div>
              <input required className="input" inputMode="numeric" maxLength={6} placeholder="6-digit PIN code" value={a.pin} onChange={(e) => setA({ ...a, pin: e.target.value.replace(/\D/g, '') })} />
            </>
          )}
          <div className="flex gap-2">
            {['UPI', 'Card', 'COD'].map((m) => (
              <button key={m} type="button" onClick={() => setPay(m)} className={`btn flex-1 ${pay === m ? 'btn-accent' : 'btn-outline'}`}>{m}</button>
            ))}
          </div>
          <div className="space-y-1 border-t border-line pt-3 text-[13px]">
            {row('Subtotal', inr(sub))}
            {disc > 0 && row('Discount', '−' + inr(disc), 'text-success')}
            {row('Shipping', ship === 0 ? 'FREE' : inr(ship))}
            {cod > 0 && row('COD Fee', inr(cod))}
            {row('Total (Incl. GST)', inr(total), 'mt-2 text-base font-black')}
          </div>
          {err && <div role="alert" className="text-xs text-danger">{err}</div>}
          <button type="submit" disabled={!user || busy} className="btn btn-accent !py-3.5">{busy ? 'Placing…' : `Place Order • ${inr(total)}`}</button>
        </form>
      </div>
    </>
  );
}
