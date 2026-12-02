import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { Icon, PageHead } from '../ui.jsx';

function Bloque({ titulo, items, path, ph, reload }) {
  const toast = useToast();
  const [v, setV] = useState('');
  const add = async (e) => {
    e.preventDefault();
    try { await api(path, { method: 'POST', body: { nombre: v.trim() } }); setV(''); toast('Agregado'); reload(); }
    catch (er) { toast(er.message, 'err'); }
  };
  const del = async (it) => {
    if (!confirm(`¿Eliminar "${it.nombre}"?`)) return;
    try { await api(`${path}/${it.id}`, { method: 'DELETE' }); toast('Eliminado'); reload(); }
    catch (er) { toast(er.message, 'err'); }
  };
  return (
    <div className="card">
      <h3>{titulo}</h3>
      <form className="row" onSubmit={add}>
        <input className="grow" required maxLength={100} placeholder={ph} value={v} onChange={(e) => setV(e.target.value)} />
        <button className="btn"><Icon n="plus" size={16} /> Agregar</button>
      </form>
      <div className="list">
        {items.map((it) => (
          <div className="line" key={it.id}>
            <span className="grow">{it.nombre}</span>
            <span className="badge">{it.prendas} prendas</span>
            <button className="btn ghost sm" onClick={() => del(it)} title="Eliminar"><Icon n="trash" size={15} /></button>
          </div>))}
        {!items.length && <p className="muted">Todavía no hay elementos.</p>}
      </div>
    </div>
  );
}

export default function Catalogs() {
  const [d, setD] = useState(null);
  const load = () => api('/admin/catalogos').then(setD);
  useEffect(() => { load(); }, []);
  if (!d) return <p className="muted">Cargando…</p>;
  return (
    <>
      <PageHead title="Colecciones y categorías" sub="Organiza cómo se agrupan las prendas en la tienda" />
      <div className="two">
        <Bloque titulo="Colecciones" items={d.colecciones} path="/admin/colecciones" ph="Ej: Primavera 2027" reload={load} />
        <Bloque titulo="Categorías" items={d.categorias} path="/admin/categorias" ph="Ej: Vestidos" reload={load} />
      </div>
    </>
  );
}
