import { useRef, useState } from 'react';
import { Icon } from '../ui.jsx';
import { useToast } from '../toast.jsx';
import { prepararImagen, descargarUrl } from '../imagen.js';

// Zona para arrastrar (archivo o enlace), pegar (Ctrl+V), elegir con clic o traer desde un enlace.
export default function ImageDrop({ preview, onFile }) {
  const toast = useToast();
  const input = useRef();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState('');

  const run = async (get) => {
    setBusy(true);
    try { onFile(await get()); setLink(''); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };
  const fromFile = (file) => () => prepararImagen(file);
  const fromUrl = (raw) => async () => {
    const url = raw.trim().replace(/&amp;/g, '&');
    if (url.startsWith('data:')) { const b = await (await fetch(url)).blob(); return prepararImagen(new File([b], 'imagen', { type: b.type })); }
    if (!/^https?:\/\//i.test(url)) throw new Error('El enlace debe empezar con http:// o https://');
    return new File([await descargarUrl(url)], 'imagen.webp', { type: 'image/webp' });
  };

  const onDrop = (e) => {
    e.preventDefault(); setOver(false);
    const file = e.dataTransfer.files[0];
    if (file) return run(fromFile(file));
    const html = e.dataTransfer.getData('text/html');
    const src = html.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
    const uri = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain')).split('\n')[0];
    const url = src || uri;
    if (url) return run(fromUrl(url));
    toast('No se detectó ninguna imagen', 'err');
  };
  const onPaste = (e) => {
    const file = e.clipboardData.files[0];
    if (file) { e.preventDefault(); return run(fromFile(file)); }
    const t = e.clipboardData.getData('text').trim();
    if (/^(https?:|data:image)/i.test(t)) { e.preventDefault(); run(fromUrl(t)); }
  };

  return (
    <>
      <div
        className={'drop' + (preview ? ' has' : '') + (over ? ' over' : '') + (busy ? ' busy' : '')}
        tabIndex={0} role="button" aria-label="Subir imagen"
        onClick={() => input.current.click()}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current.click(); } }}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop} onPaste={onPaste}
      >
        {preview && <img src={preview} alt="Vista previa" />}
        <div className="hint">
          <Icon n="upload" size={28} />
          <b>{busy ? 'Procesando…' : preview ? 'Suelta otra imagen para reemplazarla' : 'Arrastra una imagen aquí'}</b>
          <span className="small">archivo o enlace · también puedes pegarla (Ctrl+V) o hacer clic</span>
        </div>
      </div>
      <input ref={input} type="file" hidden accept="image/*,.heic,.heif,.avif,.tif,.tiff,.bmp,.ico,.svg"
        onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) run(fromFile(f)); }} />
      <div className="linkrow">
        <input placeholder="…o pega el enlace de una imagen" value={link} onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (link) run(fromUrl(link)); } }} />
        <button type="button" className="btn ghost" disabled={!link || busy} onClick={() => run(fromUrl(link))}>Traer</button>
      </div>
      <p className="muted small">Se guarda optimizada en la base de datos (no como enlace). Formatos: JPG, PNG, WebP, GIF, AVIF, TIFF, SVG, BMP, ICO.</p>
    </>
  );
}
