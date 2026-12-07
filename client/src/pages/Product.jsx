import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, inr, pctOff, asset } from '../lib/api.js';
import { useCart } from '../context/CartContext.jsx';
import SizeGuide from '../components/SizeGuide.jsx';
import Stars from '../components/Stars.jsx';
import Reviews from '../components/Reviews.jsx';

export default function Product() {
  const { id } = useParams();
  const { add } = useCart();
  const [p, setP] = useState(null);
  const [err, setErr] = useState('');
  const [size, setSize] = useState('M');
  const [guide, setGuide] = useState(false);
  const [pin, setPin] = useState('');
  const [pinRes, setPinRes] = useState(null);

  useEffect(() => { setP(null); api(`/products/${id}`).then(setP).catch((e) => setErr(e.message)); }, [id]);

  useEffect(() => { if (p && location.hash === '#reviews') document.getElementById('reviews')?.scrollIntoView(); }, [p]);

  if (err) return <div className="py-24 text-center text-fg2">{err} <Link to="/shop" className="underline">Back to shop</Link></div>;
  if (!p) return <div className="py-24 text-center text-fg2">Loading…</div>;

  const check = () => setPinRes(/^[1-9]\d{5}$/.test(pin.trim())
    ? { ok: true, msg: `✓ Delivery to ${pin.trim()} in 2–4 days. COD & Free Exchange available.` }
    : { ok: false, msg: 'Enter a valid 6-digit PIN code.' });

  return (
    <>
      <Link to="/shop" className="mb-4 inline-block text-[13px] text-fg2">← Back to All T-Shirts</Link>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card"><div className="aspect-square bg-bg2"><img src={asset(p.img)} alt={p.name} className="h-full w-full object-cover" /></div></div>
        <div className="flex flex-col gap-4">
          <div className="text-xs font-bold uppercase text-gold">{p.fit} Fit • {p.gsm} GSM</div>
          <h1 className="m-0 text-[28px] font-black">{p.name}</h1>
          <a href="#reviews" className="flex items-center gap-2 text-[13px]"><Stars value={p.rating} size={16} /><strong>{p.rating.toFixed(1)}</strong><span className="text-muted">{p.ratingCount > 0 ? `(${p.ratingCount} review${p.ratingCount > 1 ? "s" : ""})` : "(no reviews yet)"}</span></a>
          <div>
            <span className="text-[28px] font-black">{inr(p.price)}</span>{' '}
            <span className="text-xs text-muted line-through">{inr(p.mrp)}</span>{' '}
            <span className="text-[11px] font-bold text-success">{pctOff(p)}% OFF (Incl. GST)</span>
          </div>
          <div>
            <div className="mb-2 flex justify-between text-xs">
              <span>Select Size: <strong>{size}</strong></span>
              <button type="button" onClick={() => setGuide(true)} className="border-none bg-transparent font-bold text-gold">Size Guide</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {['S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                <button key={s} type="button" onClick={() => setSize(s)} className={`btn ${size === s ? 'btn-accent' : 'btn-outline'}`}>{s}</button>
              ))}
            </div>
          </div>
          <button type="button" disabled={p.stock === 0} onClick={() => add(p, size, 1)} className="btn btn-accent !py-3.5">
            {p.stock === 0 ? 'Sold out' : `Add to Bag — ${inr(p.price)}`}
          </button>
          {p.stock > 0 && p.stock <= 15 && <div className="text-xs font-bold text-danger">Only {p.stock} left!</div>}
          <div className="card p-4">
            <div className="mb-2 text-xs font-bold">Check Indian PIN Code Delivery &amp; COD</div>
            <div className="flex gap-2">
              <input className="input" inputMode="numeric" maxLength={6} placeholder="e.g. 421503" value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && check()} />
              <button type="button" className="btn btn-accent" onClick={check}>Check</button>
            </div>
            {pinRes && <div className={`mt-2 text-xs ${pinRes.ok ? 'text-success' : 'text-danger'}`}>{pinRes.msg}</div>}
          </div>
          <p className="m-0 text-[13px] text-fg2">Fabric: {p.fabric} ({p.gsm} GSM). Pre-shrunk &amp; bio-washed in Tiruppur, India.</p>
        </div>
      </div>
      <Reviews productId={p._id} onSummary={(x) => setP((cur) => ({ ...cur, ...x }))} />
      {guide && <SizeGuide onClose={() => setGuide(false)} />}
    </>
  );
}
