import crypto from 'node:crypto';
// Store Champions — servidor de producción (Hostinger, Node 18+)
// Sirve la tienda compilada (dist/), la API de productos (MySQL),
// el login del panel /admin y la subida de imágenes a img.linnk.pro.
import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { seoRoutes } from './seo.js';
import compression from 'compression';
import express from 'express';
import multer from 'multer';
import { pool, initDb, rowToProduct } from './db.js';
import { uploadToImgHost, ImageHostError } from './imagehost.js';
import { optimizeImage } from './imageopt.js';
import { cleanProduct, num } from './products.js';
import { cachedJson, invalidate, sendCached } from './cache.js';
import { boldRouter } from './bold.js';
import { wooRouter } from './woo.js';
import { adminAuthRouter, authConfigured, cuentaRouter, syncAdminFromEnv, verificarAdmin, pedidosRouter } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || process.env.API_PORT || 3000);


if (!authConfigured()) {
  console.warn('[store-champions] Falta SESSION_SECRET (mín. 32 caracteres): cuentas y panel /admin bloqueados.');
}

const app = express();
// Comprime HTML, JS, CSS y JSON (≈ 4 veces menos datos; las fotos no se tocan)
app.use(compression({ threshold: 1024 }));
app.set('trust proxy', 1);
app.disable('x-powered-by');
// La importación de WooCommerce lleva su propio límite (lotes grandes con descripciones)
// Caché: cualquier escritura invalida lo que pudo cambiar (antes y después de responder)
const SIN_CAMBIOS = /^\/api\/(?:subir-imagen|comprobante|bold\/|admin\/(?:login|logout)|cuenta\/(?:logout|password))/;
function invalidar(req) {
  const u = req.originalUrl;
  if (SIN_CAMBIOS.test(u)) return; // entrar, salir o subir fotos no cambia datos del panel ni del catálogo
  const grupos = ['panel'];
  if (u.startsWith('/api/admin/productos') || u.startsWith('/api/importar') || u.startsWith('/api/admin/ajustes')) grupos.push('productos');
  if (u.startsWith('/api/admin/pedidos') || u.startsWith('/api/cuenta/pedidos') || u.startsWith('/api/pedidos')) grupos.push('pedidos');
  invalidate(...grupos);
}
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    invalidar(req);
    res.on('finish', () => invalidar(req));
  }
  next();
});

app.use('/api/importar/woocommerce', wooRouter);
app.use(express.json({ limit: '2mb' }));

// ---------- Cuentas de clientes y administrador ----------
app.use('/api/cuenta', cuentaRouter);
app.use('/api/admin', adminAuthRouter);

// ---------- Pagos con Bold ----------
app.use('/api/bold', boldRouter(() => activeProducts()));
app.use('/api/pedidos', pedidosRouter);

// ---------- Productos ----------
const activeFlag = (v) => (v === false || v === 0 || v === '0' ? 0 : 1);

// ---------- Catálogo (con caché en memoria: la base de datos solo se lee cuando algo cambió) ----------
// Para la tienda no hacen falta los datos internos de la migración ni los de cada variación
// Precio tachado: en la tienda cada producto muestra como "precio antes" su precio + PRECIO_TACHADO_EXTRA,
// y se cobra el precio guardado. No cambia la base de datos: con 0 (variable de entorno) vuelve a como estaba.
// Si el producto ya tenía un precio antes mayor (descuento real), se conserva ese.
const PRECIO_TACHADO_EXTRA = (() => {
  const v = Number(process.env.PRECIO_TACHADO_EXTRA ?? 60000);
  return Number.isFinite(v) && v >= 0 ? Math.round(v) : 60000;
})();
const tachado = (price, original) => {
  if (!PRECIO_TACHADO_EXTRA || !(price > 0)) return original;
  return Math.max(Number(original) || 0, price + PRECIO_TACHADO_EXTRA);
};

