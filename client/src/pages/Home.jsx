import { asset } from '../lib/api.js';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard.jsx';
import useProducts from '../components/useProducts.js';

export default function Home() {
  const { products, loading, error } = useProducts('');
  return (
    <>
      <section className="card mb-10 grid items-center md:grid-cols-[1.1fr_0.9fr]">
        <div className="p-6 md:p-11">
          <span className="chip">Drop 04 • Tiruppur Heavyweight Cotton</span>
          <h1 className="mb-3 mt-4 text-[clamp(28px,4vw,46px)] font-black leading-[1.08]">
            Built for Indian Summers.<br />Cut for Streetwear.
          </h1>
          <p className="mb-6 max-w-[500px] text-[15px] text-fg2">
            240 GSM French Terry &amp; 100% Supima Cotton men's t-shirts. Pre-shrunk, bio-washed, zero-sag ribbed collars — crafted in India.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/shop" className="btn btn-accent">Shop All T-Shirts</Link>
            <Link to="/shop?fit=Oversized" className="btn btn-outline">View 240 GSM Oversized</Link>
          </div>
        </div>
        <img src={asset('/images/hero.png')} alt="Indian male model in oversized t-shirt" className="h-[300px] w-full object-cover object-top md:h-[440px]" />
      </section>

      <section>
        <h2 className="mb-4 text-[22px] font-extrabold">Trending Men's Tees</h2>
        {error && <p className="text-danger">{error}</p>}
        {loading ? <p className="text-fg2">Loading…</p> : (
          <div className="grid gap-[18px] sm:grid-cols-2 lg:grid-cols-4">
            {products.slice(0, 4).map((p) => <ProductCard key={p._id} p={p} />)}
          </div>
        )}
      </section>
    </>
  );
}
