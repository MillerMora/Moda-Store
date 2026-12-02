import { useEffect, useState } from 'react';
import { Navigate, useOutletContext } from 'react-router-dom';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import { PageHead } from '../ui.jsx';

const blank = { name: '', email: '', num_doc: '', cell: '', password: '', rol: 'vendedor' };

function StaffInner() {
  const toast = useToast();
  const [list, setList] = useState([]);
  const [f, setF] = useState(blank);
  const load = () => api('/admin/personal').then(setList);
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const num = (k) => (e) => setF({ ...f, [k]: e.target.value.replace(/\D/g, '') });
  const create = async (e) => {
    e.preventDefault();
    try { await api('/admin/personal', { method: 'POST', body: f }); setF(blank); toast('Trabajador creado'); load(); }
    catch (er) { toast(er.message, 'err'); }
  };
  const toggle = async (v) => {
    try { await api(`/admin/personal/${v.id}/estado`, { method: 'PATCH', body: { estado: !v.estado } }); load(); }
    catch (er) { toast(er.message, 'err'); }
  };
  return (
    <>
      <PageHead title="Personal" sub="Cuentas de trabajadores con acceso al panel" />
      <div className="two top">
        <form className="card" onSubmit={create}>
          <h3>Nuevo trabajador</h3>
          <div className="field"><label>Nombre</label><input required maxLength={100} value={f.name} onChange={set('name')} /></div>
          <div className="field"><label>Correo</label><input type="email" required value={f.email} onChange={set('email')} /></div>
          <div className="row2">
            <div className="field"><label>Documento</label><input required inputMode="numeric" minLength={5} maxLength={15} value={f.num_doc} onChange={num('num_doc')} /></div>
            <div className="field"><label>Celular</label><input required inputMode="numeric" minLength={7} maxLength={15} value={f.cell} onChange={num('cell')} /></div>
          </div>
          <div className="row2">
            <div className="field"><label>Rol</label>
              <select value={f.rol} onChange={set('rol')}><option value="vendedor">Vendedor</option><option value="programador">Programador</option><option value="administrador">Administrador</option></select></div>
            <div className="field"><label>Contraseña</label><input type="password" required minLength={6} value={f.password} onChange={set('password')} /></div>
          </div>
          <button className="btn">Crear trabajador</button>
        </form>
        <div className="card tablewrap">
          <table>
            <thead><tr><th>Nombre</th><th>Rol</th><th>Estado</th><th></th></tr></thead>
            <tbody>{list.map((v) => (
              <tr key={v.id}><td><b>{v.name}</b><div className="muted small">{v.email}</div></td><td><span className="badge">{v.rol}</span></td>
                <td><span className={'badge ' + (v.estado ? 'ok' : 'off')}>{v.estado ? 'Activo' : 'Inactivo'}</span></td>
                <td><button className="btn ghost sm" onClick={() => toggle(v)}>{v.estado ? 'Desactivar' : 'Activar'}</button></td></tr>))}</tbody>
          </table>
        </div>
      </div>
    </>
  );
}

export default function Staff() {
  const { user } = useOutletContext();
  if (user.rol !== 'administrador') return <Navigate to="/admin" replace />;
  return <StaffInner />;
}