function forStore(p) {
  const { source, ...rest } = p;
  if (rest.variants) {
    rest.variants = rest.variants.map(({ size, color, price, originalPrice, stock, available, image }) => ({
      size, color, price, originalPrice: tachado(price, originalPrice), stock, available, image,
    }));
  }
  if (PRECIO_TACHADO_EXTRA && rest.price > 0) {
    rest.originalPrice = tachado(rest.price, rest.originalPrice);
    rest.discountPercent = Math.round((1 - rest.price / rest.originalPrice) * 100);
  }
  return rest;
}
// En la lista van solo los datos de las tarjetas y los filtros; el resto se pide al abrir el producto
const DETAIL_ONLY = ['description', 'highlights', 'attributes', 'gallery', 'shipping'];
function forList(p) {
  const out = forStore(p);
  for (const k of DETAIL_ONLY) delete out[k];
  // Las variaciones (lo que más pesa) llegan con la ficha; la tarjeta solo necesita saber si hay rango de precios
  if (out.variants) {
    if (new Set(out.variants.map((v) => v.price)).size > 1) out.priceRange = true;
    delete out.variants;
  }
  return out;
}

async function activeProducts() {
  const entry = await cachedJson('productos', 'activos-objeto', async () => {
    const [rows] = await pool.query('SELECT * FROM productos WHERE activo = 1 ORDER BY orden ASC, creado_en DESC');
    return rows.map((r) => forStore(rowToProduct(r)));
  });
  return (entry.parsed ??= JSON.parse(entry.body));
}

// Ofertas: primero las que tienen posición (arrastradas en el panel), luego el resto en su orden de siempre
const porOfertaOrden = (a, b) => (a.ofertaOrden ?? 1e9) - (b.ofertaOrden ?? 1e9);
const porNuevoOrden = (a, b) => (a.nuevoOrden ?? 1e9) - (b.nuevoOrden ?? 1e9);

/** Los mismos 28 productos que muestra la portada: 8 nuevos, 8 en oferta y 12 del catálogo. */
function homePicks(list) {
  const ok = list.filter((p) => p.inStock !== false);
  const nuevos = ok.filter((p) => p.isNewArrival).sort(porNuevoOrden).slice(0, 8);
  const ofertas = ok.filter((p) => p.isFlashDeal).sort(porOfertaOrden).slice(0, 8);
  const resto = ok.filter((p) => !p.isNewArrival && !p.isFlashDeal).slice(0, 12);
  const ids = new Set();
  return [...nuevos, ...ofertas, ...resto].filter((p) => !ids.has(p.id) && ids.add(p.id));
}

const PUBLIC_CACHE = 'public, max-age=30, stale-while-revalidate=300';

// Pública: ?vista=inicio → solo lo que necesita la portada; sin vista → catálogo completo (datos de tarjeta)
app.get('/api/productos', async (req, res) => {
  try {
    const inicio = req.query.vista === 'inicio';
    const entry = await cachedJson('productos', inicio ? 'inicio' : 'lista', async () => {
      const list = await activeProducts();
      return inicio
        ? { productos: homePicks(list).map(forList), total: list.length, parcial: true }
        : { productos: list.map(forList), total: list.length };
    });
    sendCached(req, res, entry, PUBLIC_CACHE);
  } catch (e) {
    console.error('[GET /api/productos]', e.message);
    res.status(500).json({ error: 'No se pudieron cargar los productos' });
  }
});

