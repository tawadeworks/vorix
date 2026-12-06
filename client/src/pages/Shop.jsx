import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import useProducts from '../components/useProducts.js';

const GSM = { All: [], '180-199': [180, 199], '200-239': [200, 239], '240+': [240, 999] };
const PRICE = { All: [], 'Under ₹900': [0, 899], '₹900 – ₹1,199': [900, 1199], '₹1,200+': [1200, 99999] };

export default function Shop() {
  const [sp, setSp] = useSearchParams();
  const set = (k, v) => { const n = new URLSearchParams(sp); v && v !== 'All' ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); };
  const fit = sp.get('fit') || 'All', gsm = sp.get('gsm') || 'All', price = sp.get('price') || 'All', sort = sp.get('sort') || 'featured', q = sp.get('q') || '';

  const qs = new URLSearchParams();
  if (fit !== 'All') qs.set('fit', fit);
  if (GSM[gsm]?.length) { qs.set('minGsm', GSM[gsm][0]); qs.set('maxGsm', GSM[gsm][1]); }
  if (PRICE[price]?.length) { qs.set('minPrice', PRICE[price][0]); qs.set('maxPrice', PRICE[price][1]); }
  if (q) qs.set('q', q);
  if (sort !== 'featured') qs.set('sort', sort);
  const { products, loading, error } = useProducts('?' + qs.toString());

  const Sel = ({ k, val, opts, w = 'sm:w-[150px]' }) => (
    <select className={`input ${w}`} value={val} onChange={(e) => set(k, e.target.value)}>
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 text-[28px] font-black">Men's T-Shirts Collection</h1>
          <p className="mt-1 text-[13px] text-fg2">{loading ? 'Loading…' : `Showing ${products.length} men's t-shirts`}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <input className="input sm:w-[200px]" placeholder="Search tees..." value={q} onChange={(e) => set('q', e.target.value)} />
          <Sel k="fit" val={fit} opts={[['All', 'All Fits'], ['Oversized', 'Oversized'], ['Regular', 'Regular'], ['Boxy', 'Boxy'], ['Waffle', 'Waffle']]} />
          <Sel k="gsm" val={gsm} opts={Object.keys(GSM).map((k) => [k, k === 'All' ? 'Any GSM' : k + ' GSM'])} />
          <Sel k="price" val={price} opts={Object.keys(PRICE).map((k) => [k, k === 'All' ? 'Any Price' : k])} w="sm:w-[160px]" />
          <Sel k="sort" val={sort} w="sm:w-[170px]" opts={[['featured', 'Sort: Featured'], ['asc', 'Price: Low to High'], ['desc', 'Price: High to Low'], ['gsm', 'Heaviest GSM'], ['rating', 'Top Rated']]} />
        </div>
      </div>
      {error && <p className="text-danger">{error}</p>}
      {!loading && !products.length && !error && <p className="py-16 text-center text-fg2">No tees match these filters.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => <ProductCard key={p._id} p={p} />)}
      </div>
    </>
  );
}
