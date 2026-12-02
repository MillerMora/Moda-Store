import express from 'express';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import crypto from 'crypto';
import { procesarImagen, descargarImagen } from './imagen.js';

const app = express();
app.use(express.json());
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

const pool = mysql.createPool({
  host: process.env.DB_HOST, user: process.env.DB_USER,
  password: process.env.DB_PASSWORD, database: process.env.DB_NAME,
  waitForConnections: true, connectionLimit: 10,
  // MySQL 8 usa caching_sha2_password; sin TLS, mysql2 exige permitir pedir la clave pública al servidor.
  // Es aceptable dentro de la red privada de Docker. En producción usa TLS (opción `ssl`) y quita esto.
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY === 'true',
});
const q = async (sql, params = []) => (await pool.query(sql, params))[0];
const httpErr = (status, message) => Object.assign(new Error(message), { status });
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

const STAFF = ['programador', 'vendedor', 'administrador'];
const TODOS = [...STAFF, 'comprador'];
const APP_URL = process.env.APP_URL || 'http://localhost:8080';
const DEMO_RESET = process.env.DEMO_RESET_LINK === 'true';

// Listas cerradas de tallas y colores (única fuente de verdad)
const TALLAS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Única'];
const COLORES = [
  { nombre: 'Negro', css: '#111111' }, { nombre: 'Blanco', css: '#f5f5f5' }, { nombre: 'Gris', css: '#8e8e93' },
  { nombre: 'Beige', css: '#d8c3a5' }, { nombre: 'Café', css: '#6f4e37' }, { nombre: 'Rojo', css: '#c0392b' },
  { nombre: 'Rosa', css: '#e8a0b8' }, { nombre: 'Naranja', css: '#e67e22' }, { nombre: 'Amarillo', css: '#e6c229' },
  { nombre: 'Verde', css: '#3f7d4e' }, { nombre: 'Azul', css: '#2f5d9e' }, { nombre: 'Azul marino', css: '#1c2a4a' },
  { nombre: 'Morado', css: '#6c4ba0' },
  { nombre: 'Multicolor', css: 'linear-gradient(135deg,#e74c3c,#f1c40f,#2ecc71,#3498db,#9b59b6)' },
];

// ---------- Validaciones ----------
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e || '');
const digits = (v, min, max) => new RegExp(`^\\d{${min},${max}}$`).test(String(v ?? '').trim());
function validarPerfil(b) {
  if (!b.name?.trim() || b.name.length > 100) throw httpErr(400, 'El nombre es obligatorio (máx. 100 caracteres)');
  if (!emailOk(b.email?.trim()) || b.email.length > 150) throw httpErr(400, 'Correo no válido');
  if (!digits(b.num_doc, 5, 15)) throw httpErr(400, 'El documento debe tener solo números (5 a 15 dígitos)');
  if (!digits(b.cell, 7, 15)) throw httpErr(400, 'El celular debe tener solo números (7 a 15 dígitos)');
}
const validarClave = (p) => { if (typeof p !== 'string' || p.length < 6) throw httpErr(400, 'La contraseña debe tener al menos 6 caracteres'); };
function validarPrenda(b) {
  const fail = (m) => { throw httpErr(400, m); };
  if (!b.title?.trim() || b.title.length > 100) fail('El título es obligatorio (máx. 100 caracteres)');
  if (!b.des?.trim() || b.des.length > 150) fail('La descripción es obligatoria (máx. 150 caracteres)');
  if (!TALLAS.includes(b.size)) fail('Selecciona una talla válida');
  if (!COLORES.some((c) => c.nombre === b.color)) fail('Selecciona un color de la lista');
  const precio = Number(b.precio);
  if (!Number.isInteger(precio) || precio < 0) fail('El precio debe ser un número entero mayor o igual a 0');
  if (!Number.isInteger(Number(b.coleccion_id))) fail('Selecciona una colección');
}

