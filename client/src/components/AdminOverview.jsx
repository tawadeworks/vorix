import { inr, asset } from '../lib/api.js';

const delta = (now, prev) => {
  if (!prev) return now ? { t: 'New', up: true } : null;
  const p = Math.round(((now - prev) / prev) * 100);
  return { t: `${p >= 0 ? '▲' : '▼'} ${Math.abs(p)}% vs yesterday`, up: p >= 0 };
};

function Stat({ label, value, sub, tone }) {
  return (
    <div className="card p-5">
      <div className="text-[11px] font-bold uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 text-[26px] font-black leading-tight">{value}</div>
      {sub && <div className={`mt-1 text-xs ${tone === 'up' ? 'text-success' : tone === 'down' ? 'text-danger' : 'text-fg2'}`}>{sub}</div>}
    </div>
  );
}

export default function AdminOverview({ s }) {
  if (!s) return <p className="text-fg2">Loading…</p>;
  const d = delta(s.today.revenue, s.yesterday.revenue);
  const max = Math.max(1, ...s.daily.map((x) => x.revenue));
  const dayName = (x) => new Date(x).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'Asia/Kolkata' });
  const payTotal = Object.values(s.byPayment).reduce((a, b) => a + b, 0);

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-3 text-lg font-extrabold">Today's business</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Revenue today" value={inr(s.today.revenue)} sub={d?.t} tone={d ? (d.up ? 'up' : 'down') : undefined} />
          <Stat label="Orders today" value={s.today.orders} sub={`${s.today.units} T-shirt${s.today.units === 1 ? '' : 's'} sold`} />
          <Stat label="Avg. order value" value={inr(s.today.avgOrder)} sub="Today" />
          <Stat label="Cancelled / returns" value={`${s.today.cancelled} / ${s.today.returned}`} sub="Orders placed today" />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Last 7 days" value={inr(s.week.revenue)} sub={`${s.week.orders} orders`} />
        <Stat label="Last 30 days" value={inr(s.month.revenue)} sub={`${s.month.orders} orders • ${s.month.units} tees`} />
        <Stat label="All time" value={inr(s.allTime.revenue)} sub={`${s.allTime.orders} orders`} />
        <Stat label="Customers" value={s.customers} sub={`${s.newCustomersToday} new today`} />
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <h3 className="m-0 mb-4 text-sm font-extrabold">Revenue — last 7 days</h3>
          <div className="flex h-44 items-end gap-3">
            {s.daily.map((x, i) => (
              <div key={x.date} className="flex flex-1 flex-col items-center gap-1.5" title={`${inr(x.revenue)} • ${x.orders} orders`}>
                <span className="text-[10px] text-muted">{x.revenue ? inr(x.revenue) : ''}</span>
                <div className={`w-full rounded-t-md ${i === 6 ? 'bg-accent' : 'bg-fg2/40'}`} style={{ height: `${Math.max(3, (x.revenue / max) * 100)}%` }} />
                <span className="text-[11px] text-fg2">{dayName(x.date)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="m-0 mb-3 text-sm font-extrabold">Needs attention</h3>
          <ul className="m-0 list-none space-y-2 p-0 text-[13px]">
            {[['Processing', 'Processing (to pack)'], ['Packed', 'Packed (to ship)'], ['Shipped', 'Out for delivery'], ['Return Requested', 'Return requests']].map(([k, l]) => (
              <li key={k} className="flex justify-between"><span className="text-fg2">{l}</span><strong className={k === 'Return Requested' && s.pending[k] ? 'text-danger' : ''}>{s.pending[k] || 0}</strong></li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <h3 className="m-0 mb-3 text-sm font-extrabold">Top sellers (30 days)</h3>
          {s.topProducts.length === 0 && <p className="m-0 text-[13px] text-fg2">No sales yet.</p>}
          <div className="space-y-3">
            {s.topProducts.map((p) => (
              <div key={p.name} className="flex items-center gap-3 text-[13px]">
                <img src={asset(p.img)} alt="" className="h-10 w-10 rounded-lg object-cover" />
                <div className="flex-1"><div className="font-semibold">{p.name}</div><div className="text-xs text-muted">{p.units} sold</div></div>
                <strong>{inr(p.revenue)}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="m-0 mb-3 text-sm font-extrabold">Low stock (10 or fewer)</h3>
          {s.lowStock.length === 0 && <p className="m-0 text-[13px] text-fg2">All SKUs are well stocked.</p>}
          <div className="space-y-3">
            {s.lowStock.map((p) => (
              <div key={p._id} className="flex items-center gap-3 text-[13px]">
                <img src={asset(p.img)} alt="" className="h-10 w-10 rounded-lg object-cover" />
                <div className="flex-1 font-semibold">{p.name}</div>
                <strong className={p.stock === 0 ? 'text-danger' : 'text-gold'}>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="m-0 mb-3 text-sm font-extrabold">Payment mix (30 days)</h3>
          {payTotal === 0 && <p className="m-0 text-[13px] text-fg2">No orders yet.</p>}
          <div className="space-y-3">
            {Object.entries(s.byPayment).map(([k, n]) => (
              <div key={k} className="text-[13px]">
                <div className="mb-1 flex justify-between"><span>{k}</span><span className="text-fg2">{n} • {Math.round((n / payTotal) * 100)}%</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-bg"><div className="h-full bg-gold" style={{ width: `${(n / payTotal) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
