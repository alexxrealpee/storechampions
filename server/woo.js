// Importación de productos desde WooCommerce (los envía el plugin "Mudar a Store Champions")
import crypto from 'node:crypto';
import express from 'express';
import { pool, rowToProduct } from './db.js';
import { cleanProduct, slugify, BRAND_KEYS } from './products.js';
import { rehostImage } from './imagehost.js';
import { LEGACY_PREFIX, isSupportedWordPressHash } from './wphash.js';

const IMPORT_API_KEY = () => process.env.IMPORT_API_KEY || '';

// ---------- Utilidades de texto ----------
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', deg: '°', ntilde: 'ñ', Ntilde: 'Ñ', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', uuml: 'ü' };
export function decodeEntities(s) {
  return String(s ?? '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n] ?? m);
}
/** HTML de WordPress → texto plano con saltos de párrafo. */
export function htmlToText(html) {
  const t = String(html ?? '')
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\s*\/\s*(p|div|h[1-6]|li|tr)\s*>/gi, '\n')
    .replace(/<\s*li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/\[\/?[a-z_][^\]]*\]/gi, ''); // shortcodes
  return decodeEntities(t)
    .split('\n')
    .map((l) => l.replace(/[ \t ]+/g, ' ').trim())
    .filter((l, i, arr) => l || (i > 0 && arr[i - 1]))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
function listItems(html) {
  const items = [];
  const re = /<\s*li[^>]*>([\s\S]*?)<\s*\/\s*li\s*>/gi;
  let m;
  while ((m = re.exec(String(html ?? '')))) {
    const t = htmlToText(m[1]).replace(/^•\s*/, '');
    if (t) items.push(t.slice(0, 200));
  }
  return items;
}
const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
const money = (v) => {
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};

// ---------- Reconocer atributos ----------
const isSizeAttr = (name) => /\b(talla|tallas|size|sizes|numero|número|num|tamano|tamaño|medida)\b/.test(norm(name)) || /^pa_(talla|size)/.test(norm(name));
const isColorAttr = (name) => /\b(color|colores|colour|tono)\b/.test(norm(name)) || /^pa_colou?r/.test(norm(name));
const isBrandAttr = (name) => /\b(marca|brand|fabricante)\b/.test(norm(name));

// ---------- Marcas ----------
const BRAND_ALIASES = [
  ['nike', ['nike', 'air max', 'air force', 'dunk', 'cortez', 'blazer']],
  ['jordan', ['jordan', 'air jordan']],
  ['adidas', ['adidas', 'samba', 'gazelle', 'campus', 'superstar', 'forum', 'yeezy']],
  ['nb', ['new balance', 'nb']],
  ['on-cloud', ['on cloud', 'oncloud', 'on running', 'cloudmonster']],
  ['bape', ['bape', 'a bathing ape']],
  ['puma', ['puma']],
  ['onitsuka-tiger', ['onitsuka tiger', 'onitsuka', 'mexico 66']],
  ['saucony', ['saucony']],
  ['asics', ['asics', 'gel-kayano', 'gel kayano']],
  ['vans', ['vans']],
  ['salomon', ['salomon']],
  ['dg', ['dolce', 'd&g', 'dg']],
  ['lv', ['louis vuitton', 'lv']],
  ['off-white', ['off-white', 'off white']],
  ['hugo-boss', ['hugo boss', 'boss']],
  ['golden-goose', ['golden goose', 'ggdb']],
  ['versace', ['versace']],
  ['balenciaga', ['balenciaga']],
  ['gucci', ['gucci']],
  ['dior', ['dior']],
];
const BRAND_NAMES = {
  nike: 'Nike', jordan: 'Jordan', adidas: 'Adidas', nb: 'New Balance', 'on-cloud': 'On Cloud', bape: 'Bape', puma: 'Puma',
  asics: 'Asics', vans: 'Vans', 'onitsuka-tiger': 'Onitsuka Tiger', saucony: 'Saucony', salomon: 'Salomon', dg: 'D&G', lv: 'Louis Vuitton', 'off-white': 'Off-White',
  'hugo-boss': 'Hugo Boss', 'golden-goose': 'Golden Goose', versace: 'Versace', balenciaga: 'Balenciaga', gucci: 'Gucci', dior: 'Dior',
};
function matchBrand(text) {
  const t = ` ${norm(text).replace(/[^a-z0-9&]+/g, ' ')} `;
  for (const [key, aliases] of BRAND_ALIASES) {
    if (aliases.some((a) => t.includes(` ${norm(a).replace(/[^a-z0-9&]+/g, ' ')} `))) return key;
  }
  return null;
}
/** Marca explícita (taxonomía de marcas o atributo "Marca") → categorías → nombre del producto. */
export function detectBrand(wc) {
  const explicit = [...(wc.brands ?? []), ...(wc.attributes ?? []).filter((a) => isBrandAttr(a.name)).flatMap((a) => a.options ?? [])]
    .map((b) => decodeEntities(b))
    .filter(Boolean);
  for (const b of explicit) {
    const key = matchBrand(b);
    if (key) return { brandKey: key, brand: BRAND_NAMES[key] };
  }
  if (explicit[0]) return { brandKey: 'streetwear', brand: explicit[0].slice(0, 80) };
  for (const c of wc.categories ?? []) {
    const key = matchBrand(c.name);
    if (key) return { brandKey: key, brand: BRAND_NAMES[key] };
  }
  const key = matchBrand(wc.name);
  if (key) return { brandKey: key, brand: BRAND_NAMES[key] };
  return { brandKey: 'streetwear', brand: 'Store Champions' };
}

