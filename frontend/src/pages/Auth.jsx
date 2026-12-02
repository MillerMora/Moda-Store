import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAccount } from '../account.jsx';
import { useToast } from '../toast.jsx';

function Shell({ title, sub, children }) {
  return (
    <div className="auth">
      <aside className="auth-art">
        <Link to="/" className="brand">MODA<span>·</span>STORE</Link>
        <div><h2>Viste tu estilo.</h2><p>Una sola cuenta para comprar y, si eres parte del equipo, gestionar la tienda.</p></div>
      </aside>
      <section className="auth-form">
        <div className="auth-box"><h1>{title}</h1><p className="muted">{sub}</p>{children}</div>
      </section>
    </div>
  );
}
const soloNumeros = (set, f, k) => (e) => set({ ...f, [k]: e.target.value.replace(/\D/g, '') });

// Ingreso único: clientes y personal. Si venías del carrito, vuelves a él; el personal va al panel.
export function Login() {
  const { login, user, isStaff } = useAccount();
  const from = useLocation().state?.from;
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={from || (isStaff ? '/admin' : '/')} replace />;
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await login(f.email, f.password); } catch (er) { setErr(er.message); setBusy(false); }
  };
  return (
    <Shell title="Ingresar" sub="Usa tu correo y contraseña. Los clientes van a la tienda y el personal al panel.">
      <form onSubmit={submit}>
        <div className="field"><label>Correo</label><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div className="field"><label>Contraseña</label><input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        <p className="small"><Link to="/recuperar" className="link">¿Olvidaste tu contraseña?</Link></p>
        {err && <p className="error">{err}</p>}
        <button className="btn lg block" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button>
      </form>
      <p className="muted">¿No tienes cuenta? <Link to="/registro" state={{ from }}>Regístrate</Link></p>
    </Shell>
  );
}

// Registro único: crea cuentas de cliente (rol comprador). Las cuentas del personal las crea un administrador.
export function Register() {
  const { register, user } = useAccount();
  const from = useLocation().state?.from;
  const [f, setF] = useState({ name: '', email: '', num_doc: '', cell: '', password: '', password2: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={from || '/'} replace />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.password !== f.password2) return setErr('Las contraseñas no coinciden');
    setBusy(true);
    try { const { password2, ...d } = f; await register(d); } catch (er) { setErr(er.message); setBusy(false); }
  };
  return (
    <Shell title="Crear cuenta" sub="Solo toma un minuto.">
      <form onSubmit={submit}>
        <div className="field"><label>Nombre completo</label><input required maxLength={100} value={f.name} onChange={set('name')} /></div>
        <div className="field"><label>Correo</label><input type="email" required value={f.email} onChange={set('email')} /></div>
        <div className="row2">
          <div className="field"><label>Documento</label><input required inputMode="numeric" minLength={5} maxLength={15} value={f.num_doc} onChange={soloNumeros(setF, f, 'num_doc')} /></div>
          <div className="field"><label>Celular</label><input required inputMode="numeric" minLength={7} maxLength={15} value={f.cell} onChange={soloNumeros(setF, f, 'cell')} /></div>
        </div>
        <div className="row2">
          <div className="field"><label>Contraseña</label><input type="password" required minLength={6} value={f.password} onChange={set('password')} /></div>
          <div className="field"><label>Confirmar</label><input type="password" required minLength={6} value={f.password2} onChange={set('password2')} /></div>
        </div>
        {err && <p className="error">{err}</p>}
        <button className="btn lg block" disabled={busy}>{busy ? 'Creando…' : 'Crear cuenta'}</button>
      </form>
      <p className="muted">¿Ya tienes cuenta? <Link to="/ingresar" state={{ from }}>Ingresa</Link></p>
      <p className="muted small">¿Eres parte del equipo? Tu cuenta la crea un administrador desde el panel.</p>
    </Shell>
  );
}

// Paso 1 de la recuperación: pedir el enlace
export function Recover() {
  const [email, setEmail] = useState('');
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { setRes(await api('/auth/forgot', { method: 'POST', body: { email } })); } catch (er) { setErr(er.message); }
    setBusy(false);
  };
  return (
    <Shell title="Recuperar contraseña" sub="Escribe el correo de tu cuenta y generaremos un enlace para crear una contraseña nueva.">
      {res ? (
        <div className="card">
          <p>Si el correo está registrado, se generó un enlace de recuperación que vence en 30 minutos.</p>
          {res.link && (
            <>
              <p className="muted small">Modo demostración: todavía no se envían correos, así que el enlace se muestra aquí.</p>
              <a className="btn block" href={res.link.replace(/^https?:\/\/[^/]+/, '')}>Crear contraseña nueva</a>
            </>
          )}
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="field"><label>Correo</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {err && <p className="error">{err}</p>}
          <button className="btn lg block" disabled={busy}>{busy ? 'Generando…' : 'Generar enlace'}</button>
        </form>
      )}
      <p className="muted"><Link to="/ingresar">← Volver a ingresar</Link></p>
    </Shell>
  );
}

// Paso 2: elegir la contraseña nueva con el token del enlace
export function Reset() {
  const { token } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ password: '', password2: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.password !== f.password2) return setErr('Las contraseñas no coinciden');
    setBusy(true);
    try {
      await api('/auth/reset', { method: 'POST', body: { token, password: f.password } });
      toast('Contraseña actualizada. Ya puedes ingresar.'); nav('/ingresar');
    } catch (er) { setErr(er.message); setBusy(false); }
  };
  return (
    <Shell title="Nueva contraseña" sub="Elige una contraseña de al menos 6 caracteres.">
      <form onSubmit={submit}>
        <div className="field"><label>Contraseña nueva</label><input type="password" required minLength={6} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        <div className="field"><label>Confirmar</label><input type="password" required minLength={6} value={f.password2} onChange={(e) => setF({ ...f, password2: e.target.value })} /></div>
        {err && <p className="error">{err}</p>}
        <button className="btn lg block" disabled={busy}>{busy ? 'Guardando…' : 'Guardar contraseña'}</button>
      </form>
      <p className="muted"><Link to="/recuperar">Pedir un enlace nuevo</Link></p>
    </Shell>
  );
}
