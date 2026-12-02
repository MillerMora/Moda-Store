import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money, fecha } from '../api.js';
import { PageHead } from '../ui.jsx';

export default function Dashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api('/admin/resumen').then(setD); }, []);
  if (!d) return <p className="muted">Cargando…</p>;
  const max = Math.max(1, ...d.dias.map((x) => x.total));
  const stats = [
    ['Ventas de hoy', money(d.hoy.total), `${d.hoy.n} facturas`],
    ['Ventas totales', money(d.total.total), `${d.total.facturas} facturas`],
    ['Prendas visibles', d.prendas.activas, `${d.prendas.ocultas} ocultas`],
    ['Clientes', d.clientes, 'con compras registradas'],
  ];
  return (
    <>
      <PageHead title="Resumen" sub="Vista general de la tienda" />
      <div className="stats">{stats.map(([l, v, s]) => (
        <div className="card stat" key={l}><span className="muted small">{l}</span><strong>{v}</strong><span className="muted small">{s}</span></div>))}</div>
      <div className="two">
        <div className="card"><h3>Ventas de los últimos 7 días</h3>
          {!d.dias.length && <p className="muted">Aún no hay ventas en este periodo.</p>}
          <div className="bars">{d.dias.map((x) => (
            <div className="bar" key={x.dia}><div className="barfill" style={{ height: `${(x.total / max) * 100}%` }} title={money(x.total)} /><span className="small muted">{x.dia.slice(5)}</span></div>))}</div></div>
        <div className="card"><h3>Más vendidas</h3>
          {!d.top.length && <p className="muted">Sin ventas todavía.</p>}
          {d.top.map((t) => (
            <div className="line" key={t.id}><img className="thumb" src={`/api/imagenes/${t.imagen_id}`} alt="" /><span className="grow">{t.title}</span><b>{t.unidades} u.</b></div>))}</div>
      </div>
      <div className="card"><div className="between"><h3>Últimas facturas</h3><Link to="/admin/ventas" className="link">Ver todas →</Link></div>
        <table><tbody>{d.recientes.map((f) => (
          <tr key={f.id}><td>#{f.id}</td><td>{f.name}</td><td className="muted">{fecha(f.fecha)}</td><td className="right"><b>{money(f.carrito_total)}</b></td></tr>))}</tbody></table></div>
    </>
  );
}
