import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { fmtDate } from '../lib/api.js';

export default function NotificationBell() {
  const { notifs, markRead } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const box = useRef();
  const unread = notifs.filter((n) => !n.read).length;

  useEffect(() => {
    if (!open) return;
    const away = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);

  const toggle = () => { if (open) markRead(); setOpen(!open); };

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={toggle} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} className="btn btn-outline btn-pill relative !px-3">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
        {unread > 0 && <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-extrabold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="card absolute right-0 top-full z-50 mt-2 w-[320px] max-w-[88vw] shadow-2xl">
          <div className="border-b border-line px-4 py-3 text-sm font-extrabold">Order updates</div>
          <div className="max-h-[340px] overflow-y-auto">
            {notifs.length === 0 && <p className="m-0 p-4 text-[13px] text-fg2">No updates yet.</p>}
            {notifs.map((n) => (
              <button key={n._id} type="button" onClick={() => { markRead(); setOpen(false); nav('/profile'); }}
                className="block w-full border-b border-line px-4 py-3 text-left text-[13px] last:border-0 hover:bg-bg2">
                <div className={n.read ? 'text-fg2' : 'font-semibold'}>{!n.read && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-gold" />}{n.message}</div>
                <div className="mt-1 text-[11px] text-muted">{fmtDate(n.createdAt)}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
