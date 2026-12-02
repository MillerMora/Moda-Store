import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../api.js';
import { useCart } from '../cart.jsx';
import { useAccount } from '../account.jsx';
import { useToast } from '../toast.jsx';

export default function Cart() {
  const { items, setQty, clear, total, count } = useCart();
  const { user } = useAccount();
  const toast = useToast();
  const [ok, setOk] = useState(null);
  const [busy, setBusy] = useState(false);

  const buy = async () => {
    setBusy(true);
    try {
      const r = await api('/checkout', { method: 'POST', body: { items: items.map((i) => ({ prenda_id: i.id, cantidad: i.cantidad })) } });
      setOk(r); clear();
    } catch (er) { toast(er.message, 'err'); } finally { setBusy(false); }
  };

  if (ok) return (
    <div className="card center narrow">
      <h1>¡Gracias por tu compra!</h1>
      <p>Tu factura <b>#{ok.factura}</b> por <b>{money(ok.total)}</b> fue generada.</p>
      <Link className="btn" to="/tienda">Seguir comprando</Link>
    </div>
  );
  if (!items.length) return <div className="empty">Tu carrito está vacío. <Link to="/tienda">Ver catálogo</Link></div>;

  return (
    <>
      <h1>Tu carrito</h1>
      <div className="checkout">
        <div className="card">
          {items.map((i) => (
            <div className="line" key={i.id}>
              <img className="thumb" src={`/api/imagenes/${i.imagen_id}`} alt="" />
              <div className="grow"><b>{i.title}</b><div className="muted small">{money(i.precio)} c/u</div></div>
              <div className="qtybox">
                <button onClick={() => setQty(i.id, i.cantidad - 1)}>−</button><span>{i.cantidad}</span><button onClick={() => setQty(i.id, i.cantidad + 1)}>+</button>
              </div>
              <b className="lineprice">{money(i.precio * i.cantidad)}</b>
            </div>
          ))}
        </div>
        <div className="card">
          <h3>Resumen</h3>
          <div className="summary-row"><span className="muted">Artículos</span><span>{count}</span></div>
          <div className="summary-row"><b>Total</b><strong className="price">{money(total)}</strong></div>
          {user
            ? <button className="btn lg block" onClick={buy} disabled={busy}>{busy ? 'Procesando…' : 'Confirmar compra'}</button>
            : <Link className="btn lg block" to="/ingresar" state={{ from: '/carrito' }}>Ingresar para comprar</Link>}
          <button className="btn ghost block" onClick={clear}>Vaciar carrito</button>
        </div>
      </div>
    </>
  );
}
