import { createContext, useContext, useEffect, useState } from 'react';
const Ctx = createContext();
export const useCart = () => useContext(Ctx);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => JSON.parse(localStorage.getItem('cart') || '[]'));
  useEffect(() => localStorage.setItem('cart', JSON.stringify(items)), [items]);
  const add = (p) => setItems((cur) =>
    cur.some((i) => i.id === p.id)
      ? cur.map((i) => (i.id === p.id ? { ...i, cantidad: i.cantidad + 1 } : i))
      : [...cur, { id: p.id, title: p.title, precio: p.precio, imagen_id: p.imagen_id, cantidad: 1 }]);
  const setQty = (id, cantidad) => setItems((cur) =>
    cantidad < 1 ? cur.filter((i) => i.id !== id) : cur.map((i) => (i.id === id ? { ...i, cantidad } : i)));
  const clear = () => setItems([]);
  const count = items.reduce((s, i) => s + i.cantidad, 0);
  const total = items.reduce((s, i) => s + i.cantidad * i.precio, 0);
  return <Ctx.Provider value={{ items, add, setQty, clear, count, total }}>{children}</Ctx.Provider>;
}
