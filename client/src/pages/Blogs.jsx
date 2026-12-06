import { Link } from 'react-router-dom';

export default function Blogs() {
  return (
    <div className="card mx-auto flex max-w-xl flex-col items-center px-6 py-16 text-center">
      <span className="chip">Blogs</span>
      <h1 className="mb-3 mt-5 text-4xl font-black">Coming Soon</h1>
      <p className="mb-7 max-w-sm text-[15px] text-fg2">
        Style guides, fabric stories and fit tips from the Vorix studio are on the way. Stay tuned!
      </p>
      <Link to="/shop" className="btn btn-accent">Shop T-Shirts meanwhile</Link>
    </div>
  );
}