// ---------- Categorías y género ----------
export function detectSegments(wc) {
  const names = [...(wc.categories ?? []).map((c) => c.name), ...(wc.tags ?? []), wc.name].map(norm).join(' | ');
  const cats = new Set(['todos']);
  let gender = null;
  if (/\b(hombre|hombres|caballero|caballeros|masculino|men|mens|man)\b/.test(names)) {
    cats.add('hombre');
    gender = 'Hombre';
  }
  if (/\b(dama|damas|mujer|mujeres|femenino|women|womens|woman|ladies)\b/.test(names)) {
    cats.add('dama');
    gender = gender ? 'Unisex' : 'Dama';
  }
  if (/\bunisex\b/.test(names)) {
    cats.add('unisex');
    gender = 'Unisex';
  }
  if (/\b(importad|importado|importados|importada)/.test(names)) cats.add('importados');
  if (/\b(gama alta|1\.1|premium|aaa|lujo)\b/.test(names)) cats.add('gama-alta');
  if (/\b(oferta|ofertas|sale|descuento|promo)\b/.test(names) || wc.on_sale) cats.add('ofertas');
  if (!cats.has('hombre') && !cats.has('dama') && !cats.has('unisex')) cats.add('unisex');
  return { categories: [...cats], gender: gender ?? 'Unisex', gamaAlta: cats.has('gama-alta') };
}