// ---------- Sesiones (tabla `tokens`; sirve para cualquier rol de `usuario`) ----------
async function crearSesion(userId) {
  await q('DELETE FROM tokens WHERE fecha_expiracion < NOW()');
  const token = crypto.randomBytes(32).toString('hex'); // 64 caracteres hex = CHAR(64)
  await q('INSERT INTO tokens (vendedor_id, token, fecha_expiracion) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 8 HOUR))', [userId, token]);
  return token;
}
const auth = (roles = STAFF) => wrap(async (req, res, next) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  const [u] = await q(
    `SELECT u.id, u.name, u.rol FROM tokens t JOIN usuario u ON u.id = t.vendedor_id
     WHERE t.token = ? AND t.fecha_expiracion > NOW() AND u.estado = TRUE`, [t]);
  if (!u) throw httpErr(401, 'No autorizado');
  if (!roles.includes(u.rol)) throw httpErr(403, 'Sin permisos');
  req.user = u; req.token = t; next();
});

// ---------- Autenticación ----------
app.post('/api/auth/login', wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const [u] = await q('SELECT * FROM usuario WHERE email = ? AND estado = TRUE', [email]);
  if (!u || !(await bcrypt.compare(String(req.body.password || ''), u.password_hash))) throw httpErr(401, 'Correo o contraseña incorrectos');
  res.json({ token: await crearSesion(u.id), user: { id: u.id, name: u.name, rol: u.rol } });
}));

app.post('/api/auth/register', wrap(async (req, res) => {
  const b = req.body;
  validarPerfil(b); validarClave(b.password);
  const r = await q(
    "INSERT INTO usuario (name, email, num_doc, cell, password_hash, rol) VALUES (?, ?, ?, ?, ?, 'comprador')",
    [b.name.trim(), b.email.trim().toLowerCase(), String(b.num_doc).trim(), String(b.cell).trim(), await bcrypt.hash(b.password, 10)]);
  res.json({ token: await crearSesion(r.insertId), user: { id: r.insertId, name: b.name.trim(), rol: 'comprador' } });
}));

app.post('/api/auth/logout', wrap(async (req, res) => {
  await q('DELETE FROM tokens WHERE token = ?', [(req.headers.authorization || '').replace('Bearer ', '')]);
  res.json({ ok: true });
}));

// Recuperación de contraseña: el enlace lleva un token aleatorio; en la base solo se guarda su hash (SHA-256) y vence en 30 min.
// Todavía no se envían correos: el enlace queda en los registros del servidor y, en modo demostración, se devuelve en la respuesta.
app.post('/api/auth/forgot', wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const [u] = await q('SELECT id FROM usuario WHERE email = ? AND estado = TRUE', [email]);
  let link;
  if (u) {
    const raw = crypto.randomBytes(32).toString('hex');
    await q('INSERT INTO tokens (vendedor_id, token, fecha_expiracion) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))', [u.id, sha(raw)]);
    link = `${APP_URL}/recuperar/${raw}`;
    console.log(`[recuperación] ${email}: ${link}`);
  }
  res.json({ ok: true, link: DEMO_RESET ? link : undefined });
}));

app.post('/api/auth/reset', wrap(async (req, res) => {
  validarClave(req.body.password);
  const [t] = await q('SELECT vendedor_id FROM tokens WHERE token = ? AND fecha_expiracion > NOW()', [sha(String(req.body.token || ''))]);
  if (!t) throw httpErr(400, 'El enlace no es válido o ya venció');
  await q('UPDATE usuario SET password_hash = ? WHERE id = ?', [await bcrypt.hash(req.body.password, 10), t.vendedor_id]);
  await q('DELETE FROM tokens WHERE vendedor_id = ?', [t.vendedor_id]); // cierra todas las sesiones y consume el enlace
  res.json({ ok: true });
}));