// ---------- Ajustes de la tienda (foto principal de la portada) ----------
// Se guardan en la tabla "ajustes"; se leen con la caché de productos (cambian junto con la portada)
// heroImagen: foto principal · resenas: capturas de reseñas de clientes (lista de URLs, en orden)
const AJUSTES_PERMITIDOS = ['heroImagen', 'resenas'];
async function leerAjustesPlano() {
  const entry = await cachedJson('productos', 'ajustes', async () => {
    try {
      const [rows] = await pool.query('SELECT clave, valor FROM ajustes');
      return Object.fromEntries(rows.map((r) => [r.clave, JSON.parse(r.valor)]));
    } catch {
      return {};
    }
  });
  return JSON.parse(entry.body);
}
app.get('/api/admin/ajustes', verificarAdmin, async (_req, res) => {
  res.set('Cache-Control', 'no-store').json(await leerAjustesPlano());
});
app.put('/api/admin/ajustes', verificarAdmin, async (req, res) => {
  try {
    const foto = (v) => typeof v === 'string' && /^(https:\/\/|\/assets\/)[^\s"'<>]{4,600}$/.test(v);
    for (const clave of AJUSTES_PERMITIDOS) {
      if (!(clave in (req.body || {}))) continue;
      let v = req.body[clave];
      if (clave === 'resenas' && Array.isArray(v)) v = v.length ? v : null; // lista vacía = sin reseñas
      if (v === null || v === '') {
        await pool.query('DELETE FROM ajustes WHERE clave = ?', [clave]);
        continue;
      }
      const ok = clave === 'resenas' ? Array.isArray(v) && v.length <= 60 && v.every(foto) : foto(v);
      if (!ok) return res.status(400).json({ error: 'La foto no es válida' });
      await pool.query(
        'INSERT INTO ajustes (clave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor = VALUES(valor)',
        [clave, JSON.stringify(v)]
      );
    }
    invalidate('productos');
    res.json(await leerAjustesPlano());
  } catch (e) {
    console.error('[PUT /api/admin/ajustes]', e.message);
    res.status(500).json({ error: 'No se pudo guardar' });
  }
});

// Pública: un producto completo (descripción, destacados, atributos, galería, variaciones)
app.get('/api/productos/:id', async (req, res) => {
  try {
    const id = String(req.params.id).slice(0, 80);
    const p = (await activeProducts()).find((x) => x.id === id);
    if (!p) return res.status(404).json({ error: 'Producto no encontrado' });
    const entry = await cachedJson('productos', `detalle:${id}`, () => ({ producto: p }));
    sendCached(req, res, entry, PUBLIC_CACHE);
  } catch (e) {
    console.error('[GET /api/productos/:id]', e.message);
    res.status(500).json({ error: 'No se pudo cargar el producto' });
  }
});

// Admin: todos los productos (incluye ocultos). El navegador revalida con ETag: si no cambió, 304 sin datos
app.get('/api/admin/productos', verificarAdmin, async (req, res) => {
  try {
    const entry = await cachedJson('productos', 'admin', async () => {
      const [rows] = await pool.query('SELECT * FROM productos ORDER BY orden ASC, creado_en DESC');
      return { productos: rows.map((r) => ({ ...rowToProduct(r), activo: !!r.activo, orden: r.orden })) };
    });
    sendCached(req, res, entry, 'private, no-cache');
  } catch (e) {
    console.error('[GET /api/admin/productos]', e.message);
    res.status(500).json({ error: 'No se pudieron cargar los productos' });
  }
});

app.post('/api/admin/productos', verificarAdmin, async (req, res) => {
  const { product, error } = cleanProduct(req.body);
  if (error) return res.status(400).json({ error });
  try {
    // Dos productos pueden llamarse igual (ej. mismo modelo en otro color): el identificador
    // sale del nombre, así que si ya existe se le agrega -2, -3… en vez de rechazarlo.
    const base = product.id;
    for (let n = 2; ; n++) {
      try {
        await pool.query(
          'INSERT INTO productos (id, datos, activo, orden) VALUES (?, ?, ?, ?)',
          [product.id, JSON.stringify(product), activeFlag(req.body?.activo), num(req.body?.orden) ?? 0]
        );
        break;
      } catch (e) {
        if (e.code !== 'ER_DUP_ENTRY' || n > 200) throw e;
        product.id = `${base.slice(0, 76)}-${n}`;
      }
    }
    res.status(201).json({ producto: product });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe un producto con ese identificador' });
    }
    console.error('[POST /api/admin/productos]', e.message);
    res.status(500).json({ error: 'No se pudo guardar el producto' });
  }
});

