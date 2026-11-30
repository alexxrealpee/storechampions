// Store Champions — servidor de producción (Hostinger, Node 18+)
// Sirve la tienda compilada (dist/), la API de productos (MySQL),
// el login del panel /admin y la subida de imágenes a img.linnk.pro.
import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { pool, initDb, rowToProduct } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || process.env.API_PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || '';
const IMG_API_KEY = process.env.IMG_API_KEY || '';
const IMG_UPLOAD_URL = process.env.IMG_UPLOAD_URL || 'https://img.linnk.pro/upload.php';

if (!ADMIN_EMAIL || !ADMIN_PASSWORD || SESSION_SECRET.length < 32) {
  console.warn(
    '[store-champions] Falta ADMIN_EMAIL, ADMIN_PASSWORD o SESSION_SECRET (mín. 32 caracteres). ' +
      'El panel /admin quedará bloqueado hasta configurarlas.'
  );
}

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// ---------- Sesión de administrador (cookie firmada, sin dependencias) ----------
const COOKIE = 'sc_admin';
const SESSION_DAYS = 7;

function sign(value) {
  return crypto.createHmac('sha256', SESSION_SECRET).update(value).digest('base64url');
}
function createToken(email) {
  const payload = Buffer.from(
    JSON.stringify({ e: email, x: Date.now() + SESSION_DAYS * 864e5 })
  ).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
function readToken(token) {
  if (!token || !SESSION_SECRET) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (data.e !== ADMIN_EMAIL || Date.now() > data.x) return null;
    return data;
  } catch {
    return null;
  }
}
function getCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}
function setSessionCookie(res, value, maxAgeMs) {
  const attrs = [
    `${COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(maxAgeMs / 1000)}`,
  ];
  if (IS_PROD) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function verificarAdmin(req, res, next) {
  const session = readToken(getCookie(req, COOKIE));
  if (!session) return res.status(401).json({ error: 'Debes iniciar sesión como administrador' });
  req.admin = session;
  next();
}

// Comparación de contraseña en tiempo constante
function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Límite de intentos de login: 5 fallos por IP cada 15 minutos
const loginFails = new Map();
function tooManyAttempts(ip) {
  const entry = loginFails.get(ip);
  if (!entry) return false;
  if (Date.now() > entry.until) {
    loginFails.delete(ip);
    return false;
  }
  return entry.count >= 5;
}
function registerFail(ip) {
  const entry = loginFails.get(ip);
  if (!entry || Date.now() > entry.until) {
    loginFails.set(ip, { count: 1, until: Date.now() + 15 * 60e3 });
  } else {
    entry.count += 1;
  }
}

app.post('/api/admin/login', (req, res) => {
  const ip = req.ip;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || SESSION_SECRET.length < 32) {
    return res.status(503).json({ error: 'El panel no está configurado en el servidor' });
  }
  if (tooManyAttempts(ip)) {
    return res.status(429).json({ error: 'Demasiados intentos. Espera 15 minutos.' });
  }
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const ok = safeEqual(email, ADMIN_EMAIL) & safeEqual(password, ADMIN_PASSWORD);
  if (!ok) {
    registerFail(ip);
    return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
  }
  loginFails.delete(ip);
  setSessionCookie(res, createToken(ADMIN_EMAIL), SESSION_DAYS * 864e5);
  res.json({ ok: true, email: ADMIN_EMAIL });
});

app.post('/api/admin/logout', (_req, res) => {
  setSessionCookie(res, '', 0);
  res.json({ ok: true });
});

app.get('/api/admin/me', verificarAdmin, (req, res) => {
  res.json({ ok: true, email: req.admin.e });
});

// ---------- Productos ----------
const BRAND_KEYS = new Set([
  'nike', 'adidas', 'nb', 'jordan', 'on-cloud', 'bape', 'puma', 'asics', 'vans', 'salomon',
  'dg', 'lv', 'off-white', 'hugo-boss', 'golden-goose', 'versace', 'balenciaga', 'gucci',
  'dior', 'streetwear',
]);
const CATEGORIES = new Set(['todos', 'hombre', 'dama', 'unisex', 'importados', 'gama-alta', 'ofertas']);
const GENDERS = new Set(['Hombre', 'Dama', 'Unisex']);
const TIERS = new Set(['Gama Alta 1.1', 'Importado Premium', 'Streetwear Champions']);
const AVAIL = new Set(['ESENCIAL', 'ÚLTIMOS PARES', 'GAMA ALTA 1.1']);

const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const strList = (v, max = 40) =>
  Array.isArray(v) ? v.map((x) => str(String(x), 300)).filter(Boolean).slice(0, max) : [];
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
};
const isUrl = (v) => /^(https?:\/\/|\/)[^\s]+$/i.test(v);

function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