// ---------- Colores ----------
const COLOR_HEX = {
  negro: '#111111', black: '#111111', blanco: '#f5f5f5', white: '#f5f5f5', rojo: '#c8102e', red: '#c8102e',
  azul: '#1e40af', blue: '#1e40af', 'azul marino': '#1e2a4a', navy: '#1e2a4a', celeste: '#7dd3fc', verde: '#15803d', green: '#15803d',
  gris: '#9ca3af', gray: '#9ca3af', grey: '#9ca3af', beige: '#d6c7a1', crema: '#f3ead3', cream: '#f3ead3', hueso: '#efe8d8',
  cafe: '#6b4423', marron: '#6b4423', brown: '#6b4423', camel: '#c19a6b', rosado: '#f9a8d4', rosa: '#f9a8d4', pink: '#f9a8d4',
  fucsia: '#d946ef', amarillo: '#facc15', yellow: '#facc15', naranja: '#f97316', orange: '#f97316', morado: '#7c3aed',
  purple: '#7c3aed', lila: '#c4b5fd', vinotinto: '#7f1d1d', dorado: '#d4af37', gold: '#d4af37', plateado: '#c0c0c0', silver: '#c0c0c0',
};
export function colorHex(name, given) {
  if (/^#[0-9a-f]{3,8}$/i.test(String(given ?? ''))) return given;
  const n = norm(name);
  if (COLOR_HEX[n]) return COLOR_HEX[n];
  const first = Object.keys(COLOR_HEX).find((k) => n.split(/[\s/-]+/).includes(k));
  return first ? COLOR_HEX[first] : '#9ca3af';
}

const sortSizes = (arr) => {
  const allNum = arr.every((s) => /^\d+([.,]\d+)?$/.test(s));
  return allNum ? [...arr].sort((a, b) => Number(a.replace(',', '.')) - Number(b.replace(',', '.'))) : arr;
};

/**
 * Convierte un producto enviado por el plugin al formato de Store Champions.
 * `img` traduce URLs de imágenes (re-subidas a img.linnk.pro) — por defecto las deja igual.
 */
export function mapWooProduct(wc, img = (u) => u) {
  const attrs = (wc.attributes ?? []).map((a) => ({
    name: decodeEntities(a.name ?? '').trim(),
    options: (a.options ?? []).map((o) => decodeEntities(o).trim()).filter(Boolean),
    variation: !!a.variation,
    hexes: a.hexes ?? {},
  }));
  const sizeAttr = attrs.find((a) => isSizeAttr(a.name));
  const colorAttr = attrs.find((a) => isColorAttr(a.name));
  const { brand, brandKey } = detectBrand(wc);
  const { categories, gender, gamaAlta } = detectSegments(wc);

  const images = (wc.images ?? []).map(img).filter(Boolean);
  const shortText = htmlToText(wc.short_description);
  const longText = htmlToText(wc.description);
  let highlights = listItems(wc.short_description);
  if (!highlights.length) highlights = listItems(wc.description);
  if (!highlights.length && shortText && shortText.length < 600) {
    highlights = shortText.split('\n').map((l) => l.replace(/^[•\-*]\s*/, '').trim()).filter((l) => l && l.length < 200);
  }
  const description = (longText || shortText).replace(/^•\s*/gm, '– ').slice(0, 6000);

  // ---- Variantes ----
  let variants = [];
  if (wc.type === 'variable' && Array.isArray(wc.variations)) {
    const specific = [];
    const generic = [];
    for (const v of wc.variations) {
      const va = {};
      for (const [k, val] of Object.entries(v.attributes ?? {})) va[decodeEntities(k).trim()] = decodeEntities(val).trim();
      const key = (pred) => Object.keys(va).find(pred);
      const sizeKey = key(isSizeAttr);
      const colorKey = key(isColorAttr);
      const regular = money(v.regular_price);
      const sale = money(v.sale_price);
      const price = money(v.price) || sale || regular;
      if (!price) continue;
      const manage = v.manage_stock === true || v.manage_stock === 'yes' || v.manage_stock === 1;
      const stock = manage && v.stock_quantity !== null && v.stock_quantity !== undefined ? Number(v.stock_quantity) : null;
      const available = v.stock_status ? v.stock_status !== 'outofstock' : stock === null || stock > 0;
      const base = {
        id: String(v.id ?? ''),
        sku: v.sku || undefined,
        color: colorKey ? va[colorKey] || undefined : undefined,
        attributes: va,
        price,
        originalPrice: regular > price ? regular : undefined,
        stock,
        available: v.status === 'private' ? false : available,
        image: v.image ? img(v.image) : undefined,
      };
      // Variación "cualquier talla" (valor vacío) → una por cada talla del atributo,
      // pero solo para las tallas que no tienen una variación propia (así decide WooCommerce)
      const explicit = !!(sizeKey && va[sizeKey]);
      const sizeValues = explicit ? [va[sizeKey]] : sizeAttr && sizeAttr.variation ? sizeAttr.options : [undefined];
      for (const sv of sizeValues) {
        (explicit ? specific : generic).push({ ...base, size: sv, attributes: sv && sizeKey ? { ...va, [sizeKey]: sv } : va });
      }
    }
    const seen = new Set(specific.map((v) => `${v.size}|${v.color ?? ''}`));
    variants = [...specific];
    for (const v of generic) {
      const k = `${v.size}|${v.color ?? ''}`;
      if (!seen.has(k)) {
        seen.add(k);
        variants.push(v);
      }
    }
    // Ordenar por talla según el orden del atributo
    if (sizeAttr) {
      const order = new Map(sizeAttr.options.map((o, i) => [o, i]));
      variants.sort((a, b) => (order.get(a.size) ?? 999) - (order.get(b.size) ?? 999));
    }
    // Si hay variantes sin talla (solo color), la "talla" queda como Única
    if (variants.length && variants.every((v) => !v.size)) variants = variants.map((v) => ({ ...v, size: 'Única' }));
  }

  // ---- Precio del producto simple ----
  const regular = money(wc.regular_price);
  const sale = money(wc.sale_price);
  const price = money(wc.price) || sale || regular;
  const manage = wc.manage_stock === true || wc.manage_stock === 'yes' || wc.manage_stock === 1;
  const stock = manage && wc.stock_quantity !== null && wc.stock_quantity !== undefined ? Number(wc.stock_quantity) : null;

  const sizes = sizeAttr ? sortSizes(sizeAttr.options) : variants.length ? [] : ['Única'];
  const colorNames = colorAttr ? colorAttr.options : [...new Set(variants.map((v) => v.color).filter(Boolean))];

  const totalStock = variants.length
    ? variants.every((v) => typeof v.stock === 'number')
      ? variants.reduce((n, v) => n + Math.max(0, v.stock), 0)
      : null
    : stock;

  const cats = (wc.categories ?? []).map((c) => decodeEntities(c.name)).filter(Boolean);
  const subtitle = (cats.filter((c) => !matchBrand(c)).slice(0, 2).join(', ') || (gender === 'Unisex' ? 'Unisex' : `Línea ${gender}`)).slice(0, 200);

  return {
    id: wc.slug ? slugify(decodeURIComponent(wc.slug)) : slugify(wc.name ?? ''),
    sku: wc.sku || undefined,
    name: decodeEntities(wc.name ?? '').trim(),
    brand,
    brandKey: BRAND_KEYS.has(brandKey) ? brandKey : 'streetwear',
    subtitle,
    gender,
    qualityTier: gamaAlta ? 'Gama Alta 1.1' : 'Importado Premium',
    categories,
    price: variants.length ? variants[0].price : price,
    originalPrice: regular > price ? regular : undefined,
    image: images[0] || '',
    altImage: images[1],
    gallery: images.slice(2, 12),
    sizes,
    defaultSize: sizes[0],
    colorway: colorNames.slice(0, 10),
    colors: colorNames.length > 1 || colorAttr?.variation
      ? colorNames.slice(0, 10).map((n) => ({ name: n, hex: colorHex(n, colorAttr?.hexes?.[n]) }))
      : undefined,
    styleTags: (wc.tags ?? []).map(decodeEntities).filter(Boolean).slice(0, 10),
    badge: wc.featured ? 'Destacado' : undefined,
    isNewArrival: wc.date_created ? Date.now() - new Date(wc.date_created).getTime() < 30 * 864e5 : false,
    isFlashDeal: !!wc.on_sale,
    freeShipping: false,
    availabilityTag: gamaAlta ? 'GAMA ALTA 1.1' : totalStock !== null && totalStock > 0 && totalStock <= 3 ? 'ÚLTIMOS PARES' : undefined,
    description,
    highlights: highlights.slice(0, 12),
    variants,
    stock: totalStock,
    inStock: variants.length ? variants.some((v) => v.available) : wc.stock_status !== 'outofstock',
    attributes: attrs.map((a) => ({ name: a.name, options: a.options })),
    shipping: { weight: wc.weight, length: wc.dimensions?.length, width: wc.dimensions?.width, height: wc.dimensions?.height },
    source: { platform: 'woocommerce', id: wc.id, url: wc.permalink, importedAt: new Date().toISOString() },
    activo: wc.status === 'publish' && (wc.catalog_visibility ?? 'visible') !== 'hidden',
  };
}

// ---------- Ruta de importación ----------
export const wooRouter = express.Router();

wooRouter.use((req, res, next) => {
  const key = IMPORT_API_KEY();
  if (key.length < 24) return res.status(503).json({ error: 'La importación no está activada: falta IMPORT_API_KEY en el servidor' });
  const given = String(req.get('X-Import-Key') || '');
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(key).digest();
  if (!given || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: 'Clave de importación incorrecta' });
  next();
});

