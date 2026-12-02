import dns from 'node:dns/promises';
import net from 'node:net';
import sharp from 'sharp';

const MAX = 10 * 1024 * 1024;
const err = (status, message) => Object.assign(new Error(message), { status });

// Convierte cualquier imagen que libvips pueda leer (JPEG, PNG, WebP, GIF, AVIF, TIFF, SVG...) a WebP optimizado:
// corrige la orientación EXIF, limita el tamaño y deja un único formato que todos los navegadores muestran.
export async function procesarImagen(buf) {
  try {
    return await sharp(buf, { density: 200, failOn: 'none' })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw err(400, 'Formato de imagen no compatible o archivo dañado');
  }
}

export function ipPrivada(ip) {
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
           (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const x = ip.toLowerCase();
  return x === '::1' || x === '::' || x.startsWith('fc') || x.startsWith('fd') || /^fe[89ab]/.test(x);
}

async function validarHost(u) {
  const addrs = net.isIP(u.hostname)
    ? [{ address: u.hostname }]
    : await dns.lookup(u.hostname, { all: true }).catch(() => { throw err(400, 'No se pudo resolver el enlace'); });
  if (!addrs.length || addrs.some((a) => ipPrivada(a.address))) throw err(400, 'Enlace no permitido');
}

// El servidor descarga la imagen de un enlace (evita CORS) y la devuelve ya convertida, lista para guardarse como BLOB.
// Protecciones: solo http/https, no se aceptan direcciones internas, máx. 3 redirecciones, 10 MB y 10 s.
export async function descargarImagen(url) {
  for (let hop = 0; hop <= 3; hop++) {
    let u;
    try { u = new URL(url); } catch { throw err(400, 'Enlace no válido'); }
    if (!['http:', 'https:'].includes(u.protocol)) throw err(400, 'Solo se permiten enlaces http o https');
    await validarHost(u);
    let r;
    try {
      r = await fetch(u, {
        redirect: 'manual', signal: AbortSignal.timeout(10000),
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ModaStoreBot/1.0)', Accept: 'image/*,*/*;q=0.5' },
      });
    } catch { throw err(400, 'No se pudo descargar la imagen'); }
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { url = new URL(r.headers.get('location'), u).href; continue; }
    if (!r.ok) throw err(400, `El sitio respondió con error ${r.status}`);
    if (Number(r.headers.get('content-length') || 0) > MAX) throw err(400, 'La imagen supera 10 MB');
    try {
      const chunks = []; let size = 0;
      for await (const c of r.body) { size += c.length; if (size > MAX) throw err(400, 'La imagen supera 10 MB'); chunks.push(c); }
      return await procesarImagen(Buffer.concat(chunks));
    } catch (e) { throw e.status ? e : err(400, 'No se pudo descargar la imagen'); }
  }
  throw err(400, 'Demasiadas redirecciones');
}
