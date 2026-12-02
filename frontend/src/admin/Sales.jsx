import { useEffect, useState } from 'react';
import { api, money, fecha } from '../api.js';
import { PageHead } from '../ui.jsx';

export default function Sales() {
  const [fs, setFs] = useState(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  useEffect(() => { api('/admin/facturas').then(setFs); }, []);
  if (!fs) return <p className="muted">Cargando…</p>;
  const list = fs.filter((x) => !q || `${x.id} ${x.name} ${x.comprador_doc}`.toLowerCase().includes(q.toLowerCase()));
  const total = list.reduce((s, x) => s + x.carrito_total, 0);
  return (
    <>
      <PageHead title="Ventas" sub={`${list.length} facturas · ${money(total)}`} />
      <div className="toolbar"><input placeholder="Buscar por cliente, documento o número" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="card tablewrap">
        <table>
          <thead><tr><th>#</th><th>Fecha</th><th>Cliente</th><th>Artículos</th><th className="right">Total</th></tr></thead>
          <tbody>
            {list.map((x) => (
              <>
                <tr key={x.id} className="click" onClick={() => setOpen(open === x.id ? null : x.id)}>
                  <td>#{x.id}</td><td>{fecha(x.fecha)}</td>
                  <td><b>{x.name}</b><div className="muted small">{x.comprador_doc} · {x.cell}</div></td>
                  <td>{x.items.reduce((s, i) => s + i.cantidad, 0)}</td><td className="right"><b>{money(x.carrito_total)}</b></td>
                </tr>
                {open === x.id && (
                  <tr key={x.id + 'd'} className="detailrow"><td colSpan="5">
                    {x.items.map((i, n) => <div className="between" key={n}><span>{i.cantidad} × {i.title}</span><span className="muted">{money(i.precio_unitario)} c/u</span></div>)}
                  </td></tr>)}
              </>))}
            {!list.length && <tr><td colSpan="5" className="muted center">Sin resultados.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
