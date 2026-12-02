import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useOpciones } from '../opciones.jsx';
import { useToast } from '../toast.jsx';
import { PageHead } from '../ui.jsx';
import ImageDrop from './ImageDrop.jsx';

const empty = { title: '', des: '', coleccion_id: '', size: '', color: '', precio: '', cats: [], estado: true };

export default function PrendaForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { tallas, colores } = useOpciones();
  const [f, setF] = useState(empty);
  const [cols, setCols] = useState([]);
  const [cats, setCats] = useState([]);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/colecciones').then(setCols); api('/categorias').then(setCats);
    if (id) api('/admin/prendas').then((list) => {
      const p = list.find((x) => String(x.id) === id);
      if (!p) return nav('/admin/inventario');
      setF({ title: p.title, des: p.des, coleccion_id: p.coleccion_id, size: p.size, color: p.color, precio: p.precio,
             cats: (p.categoria_ids || '').split(',').filter(Boolean).map(Number), estado: !!p.estado });
      setPreview(`/api/imagenes/${p.imagen_id}`);
    });
  }, [id]);

  // Si la prenda trae un valor antiguo escrito a mano ("rosa"), se empareja con la lista sin importar mayúsculas
  const colorSel = colores.find((c) => c.nombre.toLowerCase() === f.color.toLowerCase())?.nombre || '';
  const sizeSel = tallas.find((t) => t.toLowerCase() === f.size.toLowerCase()) || '';
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggleCat = (cid) => setF({ ...f, cats: f.cats.includes(cid) ? f.cats.filter((x) => x !== cid) : [...f.cats, cid] });
  const onFile = (fl) => { setFile(fl); setPreview(URL.createObjectURL(fl)); };

  const save = async (e) => {
    e.preventDefault(); setErr('');
    if (!sizeSel) return setErr('Selecciona una talla');
    if (!colorSel) return setErr('Selecciona un color de la lista');
    if (!id && !file) return setErr('Sube una imagen de la prenda');
    const fd = new FormData();
    fd.append('title', f.title.trim()); fd.append('des', f.des.trim()); fd.append('coleccion_id', f.coleccion_id);
    fd.append('size', sizeSel); fd.append('color', colorSel); fd.append('precio', f.precio);
    fd.append('categorias', JSON.stringify(f.cats)); fd.append('estado', String(f.estado));
    if (file) fd.append('imagen', file);
    setBusy(true);
    try {
      await api(id ? `/admin/prendas/${id}` : '/admin/prendas', { method: id ? 'PUT' : 'POST', form: fd });
      toast(id ? 'Cambios guardados' : 'Prenda creada'); nav('/admin/inventario');
    } catch (er) { setErr(er.message); setBusy(false); }
  };

  return (
    <form onSubmit={save}>
      <PageHead title={id ? 'Editar prenda' : 'Nueva prenda'} sub="Los campos con lista evitan errores de escritura.">
        <Link className="btn ghost" to="/admin/inventario">Cancelar</Link>
        <button className="btn" disabled={busy}>{busy ? 'Guardando…' : 'Guardar'}</button>
      </PageHead>
      {err && <div className="alert">{err}</div>}
      <div className="formgrid">
        <div className="stack">
          <div className="card">
            <h3>Información</h3>
            <div className="field"><label>Título</label><input required maxLength={100} placeholder="Ej: Camiseta oversize" value={f.title} onChange={set('title')} /></div>
            <div className="field"><label>Descripción <span className="muted small">{f.des.length}/150</span></label>
              <textarea required maxLength={150} rows="3" value={f.des} onChange={set('des')} /></div>
            <div className="row2">
              <div className="field"><label>Colección</label>
                <select required value={f.coleccion_id} onChange={set('coleccion_id')}><option value="">Selecciona…</option>{cols.map((c) => <option key={c.id} value={c.id}>{c.des}</option>)}</select></div>
              <div className="field"><label>Precio (COP)</label>
                <div className="prefix"><span>$</span><input required type="number" min="0" step="1" value={f.precio} onChange={set('precio')} /></div></div>
            </div>
          </div>
          <div className="card">
            <h3>Variante</h3>
            <div className="field"><label>Talla</label>
              <div className="chips">{tallas.map((t) => <button type="button" key={t} className={'chip' + (sizeSel === t ? ' on' : '')} onClick={() => setF({ ...f, size: t })}>{t}</button>)}</div></div>
            <div className="field"><label>Color {colorSel && <span className="muted small">· {colorSel}</span>}</label>
              <div className="swatchgrid">{colores.map((c) => (
                <button type="button" key={c.nombre} className={'swatch' + (colorSel === c.nombre ? ' on' : '')} onClick={() => setF({ ...f, color: c.nombre })}>
                  <span className="dot lg" style={{ background: c.css }} /><span>{c.nombre}</span></button>))}</div></div>
          </div>
          <div className="card">
            <h3>Categorías</h3>
            <div className="chips">{cats.map((c) => (
              <button type="button" key={c.id} className={'chip' + (f.cats.includes(c.id) ? ' on' : '')} onClick={() => toggleCat(c.id)}>{c.nombre_categoria}</button>))}
              {!cats.length && <span className="muted">Crea categorías en "Colecciones y categorías".</span>}</div>
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <h3>Imagen</h3>
            <ImageDrop preview={preview} onFile={onFile} />
          </div>
          <div className="card">
            <h3>Publicación</h3>
            <label className="switch"><input type="checkbox" checked={f.estado} onChange={(e) => setF({ ...f, estado: e.target.checked })} /><span /> Visible en la tienda</label>
          </div>
        </div>
      </div>
    </form>
  );
}