wooRouter.get('/ping', async (_req, res) => {
  try {
    const [[r]] = await pool.query('SELECT COUNT(*) AS total FROM productos');
    const [[u]] = await pool.query("SELECT COUNT(*) AS total FROM usuarios WHERE rol = 'cliente'");
    res.json({ ok: true, tienda: 'Store Champions', productos: Number(r.total), clientes: Number(u.total), imagenes: !!process.env.IMG_API_KEY });
  } catch (e) {
    res.status(500).json({ error: 'La tienda no pudo leer su base de datos: ' + e.message });
  }
});

/**
 * Body: { productos: [...], opciones: { reSubirImagenes: true, modo: 'actualizar' | 'solo_nuevos' } }
 * Responde el resultado por producto para que el plugin muestre el registro.
 */
wooRouter.post('/', express.json({ limit: '8mb' }), async (req, res) => {
  const list = Array.isArray(req.body?.productos) ? req.body.productos.slice(0, 25) : [];
  const op = req.body?.opciones ?? {};
  const rehost = op.reSubirImagenes !== false;
  const soloNuevos = op.modo === 'solo_nuevos';
  const resultados = [];

  for (const wc of list) {
    const nombre = String(wc?.name ?? '').slice(0, 200) || `#${wc?.id ?? '?'}`;
    try {
      // 1. Imágenes: producto + variaciones
      const avisos = [];
      const map = new Map();
      const urls = [...new Set([...(wc.images ?? []), ...(wc.variations ?? []).map((v) => v.image).filter(Boolean)])];
      if (rehost) {
        for (const [i, u] of urls.entries()) {
          const r = await rehostImage(u, { nombre: decodeEntities(wc.name ?? ''), indice: i + 1 });
          map.set(u, r.url);
          if (r.error) avisos.push(`Imagen no migrada (${r.error}): ${u}`);
        }
      }
      const mapped = mapWooProduct(wc, (u) => map.get(u) ?? u);
      if (!mapped.image) throw new Error('No tiene imagen principal en WooCommerce');

      // 2. Identificador estable: si ya existe un producto con ese id que no vino de este producto de Woo, se usa otro
      let id = mapped.id;
      const [ex] = await pool.query('SELECT id, datos FROM productos WHERE id = ?', [id]);
      if (ex[0]) {
        const prev = rowToProduct(ex[0]);
        if (prev.source?.platform !== 'woocommerce' || Number(prev.source?.id) !== Number(wc.id)) id = `${id}-wc${wc.id}`.slice(0, 80);
      }
      const { product, error } = cleanProduct({ ...mapped, id }, id);
      if (error) throw new Error(error);

      const [existing] = await pool.query('SELECT id FROM productos WHERE id = ?', [id]);
      if (existing[0] && soloNuevos) {
        resultados.push({ wcId: wc.id, nombre, estado: 'omitido', id, mensaje: 'Ya existía' });
        continue;
      }
      const activo = mapped.activo ? 1 : 0;
      if (existing[0]) {
        await pool.query('UPDATE productos SET datos = ?, activo = ? WHERE id = ?', [JSON.stringify(product), activo, id]);
      } else {
        await pool.query('INSERT INTO productos (id, datos, activo, orden) VALUES (?, ?, ?, ?)', [id, JSON.stringify(product), activo, Number(wc.menu_order) || 0]);
      }
      resultados.push({
        wcId: wc.id,
        nombre,
        estado: existing[0] ? 'actualizado' : 'creado',
        id,
        variantes: product.variants?.length ?? 0,
        imagenes: urls.length,
        avisos,
      });
    } catch (e) {
      resultados.push({ wcId: wc?.id, nombre, estado: 'error', mensaje: e.message });
    }
  }
  res.json({ ok: true, resultados });
});

