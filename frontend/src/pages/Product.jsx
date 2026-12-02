import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, money } from '../api.js';
import { useCart } from '../cart.jsx';
import { useToast } from '../toast.jsx';
import { ColorDot, ProductCard } from '../ui.jsx';

export default function Product() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [rel, setRel] = useState([]);
  const [err, setErr] = useState('');
  const { add } = useCart();
  const toast = useToast();

  useEffect(() => {
    setP(null); setErr('');
    api('/prendas/' + id).then(async (x) => {
      setP(x);
      const all = await api('/prendas');
      setRel(all.filter((y) => y.coleccion_id === x.coleccion_id && y.id !== x.id).slice(0, 4));
    }).catch((e) => setErr(e.message));
    window.scrollTo(0, 0);
  }, [id]);

  if (err) return <div className="empty">{err}. <Link to="/tienda">Volver al catálogo</Link></div>;
  if (!p) return <p className="muted">Cargando…</p>;
  return (
    <>
      <p className="muted small"><Link to="/tienda">Catálogo</Link> / {p.coleccion} / {p.title}</p>
      <div className="detail">
        <img className="detail-img" src={`/api/imagenes/${p.imagen_id}`} alt={p.title} />
        <div className="detail-info">
          <p className="eyebrow">{p.coleccion}</p>
          <h1>{p.title}</h1>
          <p className="price">{money(p.precio)}</p>
          <p>{p.des}</p>
          <dl className="specs">
            <dt>Color</dt><dd><ColorDot name={p.color} /> {p.color}</dd>
            <dt>Talla</dt><dd>{p.size}</dd>
            {p.categorias && <><dt>Categorías</dt><dd>{p.categorias}</dd></>}
          </dl>
          <button className="btn lg" onClick={() => { add(p); toast('Agregada al carrito'); }}>Agregar al carrito</button>
        </div>
      </div>
      {rel.length > 0 && (
        <section className="section"><h2>De la misma colección</h2>
          <div className="grid">{rel.map((x) => <ProductCard key={x.id} p={x} />)}</div></section>
      )}
    </>
  );
}
