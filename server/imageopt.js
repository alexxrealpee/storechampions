// Optimización de fotos antes de guardarlas en img.linnk.pro:
// - se gira según la orientación del celular (EXIF) y se quitan los metadatos (GPS, cámara)
// - se reduce a 1200 px en su lado mayor (suficiente para pantallas retina en la tienda)
// - se convierte a WebP, el formato más liviano que entienden todos los navegadores actuales
// - se nombra con el nombre del producto: "nike-dunk-low-panda-2.webp" (SEO de imágenes)

export const MAX_SIDE = 1200;
export const WEBP_QUALITY = 80;

let sharpLib; // undefined = sin cargar, null = no disponible
async function getSharp() {
  if (sharpLib !== undefined) return sharpLib;
  try {
    sharpLib = (await import('sharp')).default;
    sharpLib.cache(false); // el servidor procesa fotos de una en una; no guardar en memoria
  } catch (e) {
    console.warn('[imagenes] sharp no está disponible; las fotos se suben sin optimizar:', e.message);
    sharpLib = null;
  }
  return sharpLib;
}

/** Texto → nombre de archivo apto para buscadores: minúsculas, sin tildes, con guiones. */
export function seoName(text, max = 70) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' y ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/g, '');
}

const baseName = (originalname) => String(originalname ?? '').replace(/\.[a-z0-9]{2,5}$/i, '');

/**
 * Optimiza una foto. `file` = { buffer, mimetype, originalname }.
 * `nombre` = nombre del producto (para el archivo); `indice` = posición si son varias.
 * Devuelve un archivo con la misma forma más datos del ahorro. Nunca lanza error:
 * si algo falla, devuelve la foto original para no impedir la subida.
 */
export async function optimizeImage(file, { nombre = '', indice = 0, maxSide = MAX_SIDE } = {}) {
  const antes = file.buffer.length;
  const nameBase = seoName(nombre) || seoName(baseName(file.originalname)) || 'producto';
  const suffix = indice > 1 ? `-${indice}` : '';
  const sharp = await getSharp();
  // GIF animados se dejan como están (WebP animado no siempre conserva bien la animación)
  if (!sharp || file.mimetype === 'image/gif') {
    const ext = (file.originalname.match(/\.([a-z0-9]{2,5})$/i)?.[1] || 'jpg').toLowerCase();
    return { ...file, originalname: `${nameBase}${suffix}.${ext}`, optimizada: false, antes, despues: antes };
  }
  try {
    const { data, info } = await sharp(file.buffer, { failOn: 'none', limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY, effort: 4, smartSubsample: true })
      .toBuffer({ resolveWithObject: true });
    // Si ya era un WebP pequeño y no ganamos nada, se conserva el original
    if (file.mimetype === 'image/webp' && data.length >= antes) {
      return { ...file, originalname: `${nameBase}${suffix}.webp`, optimizada: false, antes, despues: antes };
    }
    return {
      buffer: data,
      mimetype: 'image/webp',
      originalname: `${nameBase}${suffix}.webp`,
      optimizada: true,
      antes,
      despues: data.length,
      ancho: info.width,
      alto: info.height,
    };
  } catch (e) {
    console.warn('[imagenes] no se pudo optimizar', file.originalname, e.message);
    return { ...file, optimizada: false, antes, despues: antes };
  }
}