// ---------- Perfil (cualquier usuario con sesión) ----------
app.get('/api/me', auth(TODOS), wrap(async (req, res) => {
  const [u] = await q('SELECT id, name, email, num_doc, cell, rol FROM usuario WHERE id = ?', [req.user.id]);
  res.json({ ...u, num_doc: String(u.num_doc), cell: String(u.cell) });
}));
app.put('/api/me', auth(TODOS), wrap(async (req, res) => {
  const b = req.body; validarPerfil(b);
  await q('UPDATE usuario SET name = ?, email = ?, num_doc = ?, cell = ? WHERE id = ?',
    [b.name.trim(), b.email.trim().toLowerCase(), String(b.num_doc).trim(), String(b.cell).trim(), req.user.id]);
  res.json({ ok: true, name: b.name.trim() });
}));
app.put('/api/me/password', auth(TODOS), wrap(async (req, res) => {
  const [u] = await q('SELECT password_hash FROM usuario WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(String(req.body.actual || ''), u.password_hash))) throw httpErr(400, 'La contraseña actual no es correcta');
  validarClave(req.body.nueva);
  await q('UPDATE usuario SET password_hash = ? WHERE id = ?', [await bcrypt.hash(req.body.nueva, 10), req.user.id]);
  await q('DELETE FROM tokens WHERE vendedor_id = ? AND token <> ?', [req.user.id, req.token]); // cierra las demás sesiones
  res.json({ ok: true });
}));

// ---------- Zona pública ----------
async function listPrendas({ activas, categoria, coleccion, texto, id }) {
  const w = [], p = [];
  if (id) { w.push('p.id = ?'); p.push(id); }
  if (activas) w.push('p.estado = TRUE');
  if (categoria) { w.push('EXISTS (SELECT 1 FROM categoria_prenda x WHERE x.prenda_id = p.id AND x.categoria_id = ?)'); p.push(categoria); }
  if (coleccion) { w.push('p.coleccion_id = ?'); p.push(coleccion); }
  if (texto) { w.push('(p.title LIKE ? OR p.des LIKE ?)'); p.push(`%${texto}%`, `%${texto}%`); }
  return q(
    `SELECT p.id, p.title, p.size, p.des, p.color, p.precio, p.estado, p.imagen_id, p.coleccion_id, c.des AS coleccion,
       (SELECT GROUP_CONCAT(categoria_id) FROM categoria_prenda WHERE prenda_id = p.id) AS categoria_ids,
       (SELECT GROUP_CONCAT(k.nombre_categoria SEPARATOR ', ') FROM categoria_prenda cp
          JOIN categoria k ON k.id = cp.categoria_id WHERE cp.prenda_id = p.id) AS categorias
     FROM prenda p JOIN colecciones c ON c.id = p.coleccion_id
     ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY p.id DESC`, p);
}

app.get('/api/opciones', (_, res) => res.json({ tallas: TALLAS, colores: COLORES }));
app.get('/api/prendas', wrap(async (req, res) =>
  res.json(await listPrendas({ activas: true, categoria: req.query.categoria, coleccion: req.query.coleccion, texto: req.query.q }))));
app.get('/api/prendas/:id', wrap(async (req, res) => {
  const [p] = await listPrendas({ activas: true, id: req.params.id });
  if (!p) throw httpErr(404, 'Prenda no encontrada');
  res.json(p);
}));
app.get('/api/categorias', wrap(async (_, res) => res.json(await q('SELECT * FROM categoria ORDER BY nombre_categoria'))));
app.get('/api/colecciones', wrap(async (_, res) => res.json(await q('SELECT * FROM colecciones ORDER BY des'))));

app.get('/api/imagenes/:id', wrap(async (req, res) => {
  const [i] = await q('SELECT tipo, img FROM imagen WHERE id = ?', [req.params.id]);
  if (!i) return res.sendStatus(404);
  res.set('Content-Type', i.tipo).set('Cache-Control', 'public, max-age=86400').send(i.img);
}));

// Compra: requiere sesión; los datos del comprador salen de su perfil y los precios se recalculan en el servidor.
app.post('/api/checkout', auth(TODOS), wrap(async (req, res) => {
  const items = req.body.items;
  if (!Array.isArray(items) || !items.length) throw httpErr(400, 'El carrito está vacío');
  const cx = await pool.getConnection();
  try {
    await cx.beginTransaction();
    const lines = []; let total = 0;
    for (const it of items) {
      const cant = parseInt(it.cantidad);
      const [[p]] = await cx.query('SELECT id, precio FROM prenda WHERE id = ? AND estado = TRUE', [it.prenda_id]);
      if (!p || !(cant > 0 && cant <= 100)) throw httpErr(400, 'Alguna prenda ya no está disponible');
      lines.push([p.id, cant, p.precio]); total += cant * p.precio;
    }
    const [fr] = await cx.query('INSERT INTO facturacion (comprador_id, carrito_total) VALUES (?, ?)', [req.user.id, total]);
    for (const l of lines)
      await cx.query('INSERT INTO factura_detalle (factura_id, prenda_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)', [fr.insertId, ...l]);
    await cx.commit();
    res.json({ factura: fr.insertId, total });
  } catch (e) { await cx.rollback(); throw e; } finally { cx.release(); }
}));

// ---------- Zona de administración ----------
app.get('/api/admin/prendas', auth(), wrap(async (_, res) => res.json(await listPrendas({ activas: false }))));

async function guardarPrenda(req, res, id) {
  const b = req.body;
  validarPrenda(b);
  const cats = JSON.parse(b.categorias || '[]').map(Number).filter(Number.isInteger);
  if (!id && !req.file) throw httpErr(400, 'La imagen es obligatoria');
  const imgBuf = req.file ? await procesarImagen(req.file.buffer) : null; // se guarda como WebP en el BLOB
  const cx = await pool.getConnection();
  try {
    await cx.beginTransaction();
    let imagenId = null;
    if (imgBuf) {
      const [r] = await cx.query('INSERT INTO imagen (tipo, img) VALUES (?, ?)', ['image/webp', imgBuf]);
      imagenId = r.insertId;
    }
    if (!id) {
      const [r] = await cx.query(
        'INSERT INTO prenda (vendedor_id, coleccion_id, imagen_id, title, size, des, color, precio) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [req.user.id, b.coleccion_id, imagenId, b.title.trim(), b.size, b.des.trim(), b.color, b.precio]);
      id = r.insertId;
    } else {
      await cx.query(
        `UPDATE prenda SET coleccion_id = ?, title = ?, size = ?, des = ?, color = ?, precio = ?, estado = ?${imagenId ? ', imagen_id = ?' : ''} WHERE id = ?`,
        [b.coleccion_id, b.title.trim(), b.size, b.des.trim(), b.color, b.precio, b.estado !== 'false', ...(imagenId ? [imagenId] : []), id]);
      await cx.query('DELETE FROM categoria_prenda WHERE prenda_id = ?', [id]);
    }
    for (const c of cats) await cx.query('INSERT INTO categoria_prenda (prenda_id, categoria_id) VALUES (?, ?)', [id, c]);
    await cx.commit();
    res.json({ id });
  } catch (e) { await cx.rollback(); throw e; } finally { cx.release(); }
}
app.post('/api/admin/prendas', auth(), upload.single('imagen'), wrap((req, res) => guardarPrenda(req, res, null)));
app.put('/api/admin/prendas/:id', auth(), upload.single('imagen'), wrap((req, res) => guardarPrenda(req, res, Number(req.params.id))));
// Las prendas no se borran (las facturas dependen de ellas): se activan/desactivan.
app.patch('/api/admin/prendas/:id/estado', auth(), wrap(async (req, res) => {
  await q('UPDATE prenda SET estado = ? WHERE id = ?', [!!req.body.estado, req.params.id]);
  res.json({ ok: true });
}));

// Descarga una imagen desde un enlace y la devuelve convertida (el front la usa como si fuera un archivo subido)
app.post('/api/admin/imagen-url', auth(), wrap(async (req, res) => {
  const buf = await descargarImagen(String(req.body.url || '').trim());
  res.set('Content-Type', 'image/webp').send(buf);
}));

app.post('/api/admin/categorias', auth(), wrap(async (req, res) => {
  const r = await q('INSERT INTO categoria (nombre_categoria) VALUES (?)', [String(req.body.nombre || '').trim()]);
  res.json({ id: r.insertId });
}));
app.post('/api/admin/colecciones', auth(), wrap(async (req, res) => {
  const r = await q('INSERT INTO colecciones (des) VALUES (?)', [String(req.body.nombre || '').trim()]);
  res.json({ id: r.insertId });
}));
app.get('/api/admin/catalogos', auth(), wrap(async (_, res) => res.json({
  categorias: await q(`SELECT c.id, c.nombre_categoria AS nombre, COUNT(cp.prenda_id) AS prendas FROM categoria c
                       LEFT JOIN categoria_prenda cp ON cp.categoria_id = c.id GROUP BY c.id ORDER BY nombre`),
  colecciones: await q(`SELECT c.id, c.des AS nombre, COUNT(p.id) AS prendas FROM colecciones c
                        LEFT JOIN prenda p ON p.coleccion_id = c.id GROUP BY c.id ORDER BY nombre`),
})));
app.delete('/api/admin/categorias/:id', auth(), wrap(async (req, res) => {
  await q('DELETE FROM categoria WHERE id = ?', [req.params.id]); res.json({ ok: true });
}));
app.delete('/api/admin/colecciones/:id', auth(), wrap(async (req, res) => {
  await q('DELETE FROM colecciones WHERE id = ?', [req.params.id]); res.json({ ok: true });
}));

app.get('/api/admin/facturas', auth(), wrap(async (_, res) => {
  const f = await q(`SELECT f.id, f.fecha, f.carrito_total, COALESCE(u.name, f.guest_name) AS name, u.num_doc AS comprador_doc, u.cell
                     FROM facturacion f LEFT JOIN usuario u ON u.id = f.comprador_id ORDER BY f.id DESC LIMIT 100`);
  const d = f.length ? await q(
    `SELECT d.factura_id, d.cantidad, d.precio_unitario, p.title FROM factura_detalle d
     JOIN prenda p ON p.id = d.prenda_id WHERE d.factura_id IN (?)`, [f.map((x) => x.id)]) : [];
  res.json(f.map((x) => ({ ...x, items: d.filter((i) => i.factura_id === x.id) })));
}));

app.get('/api/admin/resumen', auth(), wrap(async (_, res) => {
  const [p] = await q('SELECT COALESCE(SUM(estado = TRUE),0) AS activas, COALESCE(SUM(estado = FALSE),0) AS ocultas FROM prenda');
  const [t] = await q('SELECT COUNT(*) AS facturas, COALESCE(SUM(carrito_total),0) AS total FROM facturacion');
  const [h] = await q('SELECT COUNT(*) AS n, COALESCE(SUM(carrito_total),0) AS total FROM facturacion WHERE fecha >= CURDATE()');
  const [c] = await q("SELECT COUNT(*) AS n FROM usuario WHERE rol = 'comprador'");
  const top = await q(`SELECT p.id, p.title, p.imagen_id, SUM(d.cantidad) AS unidades FROM factura_detalle d
                       JOIN prenda p ON p.id = d.prenda_id GROUP BY p.id ORDER BY unidades DESC LIMIT 5`);
  const dias = await q(`SELECT DATE_FORMAT(fecha, '%Y-%m-%d') AS dia, SUM(carrito_total) AS total FROM facturacion
                        WHERE fecha >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) GROUP BY dia ORDER BY dia`);
  const recientes = await q(`SELECT f.id, f.fecha, f.carrito_total, COALESCE(u.name, f.guest_name) AS name
                             FROM facturacion f LEFT JOIN usuario u ON u.id = f.comprador_id ORDER BY f.id DESC LIMIT 5`);
  res.json({
    prendas: { activas: Number(p.activas), ocultas: Number(p.ocultas) },
    total: { facturas: t.facturas, total: Number(t.total) }, hoy: { n: h.n, total: Number(h.total) },
    clientes: c.n, top: top.map((x) => ({ ...x, unidades: Number(x.unidades) })),
    dias: dias.map((x) => ({ ...x, total: Number(x.total) })), recientes,
  });
}));

// Personal: cuentas de `usuario` con rol de trabajador (solo administrador)
app.get('/api/admin/personal', auth(['administrador']), wrap(async (_, res) =>
  res.json(await q('SELECT id, name, email, num_doc, cell, rol, estado FROM usuario WHERE rol IN (?) ORDER BY id', [STAFF]))));
app.post('/api/admin/personal', auth(['administrador']), wrap(async (req, res) => {
  const b = req.body;
  validarPerfil(b); validarClave(b.password);
  if (!STAFF.includes(b.rol)) throw httpErr(400, 'Rol no válido');
  const r = await q('INSERT INTO usuario (name, email, num_doc, cell, password_hash, rol) VALUES (?, ?, ?, ?, ?, ?)',
    [b.name.trim(), b.email.trim().toLowerCase(), String(b.num_doc).trim(), String(b.cell).trim(), await bcrypt.hash(b.password, 10), b.rol]);
  res.json({ id: r.insertId });
}));
app.patch('/api/admin/personal/:id/estado', auth(['administrador']), wrap(async (req, res) => {
  if (Number(req.params.id) === req.user.id) throw httpErr(400, 'No puedes desactivarte a ti mismo');
  const estado = !!req.body.estado;
  await q('UPDATE usuario SET estado = ? WHERE id = ? AND rol IN (?)', [estado, req.params.id, STAFF]);
  if (!estado) await q('DELETE FROM tokens WHERE vendedor_id = ?', [req.params.id]);
  res.json({ ok: true });
}));

// ---------- Errores ----------
const dupMsg = (m = '') =>
  m.includes('usuario.email') ? 'Ese correo ya está registrado'
  : m.includes('usuario.num_doc') ? 'Ese documento ya está registrado'
  : m.includes('categoria') ? 'Esa categoría ya existe' : 'Ya existe un registro con esos datos';
app.use((e, req, res, next) => {
  console.error(e);
  if (e.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'La imagen supera 15 MB' });
  if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: dupMsg(e.sqlMessage) });
  if (e.code === 'ER_ROW_IS_REFERENCED_2') return res.status(409).json({ error: 'No se puede eliminar: todavía tiene prendas asociadas' });
  res.status(e.status || 500).json({ error: e.status ? e.message : 'Error interno' });
});

