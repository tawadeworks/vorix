import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import ContactModal from './ContactModal.jsx';
import NotificationBell from './NotificationBell.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const link = ({ isActive }) => 'nav-link' + (isActive ? ' active' : '');

export default function Layout() {
  const { theme, toggle } = useTheme();
  const { count } = useCart();
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [contact, setContact] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="border-b border-line bg-bg2 px-4 py-2 text-center text-[11px] font-bold uppercase tracking-[0.08em] text-fg2">
        Free Pan-India Shipping Above ₹999 • UPI &amp; COD Available • 15-Day Easy Exchange
      </div>
      <header className="sticky top-0 z-40 border-b border-line bg-bg">
        <div className="container-x flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 text-lg font-black">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-accent font-black text-accent-contrast">V</span>
            <span>VORIX<span className="text-gold">.</span></span>
          </Link>
          <nav className="hidden flex-wrap items-center gap-1.5 sm:flex">
            <NavLink to="/" end className={link}>Home</NavLink>
            <NavLink to="/shop" className={link}>All Tees</NavLink>
            <NavLink to="/blogs" className={link}>Blogs</NavLink>
            {user && <NavLink to="/profile" className={link}>Profile</NavLink>}
            <button type="button" className="nav-link" onClick={() => setContact(true)}>Contact Us</button>
          </nav>
          <div className="flex items-center gap-2">
            {user && <NotificationBell />}
            {!user && <NavLink to="/login" className="btn btn-outline btn-pill">Login</NavLink>}
            <button type="button" className="btn btn-outline btn-pill" onClick={toggle} aria-label="Toggle theme">
              {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
            </button>
            {user && <button type="button" className="btn btn-outline btn-pill hidden sm:inline-flex" onClick={logout}>Logout</button>}
            <Link to="/cart" className="btn btn-accent btn-pill">Bag ({count})</Link>
          </div>
        </div>
        <nav className="container-x flex gap-1.5 overflow-x-auto pb-2 sm:hidden">
          <NavLink to="/" end className={link}>Home</NavLink>
          <NavLink to="/shop" className={link}>All Tees</NavLink>
          <NavLink to="/blogs" className={link}>Blogs</NavLink>
            {user && <NavLink to="/profile" className={link}>Profile</NavLink>}
            <button type="button" className="nav-link" onClick={() => setContact(true)}>Contact Us</button>
          {user && <button type="button" className="nav-link" onClick={logout}>Logout</button>}
        </nav>
      </header>
      <main className="container-x flex-1 pb-16 pt-8"><Outlet /></main>
      {contact && <ContactModal onClose={() => setContact(false)} />}
      <footer className="border-t border-line bg-bg2 py-9 text-xs text-fg2">
        <div className="container-x flex flex-wrap justify-between gap-4">
          <div><strong>VORIX</strong> — Men's Heavyweight &amp; Supima T-Shirts • Tiruppur cotton, made in India</div>
          <div>Support: care@vorix.in • GSTIN: 33AABCV1234F1Z5 • All prices incl. GST</div>
        </div>
      </footer>
    </div>
  );
}
