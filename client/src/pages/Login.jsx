import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import PasswordInput from '../components/PasswordInput.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login({ mode }) {
  const signup = mode === 'signup';
  const { user, login, signup: doSignup } = useAuth();
  const nav = useNavigate();
  const from = useLocation().state?.from || '/profile';
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });

  if (user) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      signup ? await doSignup(f) : await login(f.email, f.password);
      nav(from, { replace: true });
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="card mx-auto flex max-w-[420px] flex-col gap-3 p-7">
      <h1 className="m-0 text-2xl font-black">{signup ? 'Create your account' : 'Welcome back'}</h1>
      {signup && <input className="input" required placeholder="Full name" value={f.name} onChange={on('name')} />}
      <input className="input" required type="email" placeholder="Email" value={f.email} onChange={on('email')} />
      {signup && <input className="input" inputMode="numeric" maxLength={10} placeholder="Mobile (10 digits, optional)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} />}
      <PasswordInput required minLength={signup ? 6 : undefined} placeholder="Password" value={f.password} onChange={on('password')} />
      {err && <div role="alert" className="text-xs text-danger">{err}</div>}
      <button className="btn btn-accent !py-3" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
      <p className="m-0 text-center text-xs text-fg2">
        {signup ? <>Already have an account? <Link to="/login" state={{ from }} className="font-bold text-gold">Log in</Link></>
          : <>New to Vorix? <Link to="/signup" state={{ from }} className="font-bold text-gold">Create an account</Link></>}
      </p>
    </form>
  );
}