// ---------- Datos iniciales ----------
async function seed() {
  const [{ n }] = await q("SELECT COUNT(*) AS n FROM usuario WHERE rol = 'administrador'");
  if (!n) {
    const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'admin123', 10);
    await q("INSERT INTO usuario (name, email, num_doc, cell, password_hash, rol) VALUES (?, ?, 1, 3000000000, ?, 'administrador')",
      ['Administrador', (process.env.ADMIN_EMAIL || 'admin@tienda.com').toLowerCase(), hash]);
    console.log('Usuario administrador creado');
  }
  const [{ c }] = await q('SELECT COUNT(*) AS c FROM colecciones');
  if (!c) {
    await q("INSERT INTO colecciones (des) VALUES ('Verano'), ('Invierno'), ('Básicos')");
    await q("INSERT INTO categoria (nombre_categoria) VALUES ('Camisetas'), ('Pantalones'), ('Chaquetas'), ('Accesorios')");
  }
}
// En el primer arranque MySQL tarda en aceptar conexiones: se reintenta antes de crear los datos iniciales.
async function esperarBD() {
  for (let i = 0; i < 30; i++) {
    try { await q('SELECT 1'); return; }
    catch (e) {
      if (e.code === 'PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED' || e.code === 'ER_ACCESS_DENIED_ERROR') throw e;
      console.log('Esperando a la base de datos…'); await new Promise((r) => setTimeout(r, 2000));
    }
  }
  throw new Error('No se pudo conectar con la base de datos');
}
await esperarBD();
await seed();
app.listen(3000, () => console.log('API en :3000'));