// Valida y normaliza un producto recibido del panel. Devuelve { product } o { error }.
function cleanProduct(input, idFromUrl) {
  const p = input || {};
  const name = str(p.name, 200);
  const price = num(p.price);
  const image = str(p.image, 1000);
  if (!name) return { error: 'El nombre es obligatorio' };
  if (price === undefined || price <= 0) return { error: 'El precio debe ser mayor que 0' };
  if (!image || !isUrl(image)) return { error: 'La imagen principal es obligatoria' };

  const id = slugify(str(idFromUrl || p.id, 80) || name);
  if (!id) return { error: 'No se pudo generar el identificador del producto' };

  const sizes = strList(p.sizes);
  const altImage = str(p.altImage, 1000);
  const gallery = strList(p.gallery, 12).filter(isUrl);
  const originalPrice = num(p.originalPrice);
  const categories = strList(p.categories).filter((c) => CATEGORIES.has(c));
  if (!categories.includes('todos')) categories.unshift('todos');

  const product = {
    id,
    sku: str(p.sku, 60) || `SC-${id.slice(0, 20).toUpperCase()}`,
    name,
    brand: str(p.brand, 80) || 'Store Champions',
    brandKey: BRAND_KEYS.has(p.brandKey) ? p.brandKey : 'streetwear',
    subtitle: str(p.subtitle, 200),
    gender: GENDERS.has(p.gender) ? p.gender : 'Unisex',
    qualityTier: TIERS.has(p.qualityTier) ? p.qualityTier : 'Importado Premium',
    categories,
    price,
    image,
    sizes: sizes.length ? sizes : ['38', '39', '40', '41', '42'],
    defaultSize: '',
    description: str(p.description, 3000),
    highlights: strList(p.highlights, 12),
  };
  product.defaultSize = sizes.includes(str(p.defaultSize, 10)) ? str(p.defaultSize, 10) : product.sizes[0];

  if (originalPrice && originalPrice > price) {
    product.originalPrice = originalPrice;
    product.discountPercent = Math.round((1 - price / originalPrice) * 100);
  }
  if (altImage && isUrl(altImage)) product.altImage = altImage;
  if (gallery.length) product.gallery = gallery;
  const badge = str(p.badge, 40);
  if (badge) product.badge = badge;
  if (p.freeShipping) product.freeShipping = true;
  if (p.isNewArrival) product.isNewArrival = true;
  if (p.isFlashDeal) product.isFlashDeal = true;
  if (AVAIL.has(p.availabilityTag)) product.availabilityTag = p.availabilityTag;
  const styleTags = strList(p.styleTags, 10);
  if (styleTags.length) product.styleTags = styleTags;
  const colorway = strList(p.colorway, 10);
  if (colorway.length) product.colorway = colorway;
  if (Array.isArray(p.colors)) {
    const colors = p.colors
      .filter((c) => c && str(c.name, 40) && /^#[0-9a-f]{3,8}$/i.test(str(c.hex, 9)))
      .slice(0, 10)
      .map((c) => ({ name: str(c.name, 40), hex: str(c.hex, 9) }));
    if (colors.length) product.colors = colors;
  }
  return { product };
}

const activeFlag = (v) => (v === false || v === 0 || v === '0' ? 0 : 1);

// Pública: productos activos para la tienda
app.get('/api/productos', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM productos WHERE activo = 1 ORDER BY orden ASC, creado_en DESC'
    );
    res.set('Cache-Control', 'public, max-age=30');
    res.json({ productos: rows.map(rowToProduct) });
  } catch (e) {
    console.error('[GET /api/productos]', e.message);
    res.status(500).json({ error: 'No se pudieron cargar los productos' });
  }
});

// Admin: todos los productos (incluye ocultos)
app.get('/api/admin/productos', verificarAdmin, async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM productos ORDER BY orden ASC, creado_en DESC');
    res.json({
      productos: rows.map((r) => ({ ...rowToProduct(r), activo: !!r.activo, orden: r.orden })),
    });
  } catch (e) {
    console.error('[GET /api/admin/productos]', e.message);
    res.status(500).json({ error: 'No se pudieron cargar los productos' });
  }
});

app.post('/api/admin/productos', verificarAdmin, async (req, res) => {
  const { product, error } = cleanProduct(req.body);
  if (error) return res.status(400).json({ error });
  try {
    await pool.query(
      'INSERT INTO productos (id, datos, activo, orden) VALUES (?, ?, ?, ?)',
      [product.id, JSON.stringify(product), activeFlag(req.body?.activo), num(req.body?.orden) ?? 0]
    );
    res.status(201).json({ producto: product });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe un producto con ese identificador' });
    }
    console.error('[POST /api/admin/productos]', e.message);
    res.status(500).json({ error: 'No se pudo guardar el producto' });
  }
});

