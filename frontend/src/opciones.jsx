import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';
const O = createContext({ tallas: [], colores: [], css: () => '#ccc' });
export const useOpciones = () => useContext(O);
export function OpcionesProvider({ children }) {
  const [o, setO] = useState({ tallas: [], colores: [] });
  useEffect(() => { api('/opciones').then(setO).catch(() => {}); }, []);
  const css = (n) => o.colores.find((c) => c.nombre.toLowerCase() === String(n).toLowerCase())?.css || '#c9c4bb';
  return <O.Provider value={{ ...o, css }}>{children}</O.Provider>;
}
