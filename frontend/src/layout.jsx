import { Link, NavLink, Outlet } from 'react-router-dom';
import { Icon } from './ui.jsx';
import { useCart } from './cart.jsx';
import { useAccount } from './account.jsx';

export function StoreLayout() {
  const { count } = useCart();
  const { user, isStaff } = useAccount();
  return (
    <>
      <header className="nav">
        <div className="container navin">
          <Link to="/" className="brand">MODA<span>·</span>STORE</Link>
          <nav className="links">
            <NavLink to="/" end>Inicio</NavLink>
            <NavLink to="/tienda">Tienda</NavLink>
            <NavLink to="/nosotros">Nosotros</NavLink>
            <NavLink to="/contacto">Contacto</NavLink>
          </nav>
          <div className="navact">
            {isStaff && <Link to="/admin" className="iconbtn"><Icon n="dashboard" /><span className="hide-sm">Panel</span></Link>}
            <Link to={user ? '/perfil' : '/ingresar'} className="iconbtn"><Icon n="user" /><span className="hide-sm">{user ? user.name.split(' ')[0] : 'Ingresar'}</span></Link>
            <Link to="/carrito" className="iconbtn" title="Carrito"><Icon n="cart" />{count > 0 && <b className="badge-n">{count}</b>}</Link>
          </div>
        </div>
      </header>
      <main className="container page"><Outlet /></main>
      <footer className="footer">
        <div className="container fgrid">
          <div><div className="brand">MODA<span>·</span>STORE</div><p className="muted small">Proyecto demo de tienda de ropa en línea.</p></div>
          <div><h4>Tienda</h4><Link to="/tienda">Catálogo</Link><Link to="/carrito">Carrito</Link></div>
          <div><h4>Cuenta</h4><Link to="/ingresar">Ingresar</Link><Link to="/registro">Crear cuenta</Link><Link to="/perfil">Mi perfil</Link></div>
          <div><h4>Equipo</h4><Link to="/admin">Panel del personal</Link></div>
        </div>
      </footer>
    </>
  );
}