// Imagen de producto o comprobante servida desde este dominio (para armar la imagen imprimible del pedido:
// el navegador solo deja exportar el dibujo si las fotos vienen del mismo sitio). Solo administradores
// y solo desde el servidor de imágenes de la tienda.
const IMG_HOSTS = (() => {
  const hosts = new Set(['img.linnk.pro']);
  try {
    if (process.env.IMG_UPLOAD_URL) hosts.add(new URL(process.env.IMG_UPLOAD_URL).hostname);
  } catch {
    /* URL mal escrita: se queda img.linnk.pro */
  }
  return hosts;
})();
app.get('/api/admin/imagen', verificarAdmin, async (req, res) => {
  let url;
  try {
    url = new URL(String(req.query.url || ''));
  } catch {
    return res.status(400).end();
  }
  if (url.protocol !== 'https:' || !IMG_HOSTS.has(url.hostname)) return res.status(400).end();
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    const type = r.headers.get('content-type') || '';
    if (!r.ok || !type.startsWith('image/')) return res.status(502).end();
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 15 * 1024 * 1024) return res.status(413).end();
    res.set('Content-Type', type).set('Cache-Control', 'private, max-age=86400').send(buf);
  } catch {
    res.status(502).end();
  }
});

// Orden de las secciones de la portada: recibe los ids en el orden nuevo (arrastrados en el panel)
//   ofertas → "Ofertas activas" (isFlashDeal / ofertaOrden)   nuevos → "Modelos nuevos" (isNewArrival / nuevoOrden)
const SECCIONES_ORDEN = {
  ofertas: { marca: 'isFlashDeal', campo: 'ofertaOrden' },
  nuevos: { marca: 'isNewArrival', campo: 'nuevoOrden' },
};
app.post(['/api/admin/productos/ofertas-orden', '/api/admin/productos/orden/:seccion'], verificarAdmin, async (req, res) => {
  const sec = SECCIONES_ORDEN[req.params.seccion || 'ofertas'];
  if (!sec) return res.status(404).json({ error: 'Sección desconocida' });
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.slice(0, 500).map((x) => String(x).slice(0, 80)) : [];
  if (!ids.length) return res.status(400).json({ error: 'No llegó el orden' });
  try {
    const [rows] = await pool.query('SELECT id, datos FROM productos WHERE id IN (?)', [ids]);
    const byId = new Map(rows.map((r) => [r.id, r]));
    let cambiados = 0;
    for (const [i, id] of ids.entries()) {
      const row = byId.get(id);
      if (!row) continue;
      const datos = JSON.parse(row.datos || '{}');
      if (!datos[sec.marca] || datos[sec.campo] === i) continue;
      datos[sec.campo] = i;
      await pool.query('UPDATE productos SET datos = ? WHERE id = ?', [JSON.stringify(datos), id]);
      cambiados++;
    }
    res.json({ ok: true, cambiados });
  } catch (e) {
    console.error('[POST orden de sección]', e.message);
    res.status(500).json({ error: 'No se pudo guardar el orden' });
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
  limits: { fileSize: 20 * 1024 * 1024, files: 10 }, // se comprimen antes de enviarlas
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.has(file.mimetype)) cb(null, true);
    else cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'imagen'));
  },
});

// ---------- Comprobantes de pago (transferencia) ----------
// Cualquier cliente puede subir el suyo al hacer el pedido; se limita por IP para evitar abusos.
// El archivo se guarda con un nombre aleatorio (no se puede adivinar) y sin metadatos.
const comprobantesPorIp = new Map(); // ip → [marcas de tiempo]
const COMPROBANTES_POR_HORA = 8;
function limiteComprobantes(req, res, next) {
  const ip = req.ip || 'x';
  const ahora = Date.now();
  const recientes = (comprobantesPorIp.get(ip) || []).filter((t) => ahora - t < 3600_000);
  if (recientes.length >= COMPROBANTES_POR_HORA) {
    return res.status(429).json({ error: 'Subiste muchos comprobantes seguidos. Intenta en un rato o envíalo por WhatsApp.' });
  }
  recientes.push(ahora);
  comprobantesPorIp.set(ip, recientes);
  if (comprobantesPorIp.size > 5000) comprobantesPorIp.clear();
  next();
}

