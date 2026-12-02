import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAccount } from '../account.jsx';
import { useToast } from '../toast.jsx';

export default function Profile() {
  const { user, isStaff, logout, setUser } = useAccount();
  const toast = useToast();
  const [f, setF] = useState(null);
  const [p, setP] = useState({ actual: '', nueva: '', repetir: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (user) api('/me').then(setF).catch(() => {}); }, [user?.id]);
  if (!user) return <Navigate to="/ingresar" replace state={{ from: '/perfil' }} />;
  if (!f) return <p className="muted">Cargando…</p>;

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const num = (k) => (e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, '') });

  const guardar = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await api('/me', { method: 'PUT', body: f });
      setUser({ ...user, name: r.name }); toast('Datos actualizados');
    } catch (er) { toast(er.message, 'err'); } finally { setBusy(false); }
  };
  const cambiarClave = async (e) => {
    e.preventDefault();
    if (p.nueva !== p.repetir) return toast('Las contraseñas nuevas no coinciden', 'err');
    try {
      await api('/me/password', { method: 'PUT', body: { actual: p.actual, nueva: p.nueva } });
      setP({ actual: '', nueva: '', repetir: '' }); toast('Contraseña actualizada');
    } catch (er) { toast(er.message, 'err'); }
  };

  return (
    <>
      <div className="profile-head">
        <div><p className="eyebrow">Mi perfil</p><h1>{f.name}</h1><span className="badge">{user.rol}</span></div>
        <div className="row">
          {isStaff && <Link className="btn ghost" to="/admin">Ir al panel</Link>}
          <button className="btn ghost" onClick={logout}>Cerrar sesión</button>
        </div>
      </div>
      <div className="two top">
        <form className="card" onSubmit={guardar}>
          <h3>Datos personales</h3>
          <div className="field"><label>Nombre completo</label><input required maxLength={100} value={f.name} onChange={set('name')} /></div>
          <div className="field"><label>Correo</label><input type="email" required value={f.email} onChange={set('email')} /></div>
          <div className="row2">
            <div className="field"><label>Documento</label><input required inputMode="numeric" minLength={5} maxLength={15} value={f.num_doc} onChange={num('num_doc')} /></div>
            <div className="field"><label>Celular</label><input required inputMode="numeric" minLength={7} maxLength={15} value={f.cell} onChange={num('cell')} /></div>
          </div>
          <button className="btn" disabled={busy}>Guardar cambios</button>
        </form>
        <form className="card" onSubmit={cambiarClave}>
          <h3>Cambiar contraseña</h3>
          <div className="field"><label>Contraseña actual</label><input type="password" required value={p.actual} onChange={(e) => setP({ ...p, actual: e.target.value })} /></div>
          <div className="field"><label>Contraseña nueva</label><input type="password" required minLength={6} value={p.nueva} onChange={(e) => setP({ ...p, nueva: e.target.value })} /></div>
          <div className="field"><label>Repetir contraseña nueva</label><input type="password" required minLength={6} value={p.repetir} onChange={(e) => setP({ ...p, repetir: e.target.value })} /></div>
          <button className="btn">Actualizar contraseña</button>
        </form>
      </div>
    </>
  );
}
