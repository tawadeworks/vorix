import { createContext, useCallback, useContext, useRef, useState } from 'react';

const Ctx = createContext(null);
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState('');
  const timer = useRef();
  const toast = useCallback((m) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(''), 2400);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      {msg && (
        <div role="status" className="fixed bottom-5 right-5 z-[60] rounded-xl border border-line bg-surface px-[18px] py-3 text-[13px] font-semibold shadow-2xl">
          {msg}
        </div>
      )}
    </Ctx.Provider>
  );
}