// ---------- Clientes ----------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const txt = (v, max) => decodeEntities(String(v ?? '')).replace(/\s+/g, ' ').trim().slice(0, max);
const phone = (v) => String(v ?? '').replace(/[^\d+]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
function mysqlDate(v) {
  const d = new Date(String(v ?? '').replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(v ?? '')) ? '' : 'Z'));
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 2000) return null;
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * Body: { clientes: [...], opciones: { contrasenas: true, modo: 'actualizar' | 'solo_nuevos' } }
 * Cada cliente: { wpId, email, nombre, telefono, ciudad, direccion, registrado, passwordHash }
 */
wooRouter.post('/clientes', express.json({ limit: '4mb' }), async (req, res) => {
  const list = Array.isArray(req.body?.clientes) ? req.body.clientes.slice(0, 200) : [];
  const op = req.body?.opciones ?? {};
  const conClave = op.contrasenas !== false;
  const soloNuevos = op.modo === 'solo_nuevos';
  const resultados = [];

  for (const c of list) {
    const email = String(c?.email ?? '').trim().toLowerCase().slice(0, 190);
    const base = { wpId: c?.wpId, email };
    try {
      if (!EMAIL_RE.test(email)) throw new Error('Correo no válido');
      const datos = {
        nombre: txt(c.nombre, 120),
        telefono: phone(c.telefono),
        ciudad: txt(c.ciudad, 80),
        direccion: txt(c.direccion, 255),
      };
      const hash = conClave && isSupportedWordPressHash(c.passwordHash) ? LEGACY_PREFIX + c.passwordHash : null;

      const [rows] = await pool.query('SELECT id, rol, password_hash, nombre, telefono, ciudad, direccion FROM usuarios WHERE email = ?', [email]);
      const u = rows[0];
      if (u && u.rol === 'admin') {
        resultados.push({ ...base, estado: 'omitido', mensaje: 'Es la cuenta de administrador de la tienda' });
        continue;
      }
      if (u) {
        if (soloNuevos) {
          resultados.push({ ...base, estado: 'omitido', mensaje: 'Ya tenía cuenta' });
          continue;
        }
        // Solo se completan los datos vacíos: lo que el cliente ya cambió en la tienda se respeta
        const merged = {
          nombre: u.nombre || datos.nombre,
          telefono: u.telefono || datos.telefono,
          ciudad: u.ciudad || datos.ciudad,
          direccion: u.direccion || datos.direccion,
        };
        // La contraseña solo se reemplaza si la cuenta aún no tiene una creada en la tienda
        const pwd = String(u.password_hash).startsWith(LEGACY_PREFIX) || String(u.password_hash).startsWith('!') ? hash ?? u.password_hash : u.password_hash;
        await pool.query(
          'UPDATE usuarios SET nombre = ?, telefono = ?, ciudad = ?, direccion = ?, password_hash = ? WHERE id = ?',
          [merged.nombre, merged.telefono, merged.ciudad, merged.direccion, pwd, u.id]
        );
        resultados.push({ ...base, estado: 'actualizado', conClave: pwd.startsWith(LEGACY_PREFIX) || pwd.startsWith('scrypt$') });
        continue;
      }
      // Sin hash compatible: la cuenta queda sin contraseña utilizable (entra pidiendo ayuda por WhatsApp)
      const pwd = hash ?? `!sin-clave:${crypto.randomBytes(18).toString('base64url')}`;
      const creado = mysqlDate(c.registrado);
      await pool.query(
        creado
          ? "INSERT INTO usuarios (email, password_hash, rol, nombre, telefono, ciudad, direccion, creado_en) VALUES (?, ?, 'cliente', ?, ?, ?, ?, ?)"
          : "INSERT INTO usuarios (email, password_hash, rol, nombre, telefono, ciudad, direccion) VALUES (?, ?, 'cliente', ?, ?, ?, ?)",
        creado
          ? [email, pwd, datos.nombre, datos.telefono, datos.ciudad, datos.direccion, creado]
          : [email, pwd, datos.nombre, datos.telefono, datos.ciudad, datos.direccion]
      );
      resultados.push({ ...base, estado: 'creado', conClave: !!hash });
    } catch (e) {
      resultados.push({ ...base, estado: 'error', mensaje: e.message });
    }
  }
  res.json({ ok: true, resultados });
});
