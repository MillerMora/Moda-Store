import { Link } from 'react-router-dom';
import { money } from './api.js';
import { useOpciones } from './opciones.jsx';
import { useCart } from './cart.jsx';
import { useToast } from './toast.jsx';

const paths = {
  dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  box: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  receipt: 'M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6',
  tag: 'M3 12V3h9l9 9-9 9zM8 8h.01',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  store: 'M3 9l1-5h16l1 5M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0M5 12v9h14v-9',
  out: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  cart: 'M6 6h15l-1.5 9h-12zM6 6L5 2H2M9 20h.01M18 20h.01',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  trash: 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
};
export const Icon = ({ n, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[n]} /></svg>
);

export function ColorDot({ name, large }) {
  const { css } = useOpciones();
  return <span className={'dot' + (large ? ' lg' : '')} style={{ background: css(name) }} title={name} />;
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="pagehead">
      <div><h1>{title}</h1>{sub && <p className="muted">{sub}</p>}</div>
      <div className="row">{children}</div>
    </div>
  );
}

export function ProductCard({ p }) {
  const { add } = useCart();
  const toast = useToast();
  return (
    <article className="pcard">
      <Link to={`/prenda/${p.id}`} className="pimg">
        <img src={`/api/imagenes/${p.imagen_id}`} alt={p.title} loading="lazy" />
        <span className="tag">{p.coleccion}</span>
      </Link>
      <div className="pinfo">
        <Link to={`/prenda/${p.id}`}><h3>{p.title}</h3></Link>
        <p className="muted small"><ColorDot name={p.color} /> {p.color} · Talla {p.size}</p>
        <div className="between">
          <strong>{money(p.precio)}</strong>
          <button className="btn sm" onClick={() => { add(p); toast('Agregada al carrito'); }}>Agregar</button>
        </div>
      </div>
    </article>
  );
}
