import { createContext, useContext, useState } from 'react';
const T = createContext(() => {});
export const useToast = () => useContext(T);
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const toast = (msg, type = 'ok') => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, msg, type }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 3500);
  };
  return (
    <T.Provider value={toast}>
      {children}
      <div className="toasts">{list.map((t) => <div key={t.id} className={'toast ' + t.type}>{t.msg}</div>)}</div>
    </T.Provider>
  );
}