app.post('/api/comprobante', limiteComprobantes, (req, res) => {
  upload.single('comprobante')(req, res, async (err) => {
    if (err) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'El comprobante pesa más de 20 MB.'
          : 'Sube una foto o captura de pantalla (JPG, PNG o WebP).';
      return res.status(400).json({ error: msg });
    }
    if (!req.file) return res.status(400).json({ error: 'No llegó el comprobante' });
    try {
      const nombre = `comprobante-${crypto.randomBytes(9).toString('hex')}`;
      // 2000 px: el texto del comprobante debe seguir siendo legible
      const o = await optimizeImage(req.file, { nombre, maxSide: 2000 });
      if (o.despues > 8 * 1024 * 1024) return res.status(400).json({ error: 'El comprobante es demasiado pesado. Sube una captura de pantalla.' });
      const [url] = await uploadToImgHost([o]);
      res.json({ ok: true, url });
    } catch (e) {
      console.error('[POST /api/comprobante]', e.message);
      res.status(e instanceof ImageHostError ? e.status || 502 : 500).json({ error: 'No se pudo subir el comprobante. Intenta de nuevo o envíalo por WhatsApp.' });
    }
  });
});

function uploadImages(req, res, next) {
  upload.array('imagen', 10)(req, res, (err) => {
    if (!err) return next();
    const messages = {
      LIMIT_FILE_SIZE: 'Cada imagen debe pesar máximo 20 MB',
      LIMIT_FILE_COUNT: 'Máximo 10 imágenes por subida',
      LIMIT_UNEXPECTED_FILE: 'Solo se permiten imágenes JPG, PNG, WEBP, GIF o AVIF',
    };
    res.status(400).json({ error: messages[err.code] || 'Archivo no válido' });
  });
}

app.post('/api/subir-imagen', verificarAdmin, uploadImages, async (req, res) => {
  if (!req.files?.length) return res.status(400).json({ error: 'No llegó ninguna imagen' });
  try {
    // Nombre del producto (lo envía el editor) para nombrar las fotos: mejor SEO de imágenes
    const nombre = typeof req.body?.nombre === 'string' ? req.body.nombre.slice(0, 200) : '';
    const desde = Math.max(0, Number(req.body?.desde) || 0);
    const optimizadas = [];
    for (const [i, f] of req.files.entries()) {
      const o = await optimizeImage(f, { nombre, indice: desde + i + 1 });
      if (!o.optimizada && o.despues > 8 * 1024 * 1024) {
        return res.status(400).json({ error: `"${f.originalname}" no se pudo optimizar y pesa más de 8 MB. Prueba con una foto JPG o PNG.` });
      }
      optimizadas.push(o);
    }
    const urls = await uploadToImgHost(optimizadas);
    const antes = optimizadas.reduce((n, f) => n + f.antes, 0);
    const despues = optimizadas.reduce((n, f) => n + f.despues, 0);
    res.json({ ok: true, url: urls[0], urls, peso: { antes, despues } });
  } catch (e) {
    console.error('[subir-imagen]', e.message);
    res.status(e instanceof ImageHostError ? e.status : 500).json({ error: e instanceof ImageHostError ? e.message : 'Fallo al subir la imagen' });
  }
});

// Rutas /api desconocidas → JSON 404
app.use('/api', (_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// ---------- Tienda compilada (SPA) ----------
if (fs.existsSync(DIST)) {
  app.use(
    express.static(DIST, {
      index: false,
      maxAge: '7d',
      // El JS y CSS compilados llevan huella en el nombre (index-AbC123xy.js): se guardan un año sin preguntar
      setHeaders: (res, file) => {
        if (/[\\/]assets[\\/][^\\/]+-[\w-]{8}\.(?:js|css)$/.test(file)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    })
  );
  seoRoutes(app, { distDir: DIST, activeProducts, leerAjustes: leerAjustesPlano });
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
  .then(syncAdminFromEnv)
  .then(() => console.log('[store-champions] Base de datos lista'))
  .catch((e) => console.error('[store-champions] No se pudo preparar la base de datos:', e.message))
  .finally(() => {
    app.listen(PORT, () => console.log(`[store-champions] Servidor en puerto ${PORT}`));
  });
