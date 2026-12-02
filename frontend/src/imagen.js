// Formatos que el servidor convierte directamente (libvips). El resto (BMP, ICO, HEIC en Safari...) se decodifica en el navegador.
const SERVIDOR = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/tiff', 'image/svg+xml'];

export async function prepararImagen(file) {
  if (file.type && !file.type.startsWith('image/')) throw new Error('El archivo no es una imagen');
  if (SERVIDOR.includes(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const c = document.createElement('canvas');
    c.width = bmp.width; c.height = bmp.height;
    c.getContext('2d').drawImage(bmp, 0, 0);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
    return new File([blob], 'imagen.png', { type: 'image/png' });
  } catch {
    throw new Error('Tu navegador no puede leer este formato. Conviértelo a JPG, PNG o WebP e inténtalo de nuevo.');
  }
}

// Pide al servidor que descargue la imagen de un enlace (así se evita CORS) y la devuelva ya convertida.
export async function descargarUrl(url) {
  const r = await fetch('/api/admin/imagen-url', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('token') },
    body: JSON.stringify({ url }),
  });
  if (!r.ok) { const d = await r.json().catch(() => ({})); throw new Error(d.error || 'No se pudo descargar la imagen'); }
  return r.blob();
}
