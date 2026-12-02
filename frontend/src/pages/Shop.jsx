import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { useOpciones } from '../opciones.jsx';
import { ProductCard, Icon } from '../ui.jsx';

export default function Shop() {
  const [sp] = useSearchParams();
  const { tallas, colores } = useOpciones();
  const [all, setAll] = useState([]);
  const [cats, setCats] = useState([]);
  const [cols, setCols] = useState([]);
  const init = { q: '', categoria: '', coleccion: sp.get('coleccion') || '', color: '', talla: '', min: '', max: '', orden: 'nuevo' };
  const [f, setF] = useState(init);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => { api('/prendas').then(setAll); api('/categorias').then(setCats); api('/colecciones').then(setCols); }, []);

  const list = useMemo(() => {
    let r = all.filter((p) =>
      (!f.q || (p.title + ' ' + p.des).toLowerCase().includes(f.q.toLowerCase())) &&
      (!f.categoria || (p.categoria_ids || '').split(',').includes(String(f.categoria))) &&
      (!f.coleccion || String(p.coleccion_id) === String(f.coleccion)) &&
      (!f.color || p.color.toLowerCase() === f.color.toLowerCase()) &&
      (!f.talla || p.size.toLowerCase() === f.talla.toLowerCase()) &&
      (!f.min || p.precio >= +f.min) && (!f.max || p.precio <= +f.max));
    if (f.orden === 'menor') r = [...r].sort((a, b) => a.precio - b.precio);
    if (f.orden === 'mayor') r = [...r].sort((a, b) => b.precio - a.precio);
    return r;
  }, [all, f]);

  return (
    <>
      <h1>Catálogo</h1>
      <div className="shop">
        <aside className="filters card">
          <div className="field"><label>Buscar</label>
            <div className="inputicon"><Icon n="search" size={16} /><input placeholder="Nombre o descripción" value={f.q} onChange={(e) => set('q', e.target.value)} /></div>
          </div>
          <div className="field"><label>Categoría</label>
            <select value={f.categoria} onChange={(e) => set('categoria', e.target.value)}>
              <option value="">Todas</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.nombre_categoria}</option>)}
            </select></div>
          <div className="field"><label>Colección</label>
            <select value={f.coleccion} onChange={(e) => set('coleccion', e.target.value)}>
              <option value="">Todas</option>{cols.map((c) => <option key={c.id} value={c.id}>{c.des}</option>)}
            </select></div>
          <div className="field"><label>Talla</label>
            <div className="chips">{tallas.map((t) => <button key={t} className={'chip' + (f.talla === t ? ' on' : '')} onClick={() => set('talla', f.talla === t ? '' : t)}>{t}</button>)}</div></div>
          <div className="field"><label>Color</label>
            <div className="swatches">{colores.map((c) => (
              <button key={c.nombre} title={c.nombre} className={'sw' + (f.color === c.nombre ? ' on' : '')} onClick={() => set('color', f.color === c.nombre ? '' : c.nombre)}>
                <span className="dot lg" style={{ background: c.css }} />
              </button>))}</div></div>
          <div className="field"><label>Precio (COP)</label>
            <div className="row"><input type="number" min="0" placeholder="Mín." value={f.min} onChange={(e) => set('min', e.target.value)} />
              <input type="number" min="0" placeholder="Máx." value={f.max} onChange={(e) => set('max', e.target.value)} /></div></div>
          <button className="btn ghost" onClick={() => setF(init)}>Limpiar filtros</button>
        </aside>

        <section>
          <div className="between toolbar">
            <span className="muted">{list.length} prendas</span>
            <select value={f.orden} onChange={(e) => set('orden', e.target.value)}>
              <option value="nuevo">Más recientes</option><option value="menor">Precio: menor a mayor</option><option value="mayor">Precio: mayor a menor</option>
            </select>
          </div>
          {!list.length && <div className="empty">No encontramos prendas con esos filtros.</div>}
          <div className="grid">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      </div>
    </>
  );
}
