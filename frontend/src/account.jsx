import { createContext, useContext, useState } from 'react';
import { api } from './api.js';

// Sesión única para todos los roles (tabla `usuario`): comprador, vendedor, programador y administrador.
const A = createContext();
export const useAccount = () => useContext(A);
// limpia restos de las cuentas simuladas de versiones anteriores
['cuentas', 'cliente'].forEach((k) => localStorage.removeItem(k));

export function AccountProvider({ children }) {
  const [user, setUserState] = useState(() => (localStorage.getItem('token') ? JSON.parse(localStorage.getItem('user') || 'null') : null));
  const setUser = (u) => { localStorage.setItem('user', JSON.stringify(u)); setUserState(u); };
  const start = (r) => { localStorage.setItem('token', r.token); setUser(r.user); return r.user; };

  const login = async (email, password) => start(await api('/auth/login', { method: 'POST', body: { email, password } }));
  const register = async (d) => start(await api('/auth/register', { method: 'POST', body: d }));
  const logout = async () => {
    if (localStorage.getItem('token')) await api('/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('token'); localStorage.removeItem('user'); setUserState(null);
  };
  const isStaff = !!user && user.rol !== 'comprador';
  return <A.Provider value={{ user, isStaff, login, register, logout, setUser }}>{children}</A.Provider>;
}
