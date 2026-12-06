import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, fmtDate } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Stars from './Stars.jsx';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

export default function Reviews({ productId, onSummary }) {
  const { user } = useAuth();
  const toast = useToast();
  const loc = useLocation();
  const [list, setList] = useState(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api(`/products/${productId}/reviews`).then(setList).catch(() => setList([]));
  useEffect(() => { load(); }, [productId]); // eslint-disable-line

  // Pre-fill the form with the user's existing review so they can edit it.
  useEffect(() => {
    const mine = list?.find((r) => r.userId === user?.id);
    if (mine) { setRating(mine.rating); setTitle(mine.title); setComment(mine.comment); }
  }, [list, user]);

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!rating) return setErr('Please choose a star rating.');
    if (comment.trim().length < 5) return setErr('Write at least 5 characters in your review.');
    setBusy(true);
    try {
      const s = await api(`/products/${productId}/reviews`, { method: 'POST', body: { rating, title, comment } });
      onSummary?.(s);
      toast('Thanks for your review!');
      load();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: list?.filter((r) => r.rating === n).length || 0 }));
  const avg = list?.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : 0;
  const mine = list?.some((r) => r.userId === user?.id);

  return (
    <section id="reviews" className="mt-12 scroll-mt-24">
      <h2 className="mb-4 text-[22px] font-extrabold">Ratings &amp; Reviews</h2>
      <div className="grid gap-6 md:grid-cols-[320px_1fr]">
        <div className="flex flex-col gap-5">
          <div className="card p-5">
            {list?.length ? (
              <>
                <div className="flex items-end gap-3">
                  <span className="text-5xl font-black leading-none">{avg.toFixed(1)}</span>
                  <div><Stars value={avg} size={18} /><div className="text-xs text-muted">{list.length} review{list.length > 1 && 's'}</div></div>
                </div>
                <div className="mt-4 space-y-1.5">
                  {dist.map(({ n, c }) => (
                    <div key={n} className="flex items-center gap-2 text-xs">
                      <span className="w-6">{n}★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-bg"><div className="h-full bg-gold" style={{ width: `${(c / list.length) * 100}%` }} /></div>
                      <span className="w-5 text-right text-muted">{c}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : <p className="m-0 text-[13px] text-fg2">{list ? 'No reviews yet. Be the first to review this tee!' : 'Loading…'}</p>}
          </div>

          <div className="card p-5">
            <h3 className="m-0 mb-3 text-sm font-extrabold">{mine ? 'Edit your review' : 'Write a review'}</h3>
            {!user ? (
              <p className="m-0 text-[13px] text-fg2"><Link to="/login" state={{ from: loc.pathname }} className="font-bold text-gold">Log in</Link> to rate and review this product.</p>
            ) : (
              <form onSubmit={submit} className="flex flex-col gap-3">
                <div>
                  <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} onMouseEnter={() => setHover(n)}
                        className={`text-3xl leading-none transition ${n <= (hover || rating) ? 'text-gold' : 'text-line'}`}>★</button>
                    ))}
                  </div>
                  <div className="mt-1 h-4 text-xs text-muted">{LABELS[hover || rating]}</div>
                </div>
                <input className="input" maxLength={80} placeholder="Headline (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
                <textarea className="input min-h-[90px] resize-y" maxLength={1000} placeholder="How are the fit, fabric and feel?" value={comment} onChange={(e) => setComment(e.target.value)} />
                {err && <div role="alert" className="text-xs text-danger">{err}</div>}
                <button className="btn btn-accent" disabled={busy}>{busy ? 'Saving…' : mine ? 'Update review' : 'Submit review'}</button>
              </form>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {list?.map((r) => (
            <div key={r._id} className="card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Stars value={r.rating} />
                {r.title && <strong className="text-sm">{r.title}</strong>}
              </div>
              <p className="my-2 text-[13px] text-fg2">{r.comment}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>{r.name}</span><span>• {fmtDate(r.createdAt)}</span>
                {r.verified && <span className="font-bold text-success">✓ Verified buyer</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
