import { createContext, useContext, useEffect, useState } from 'react';
import { useToast } from './ToastContext.jsx';

const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

// Cart lines keep a product snapshot for display; the server re-prices at checkout.
export function CartProvider({ children }) {
  const toast = useToast();
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vorix_cart')) || []; } catch { return []; }
  });
  useEffect(() => { localStorage.setItem('vorix_cart', JSON.stringify(items)); }, [items]);

  const add = (p, size = 'M', qty = 1) => {
    setItems((cur) => {
      const ex = cur.find((i) => i.productId === p._id && i.size === size);
      if (ex) return cur.map((i) => (i === ex ? { ...i, qty: i.qty + qty } : i));
      return [...cur, { productId: p._id, name: p.name, img: p.img, price: p.price, size, qty }];
    });
    toast(`${p.name} (${size}) added to bag`);
  };
  const change = (idx, d) =>
    setItems((cur) => cur.map((i, n) => (n === idx ? { ...i, qty: i.qty + d } : i)).filter((i) => i.qty > 0));
  const clear = () => setItems([]);
  const count = items.reduce((s, i) => s + i.qty, 0);

  return <Ctx.Provider value={{ items, add, change, clear, count }}>{children}</Ctx.Provider>;
}