app.put('/api/admin/productos/:id', verificarAdmin, async (req, res) => {
  const { product, error } = cleanProduct(req.body, req.params.id);
  if (error) return res.status(400).json({ error });
  try {
    const [r] = await pool.query(
      'UPDATE productos SET datos = ?, activo = ?, orden = ? WHERE id = ?',
      [JSON.stringify(product), activeFlag(req.body?.activo), num(req.body?.orden) ?? 0, req.params.id]
    );
    if (!r.affectedRows) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json({ producto: product });
  } catch (e) {
    console.error('[PUT /api/admin/productos]', e.message);
    res.status(500).json({ error: 'No se pudo actualizar el producto' });
  }
});

app.delete('/api/admin/productos/:id', verificarAdmin, async (req, res) => {
  try {
    const [r] = await pool.query('DELETE FROM productos WHERE id = ?', [req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json({ ok: true });
  } catch (e) {
    console.error('[DELETE /api/admin/productos]', e.message);
    res.status(500).json({ error: 'No se pudo eliminar el producto' });
  }
});

// Importa una lista de productos (p. ej. el catálogo actual del código). No pisa los existentes.
app.post('/api/admin/productos/importar', verificarAdmin, async (req, res) => {
  const list = Array.isArray(req.body?.productos) ? req.body.productos.slice(0, 500) : [];
  let creados = 0;
  let omitidos = 0;
  const errores = [];
  for (const [i, raw] of list.entries()) {
    const { product, error } = cleanProduct(raw);
    if (error) {
      errores.push(`${raw?.name || `#${i + 1}`}: ${error}`);
      continue;
    }
    try {
      const [r] = await pool.query(
        'INSERT IGNORE INTO productos (id, datos, activo, orden) VALUES (?, ?, 1, ?)',
        [product.id, JSON.stringify(product), i]
      );
      r.affectedRows ? creados++ : omitidos++;
    } catch (e) {
      errores.push(`${product.name}: ${e.message}`);
    }
  }
  res.json({ creados, omitidos, errores });
});

// ---------- Subida de imágenes → img.linnk.pro ----------
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.has(file.mimetype)) cb(null, true);
    else cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'imagen'));
  },
});

function uploadImages(req, res, next) {
  upload.array('imagen', 10)(req, res, (err) => {
    if (!err) return next();
    const messages = {
      LIMIT_FILE_SIZE: 'Cada imagen debe pesar máximo 8 MB',
      LIMIT_FILE_COUNT: 'Máximo 10 imágenes por subida',
      LIMIT_UNEXPECTED_FILE: 'Solo se permiten imágenes JPG, PNG, WEBP, GIF o AVIF',
    };
    res.status(400).json({ error: messages[err.code] || 'Archivo no válido' });
  });
}

app.post('/api/subir-imagen', verificarAdmin, uploadImages, async (req, res) => {
  if (!IMG_API_KEY) return res.status(503).json({ error: 'Falta IMG_API_KEY en el servidor' });
  if (!req.files?.length) return res.status(400).json({ error: 'No llegó ninguna imagen' });
  try {
    const form = new FormData();
    for (const f of req.files) {
      form.append('imagen[]', new Blob([f.buffer], { type: f.mimetype }), f.originalname);
    }
    const r = await fetch(IMG_UPLOAD_URL, {
      method: 'POST',
      headers: { 'X-API-Key': IMG_API_KEY },
      body: form,
      signal: AbortSignal.timeout(60_000),
    });
    const text = await r.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      console.error('[subir-imagen] respuesta no JSON de img.linnk.pro:', text.slice(0, 300));
      return res.status(502).json({ error: 'El servidor de imágenes respondió algo inesperado' });
    }
    if (!r.ok || !data.ok) {
      return res.status(r.ok ? 502 : r.status).json({ error: data.error || 'El servidor de imágenes rechazó la subida' });
    }
    const urls = Array.isArray(data.urls) ? data.urls : data.url ? [data.url] : [];
    res.json({ ok: true, url: urls[0], urls });
  } catch (e) {
    console.error('[subir-imagen]', e.message);
    res.status(500).json({ error: 'Fallo al subir la imagen' });
  }
});

// Rutas /api desconocidas → JSON 404
app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// ---------- Tienda compilada (SPA) ----------
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { index: false, maxAge: '7d' }));
  app.get('*', (_req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.sendFile(path.join(DIST, 'index.html'));
  });
} else {
  console.warn('[store-champions] No existe dist/. Ejecuta "npm run build" antes de iniciar.');
}

// Errores no controlados → JSON
app.use((err, _req, res, _next) => {
  console.error('[error]', err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

initDb()
  .then(() => console.log('[store-champions] Base de datos lista'))
  .catch((e) => console.error('[store-champions] No se pudo preparar la base de datos:', e.message))
  .finally(() => {
    app.listen(PORT, () => console.log(`[store-champions] Servidor en puerto ${PORT}`));
  });
