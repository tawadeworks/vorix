import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { inr, pctOff, asset } from '../lib/api.js';
import Stars from './Stars.jsx';

export default function ProductCard({ p }) {
  const { add } = useCart();
  const { user, wishlist, toggleWish } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const liked = wishlist.includes(p._id);

  const wish = async () => {
    if (!user) return nav('/login', { state: { from: '/shop' } });
    try { toast((await toggleWish(p._id)) ? 'Saved to wishlist' : 'Removed from wishlist'); } catch (e) { toast(e.message); }
  };

  return (
    <div className="card group">
      <Link to={`/product/${p._id}`} className="relative block aspect-square overflow-hidden bg-bg2">
        <img src={asset(p.img)} alt={p.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-extrabold uppercase text-white">{p.badge}</span>
        <span className="absolute bottom-3 left-3 rounded-md bg-black/70 px-2 py-[3px] text-[10px] font-bold text-amber-300">{p.gsm} GSM • {p.fit}</span>
        {p.stock === 0 && <span className="absolute right-3 top-3 rounded-full bg-danger px-2.5 py-1 text-[10px] font-extrabold uppercase text-white">Sold out</span>}
      </Link>
      <div className="flex flex-col gap-2.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/product/${p._id}`} className="text-sm font-bold">{p.name}</Link>
          <button type="button" onClick={wish} aria-label="Toggle wishlist" className={`text-lg leading-none ${liked ? 'text-danger' : 'text-muted'}`}>{liked ? '♥' : '♡'}</button>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted"><Stars value={p.rating} size={13} /><span className="font-semibold text-fg2">{p.rating.toFixed(1)}</span>{p.ratingCount > 0 && <span>({p.ratingCount})</span>}</div>
        <div className="text-xs text-muted">{p.fabric}</div>
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[17px] font-extrabold">{inr(p.price)}</span>
            <span className="ml-1.5 text-xs text-muted line-through">{inr(p.mrp)}</span>
            <span className="ml-1.5 text-[11px] font-bold text-success">{pctOff(p)}% OFF</span>
          </div>
          <button type="button" className="btn btn-accent btn-sm" disabled={p.stock === 0} onClick={() => add(p, 'M', 1)}>+ Bag</button>
        </div>
      </div>
    </div>
  );
}
