import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { ProductCard } from '../ui.jsx';

export default function Home() {
  const [ps, setPs] = useState([]);
  const [cols, setCols] = useState([]);
  useEffect(() => { api('/prendas').then(setPs); api('/colecciones').then(setCols); }, []);
  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">Nueva temporada</p>
          <h1>Ropa para el día a día, con carácter.</h1>
          <p className="lead">Prendas seleccionadas por colección, talla y color. Encuentra lo que buscas y compra en pocos pasos.</p>
          <div className="row">
            <Link className="btn lg" to="/tienda">Ver catálogo</Link>
            <Link className="btn ghost lg" to="/nosotros">Conócenos</Link>
          </div>
        </div>
        <div className="hero-art">
          {ps.slice(0, 3).map((p, i) => <img key={p.id} className={'h' + i} src={`/api/imagenes/${p.imagen_id}`} alt={p.title} />)}
          {!ps.length && <div className="hero-empty">Agrega prendas desde el panel para verlas aquí</div>}
        </div>
      </section>

      <section className="section">
        <h2>Colecciones</h2>
        <div className="chips">{cols.map((c) => <Link key={c.id} className="chip" to={`/tienda?coleccion=${c.id}`}>{c.des}</Link>)}</div>
      </section>

      <section className="section">
        <div className="between"><h2>Novedades</h2><Link to="/tienda" className="link">Ver todo →</Link></div>
        <div className="grid">{ps.slice(0, 8).map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </section>

      <section className="section perks">
        <div><h3>Catálogo claro</h3><p className="muted">Filtra por talla, color, categoría y precio.</p></div>
        <div><h3>Compra en pocos pasos</h3><p className="muted">Carrito, tus datos y factura al instante.</p></div>
        <div><h3>Atención directa</h3><p className="muted">Escríbenos desde la página de contacto.</p></div>
      </section>
    </>
  );
}
