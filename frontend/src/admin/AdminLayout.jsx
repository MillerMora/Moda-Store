import { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useAccount } from '../account.jsx';
import { Icon } from '../ui.jsx';

export default function AdminLayout() {
  const nav = useNavigate();
  const { user, isStaff, logout } = useAccount();
  const [open, setOpen] = useState(false);
  if (!user) return <Navigate to="/ingresar" replace />;
  if (!isStaff) return <Navigate to="/" replace />;

  const salir = async () => { await logout(); nav('/ingresar'); };
  const links = [
    ['/admin', 'dashboard', 'Resumen', true],
    ['/admin/inventario', 'box', 'Inventario'],
    ['/admin/ventas', 'receipt', 'Ventas'],
    ['/admin/catalogos', 'tag', 'Colecciones y categorías'],
  ];
  if (user.rol === 'administrador') links.push(['/admin/personal', 'users', 'Personal']);

  return (
    <div className="adm">
      <aside className={'side' + (open ? ' open' : '')}>
        <div className="side-brand">MODA<span>·</span>STORE<small>Panel · {user.rol}</small></div>
        <nav>{links.map(([to, ic, label, end]) => (
          <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)}><Icon n={ic} />{label}</NavLink>))}</nav>
        <div className="side-foot">
          <Link to="/perfil"><Icon n="user" />Mi perfil</Link>
          <Link to="/"><Icon n="store" />Ver tienda</Link>
          <button onClick={salir}><Icon n="out" />Cerrar sesión</button>
        </div>
      </aside>
      <div className="adm-main">
        <header className="adm-top">
          <button className="menu" onClick={() => setOpen(!open)} aria-label="Menú">☰</button>
          <span className="muted">Hola, <b>{user.name}</b></span>
        </header>
        <div className="adm-body"><Outlet context={{ user }} /></div>
      </div>
    </div>
  );
}
