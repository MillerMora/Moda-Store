import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../api.js';
import { useToast } from '../toast.jsx';
import { ColorDot, Icon, PageHead } from '../ui.jsx';

export default function Inventory() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [cols, setCols] = useState([]);
  const [f, setF] = useState({ q: '', estado: '', coleccion: '' });
  const load = () => api('/admin/prendas').then(setItems);
  useEffect(() => { load(); api('/colecciones').then(setCols); }, []);
  if (!items) return <p className="muted">Cargando…</p>;

  const list = items.filter((p) =>
    (!f.q || (p.title + ' ' + p.color).toLowerCase().includes(f.q.toLowerCase())) &&
    (f.estado === '' || String(p.estado) === f.estado) &&
    (!f.coleccion || String(p.coleccion_id) === f.coleccion));

  const toggle = async (p) => {
    await api(`/admin/prendas/${p.id}/estado`, { method: 'PATCH', body: { estado: !p.estado } });
    toast(p.estado ? 'Prenda oculta de la tienda' : 'Prenda visible en la tienda'); load();
  };

  return (
    <>
      <PageHead title="Inventario" sub={`${items.length} prendas registradas`}>
        <Link className="btn" to="/admin/inventario/nueva"><Icon n="plus" size={16} /> Nueva prenda</Link>
      </PageHead>
      <div className="toolbar row">
        <div className="inputicon grow"><Icon n="search" size={16} /><input placeholder="Buscar por nombre o color" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} /></div>
        <select value={f.estado} onChange={(e) => setF({ ...f, estado: e.target.value })}>
          <option value="">Todos los estados</option><option value="1">Visibles</option><option value="0">Ocultas</option></select>
        <select value={f.coleccion} onChange={(e) => setF({ ...f, coleccion: e.target.value })}>
          <option value="">Todas las colecciones</option>{cols.map((c) => <option key={c.id} value={c.id}>{c.des}</option>)}</select>
      </div>
      <div className="card tablewrap">
        <table>
          <thead><tr><th></th><th>Prenda</th><th>Colección</th><th>Talla</th><th>Color</th><th>Precio</th><th>Estado</th><th></th></tr></thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className={p.estado ? '' : 'off'}>
                <td><img className="thumb" src={`/api/imagenes/${p.imagen_id}`} alt="" /></td>
                <td><b>{p.title}</b><div className="muted small">{p.categorias || 'Sin categoría'}</div></td>
                <td>{p.coleccion}</td>
                <td><span className="chip static">{p.size}</span></td>
                <td><ColorDot name={p.color} /> {p.color}</td>
                <td>{money(p.precio)}</td>
                <td><span className={'badge ' + (p.estado ? 'ok' : 'off')}>{p.estado ? 'Visible' : 'Oculta'}</span></td>
                <td className="actions">
                  <Link className="btn ghost sm" to={`/admin/inventario/${p.id}`}><Icon n="edit" size={15} /> Editar</Link>
                  <button className="btn ghost sm" onClick={() => toggle(p)}><Icon n="eye" size={15} /> {p.estado ? 'Ocultar' : 'Mostrar'}</button>
                </td>
              </tr>))}
            {!list.length && <tr><td colSpan="8" className="muted center">No hay prendas con esos filtros.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
