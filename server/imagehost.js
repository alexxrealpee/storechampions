// Subida de imágenes a img.linnk.pro (upload.php) y re-subida de imágenes externas
import crypto from 'node:crypto';
import { pool } from './db.js';
import { optimizeImage } from './imageopt.js';

const IMG_API_KEY = () => process.env.IMG_API_KEY || '';
const IMG_UPLOAD_URL = () => process.env.IMG_UPLOAD_URL || 'https://img.linnk.pro/upload.php';
export const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
const MAX_BYTES = 20 * 1024 * 1024; // se comprimen antes de subirlas

export class ImageHostError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.status = status;
  }
}

/**
 * Envía archivos a upload.php y devuelve sus URLs públicas.
 * files: [{ buffer, mimetype, originalname }]
 */
export async function uploadToImgHost(files) {
  if (!IMG_API_KEY()) throw new ImageHostError('Falta IMG_API_KEY en el servidor', 503);
  const form = new FormData();
  for (const f of files) {
    form.append('imagen[]', new Blob([f.buffer], { type: f.mimetype }), f.originalname);
  }
  const r = await fetch(IMG_UPLOAD_URL(), {
    method: 'POST',
    headers: { 'X-API-Key': IMG_API_KEY() },
    body: form,
    signal: AbortSignal.timeout(60_000),
  });
  const text = await r.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    console.error('[imagenes] respuesta no JSON de img.linnk.pro:', text.slice(0, 300));
    throw new ImageHostError('El servidor de imágenes respondió algo inesperado');
  }
  if (!r.ok || !data.ok) {
    throw new ImageHostError(data.error || 'El servidor de imágenes rechazó la subida', r.ok ? 502 : r.status);
  }
  return Array.isArray(data.urls) ? data.urls : data.url ? [data.url] : [];
}

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Evita pedir direcciones internas del servidor (localhost, red privada)
function isPublicHttpUrl(raw) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (!/^https?:$/.test(u.protocol)) return false;
  const h = u.hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return false;
  if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return false;
  if (h === '[::1]' || h.startsWith('[fc') || h.startsWith('[fd') || h.startsWith('[fe80')) return false;
  return true;
}

/**
 * Descarga una imagen externa (p. ej. de WordPress) y la sube a img.linnk.pro.
 * Recuerda cada imagen ya migrada para no subirla dos veces si la migración se repite.
 * Devuelve la URL nueva, o la original si no se pudo migrar (con el motivo en `error`).
 */
export async function rehostImage(sourceUrl, { allowPrivate = false, nombre = '', indice = 0 } = {}) {
  const url = String(sourceUrl || '').trim();
  if (!url) return { url: '' };
  const key = sha(url);
  const [rows] = await pool.query('SELECT url FROM imagenes_migradas WHERE origen_hash = ?', [key]);
  if (rows[0]) return { url: rows[0].url, cached: true };

  if (!allowPrivate && !isPublicHttpUrl(url)) return { url, error: 'Dirección de imagen no permitida' };
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(30_000), redirect: 'follow' });
    if (!r.ok) return { url, error: `La imagen respondió ${r.status}` };
    const type = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_IMAGE_TYPES.has(type)) return { url, error: `Formato no permitido (${type || 'desconocido'})` };
    const len = Number(r.headers.get('content-length') || 0);
    if (len > MAX_BYTES) return { url, error: 'Imagen de más de 20 MB' };
    const buffer = Buffer.from(await r.arrayBuffer());
    if (buffer.length > MAX_BYTES) return { url, error: 'Imagen de más de 20 MB' };
    const name = decodeURIComponent(new URL(url).pathname.split('/').pop() || 'imagen');
    const opt = await optimizeImage({ buffer, mimetype: type, originalname: name }, { nombre, indice });
    const [nueva] = await uploadToImgHost([opt]);
    if (!nueva) return { url, error: 'img.linnk.pro no devolvió la dirección' };
    await pool.query(
      'INSERT INTO imagenes_migradas (origen_hash, origen, url) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE url = VALUES(url)',
      [key, url.slice(0, 2000), nueva]
    );
    return { url: nueva, antes: opt.antes, despues: opt.despues };
  } catch (e) {
    return { url, error: e.message };
  }
}
