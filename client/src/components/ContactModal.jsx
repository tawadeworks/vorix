import { useState } from 'react';
import Modal from './Modal.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const SUBJECTS = ['Order help', 'Returns & exchange', 'Sizing advice', 'Payment issue', 'Other'];

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Enter your name.';
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email.';
  if (f.phone && !/^[6-9]\d{9}$/.test(f.phone)) e.phone = 'Enter a valid 10-digit Indian mobile number.';
  if (!f.subject) e.subject = 'Choose a topic.';
  if (f.message.trim().length < 10) e.message = 'Message must be at least 10 characters.';
  return e;
}

export default function ContactModal({ onClose }) {
  const { user } = useAuth();
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', phone: user?.phone || '', subject: '', message: '' });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [srv, setSrv] = useState('');

  const change = (k, v) => {
    const n = { ...f, [k]: v };
    setF(n);
    if (touched[k] || Object.keys(touched).length) setErrors(validate(n));
  };
  const blur = (k) => { setTouched((t) => ({ ...t, [k]: true })); setErrors(validate(f)); };
  const show = (k) => (touched[k] ? errors[k] : '');

  const submit = async (e) => {
    e.preventDefault();
    const v = validate(f);
    setErrors(v);
    setTouched({ name: 1, email: 1, phone: 1, subject: 1, message: 1 });
    if (Object.keys(v).length) return;
    setBusy(true); setSrv('');
    try { await api('/contact', { method: 'POST', body: f }); setSent(true); }
    catch (x) { setSrv(x.message); } finally { setBusy(false); }
  };

  const Err = ({ k }) => (show(k) ? <div role="alert" className="mt-1 text-xs text-danger">{show(k)}</div> : null);
  const cls = (k) => `input ${show(k) ? '!border-danger' : ''}`;

  if (sent)
    return (
      <Modal title="Contact Us" onClose={onClose}>
        <div className="py-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-2xl text-success">✓</div>
          <h2 className="m-0 text-xl font-black">Thank you, {f.name.split(' ')[0]}!</h2>
          <p className="mx-auto mb-5 mt-2 max-w-[320px] text-[13px] text-fg2">
            We've received your message. Our team will reply at <strong>{f.email}</strong> within 24 hours.
          </p>
          <button type="button" className="btn btn-accent" onClick={onClose}>Close</button>
        </div>
      </Modal>
    );

  return (
    <Modal title="Contact Us" onClose={onClose}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        <p className="m-0 text-xs text-fg2">Questions about an order, sizing or returns? Write to us — care@vorix.in</p>
        <div>
          <input className={cls('name')} placeholder="Full name" value={f.name} onChange={(e) => change('name', e.target.value)} onBlur={() => blur('name')} />
          <Err k="name" />
        </div>
        <div>
          <input className={cls('email')} type="email" placeholder="Email" value={f.email} onChange={(e) => change('email', e.target.value)} onBlur={() => blur('email')} />
          <Err k="email" />
        </div>
        <div>
          <input className={cls('phone')} inputMode="numeric" maxLength={10} placeholder="Mobile (optional, 10 digits)" value={f.phone}
            onChange={(e) => change('phone', e.target.value.replace(/\D/g, ''))} onBlur={() => blur('phone')} />
          <Err k="phone" />
        </div>
        <div>
          <select className={cls('subject')} value={f.subject} onChange={(e) => change('subject', e.target.value)} onBlur={() => blur('subject')}>
            <option value="">Select a topic…</option>
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </select>
          <Err k="subject" />
        </div>
        <div>
          <textarea className={cls('message') + ' min-h-[100px] resize-y'} maxLength={1000} placeholder="How can we help?" value={f.message}
            onChange={(e) => change('message', e.target.value)} onBlur={() => blur('message')} />
          <Err k="message" />
        </div>
        {srv && <div role="alert" className="text-xs text-danger">{srv}</div>}
        <button className="btn btn-accent !py-3" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
      </form>
    </Modal>
  );
}
