// Cuentas de clientes y administrador: contraseñas, sesión y rutas /api/cuenta
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import express from 'express';
import { pool } from './db.js';
import { cachedJson, sendCached } from './cache.js';
import { LEGACY_PREFIX, verifyWordPressHash } from './wphash.js';

const scrypt = promisify(crypto.scrypt);
const SESSION_SECRET = process.env.SESSION_SECRET || '';
const IS_PROD = process.env.NODE_ENV === 'production';
const COOKIE = 'sc_session';
const SESSION_DAYS = 30;

export const authConfigured = () => SESSION_SECRET.length >= 32;
/** El dueño es la cuenta de ADMIN_EMAIL: es el único que agrega o quita administradores. */
export const ownerEmail = () => (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const isOwner = (u) => !!u && u.rol === 'admin' && u.email === ownerEmail();

// ---------- Contraseñas (scrypt con sal aleatoria) ----------
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
export async function verifyPassword(password, stored) {
  // Contraseña migrada de WordPress: se valida con el formato original
  if (String(stored || '').startsWith(LEGACY_PREFIX)) {
    return verifyWordPressHash(password, String(stored).slice(LEGACY_PREFIX.length));
  }
  const [alg, saltB64, keyB64] = String(stored || '').split('$');
  if (alg !== 'scrypt' || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, 'base64');
  const key = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length);
  return crypto.timingSafeEqual(key, expected);
}
// Hash de relleno para que un correo inexistente tarde lo mismo que uno real
let dummyHash = null;
const getDummyHash = async () => (dummyHash ??= await hashPassword('no-existe-este-usuario'));

// ---------- Sesión en cookie firmada ----------
const sign = (v) => crypto.createHmac('sha256', SESSION_SECRET).update(v).digest('base64url');

// h = huella del hash de la contraseña: si la contraseña cambia, las sesiones viejas dejan de valer
const passwordStamp = (hash) => sign(`pw:${hash}`).slice(0, 16);

function createToken(user) {
  const payload = Buffer.from(
    JSON.stringify({ u: user.id, h: passwordStamp(user.password_hash), x: Date.now() + SESSION_DAYS * 864e5 })
  ).toString('base64url');
  return `${payload}.${sign(payload)}`;
}
function readToken(token) {
  if (!token || !authConfigured()) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return Number.isInteger(data.u) && Date.now() < data.x ? data : null;
  } catch {
    return null;
  }
}
function getCookie(req, name) {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}
export function setSession(res, user) {
  const value = user ? createToken(user) : '';
  const maxAge = user ? SESSION_DAYS * 86400 : 0;
  const attrs = [`${COOKIE}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (IS_PROD) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  rol: u.rol,
  nombre: u.nombre,
  telefono: u.telefono,
  ciudad: u.ciudad,
  direccion: u.direccion,
  creado_en: u.creado_en,
  dueno: u.rol === 'admin' && u.email === ownerEmail(),
});

async function loadSessionUser(req) {
  const session = readToken(getCookie(req, COOKIE));
  if (!session) return null;
  const [rows] = await pool.query('SELECT * FROM usuarios WHERE id = ?', [session.u]);
  const user = rows[0];
  return user && session.h === passwordStamp(user.password_hash) ? user : null;
}

export async function requireUser(req, res, next) {
  try {
    const user = await loadSessionUser(req);
    if (!user) return res.status(401).json({ error: 'Debes iniciar sesión' });
    req.user = user;
    next();
  } catch (e) {
    next(e);
  }
}
export async function verificarAdmin(req, res, next) {
  try {
    const user = await loadSessionUser(req);
    if (!user || user.rol !== 'admin') {
      return res.status(401).json({ error: 'Debes iniciar sesión como administrador' });
    }
    req.user = user;
    next();
  } catch (e) {
    next(e);
  }
}

// ---------- Límite de intentos: 5 fallos por IP cada 15 min ----------
const fails = new Map();
export function tooManyAttempts(ip) {
  const e = fails.get(ip);
  if (!e) return false;
  if (Date.now() > e.until) {
    fails.delete(ip);
    return false;
  }
  return e.count >= 5;
}
export function registerFail(ip) {
  const e = fails.get(ip);
  if (!e || Date.now() > e.until) fails.set(ip, { count: 1, until: Date.now() + 15 * 60e3 });
  else e.count += 1;
}
export const clearFails = (ip) => fails.delete(ip);

/** Comprueba correo y contraseña. Devuelve el usuario o null. */
export async function checkCredentials(email, password) {
  const [rows] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
  const user = rows[0];
  const ok = await verifyPassword(password, user ? user.password_hash : await getDummyHash());
  if (!user || !ok) return null;
  // Primera vez que entra con la contraseña de WordPress: se re-cifra con scrypt
  if (String(user.password_hash).startsWith(LEGACY_PREFIX)) {
    const nuevo = await hashPassword(password);
    await pool.query('UPDATE usuarios SET password_hash = ? WHERE id = ?', [nuevo, user.id]);
    user.password_hash = nuevo;
  }
  return user;
}

// ---------- Administrador desde variables de entorno ----------
// ADMIN_EMAIL / ADMIN_PASSWORD definen la cuenta de administrador. En cada arranque se crea
// o se actualiza su contraseña, así que para cambiarla basta con editar la variable.
export async function syncAdminFromEnv() {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  if (!email || !password) {
    console.warn('[store-champions] Falta ADMIN_EMAIL o ADMIN_PASSWORD: no se creó el administrador.');
    return;
  }
  const [rows] = await pool.query('SELECT id, rol, password_hash FROM usuarios WHERE email = ?', [email]);
  const current = rows[0];
  if (!current) {
    await pool.query(
      "INSERT INTO usuarios (email, password_hash, rol, nombre) VALUES (?, ?, 'admin', 'Administrador')",
      [email, await hashPassword(password)]
    );
  } else if (current.rol !== 'admin' || !(await verifyPassword(password, current.password_hash))) {
    // Nuevo hash: cierra cualquier sesión anterior de esa cuenta
    await pool.query("UPDATE usuarios SET password_hash = ?, rol = 'admin' WHERE id = ?", [
      await hashPassword(password),
      current.id,
    ]);
  }
  console.log(`[store-champions] Administrador listo: ${email}`);
}

// ---------- Validación ----------
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD = 8;

function profileFields(body) {
  return {
    nombre: str(body?.nombre, 120),
    telefono: str(body?.telefono, 30).replace(/[^\d+ ]/g, ''),
    ciudad: str(body?.ciudad, 80),
    direccion: str(body?.direccion, 255),
  };
}

// ---------- Rutas de clientes ----------
export const cuentaRouter = express.Router();

cuentaRouter.use((req, res, next) => {
  if (!authConfigured()) return res.status(503).json({ error: 'Las cuentas no están configuradas en el servidor' });
  next();
});

cuentaRouter.post('/registro', async (req, res, next) => {
  try {
    if (tooManyAttempts(req.ip)) return res.status(429).json({ error: 'Demasiados intentos. Espera 15 minutos.' });
    const email = str(req.body?.email, 190).toLowerCase();
    const password = String(req.body?.password || '');
    const perfil = profileFields(req.body);
    if (!perfil.nombre) return res.status(400).json({ error: 'Escribe tu nombre' });
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'El correo no es válido' });
    if (password.length < MIN_PASSWORD || password.length > 200) {
      return res.status(400).json({ error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres` });
    }
    const hash = await hashPassword(password);
    try {
      const [r] = await pool.query(
        "INSERT INTO usuarios (email, password_hash, rol, nombre, telefono, ciudad, direccion) VALUES (?, ?, 'cliente', ?, ?, ?, ?)",
        [email, hash, perfil.nombre, perfil.telefono, perfil.ciudad, perfil.direccion]
      );
      setSession(res, { id: r.insertId, password_hash: hash });
      res.status(201).json({ usuario: publicUser({ id: r.insertId, email, rol: 'cliente', ...perfil }) });
    } catch (e) {
      if (e.code === 'ER_DUP_ENTRY') {
        registerFail(req.ip);
        return res.status(409).json({ error: 'Ya existe una cuenta con ese correo. Inicia sesión.' });
      }
      throw e;
    }
  } catch (e) {
    next(e);
  }
});

cuentaRouter.post('/login', async (req, res, next) => {
  try {
    if (tooManyAttempts(req.ip)) return res.status(429).json({ error: 'Demasiados intentos. Espera 15 minutos.' });
    const user = await checkCredentials(str(req.body?.email, 190).toLowerCase(), String(req.body?.password || ''));
    if (!user) {
      registerFail(req.ip);
      return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    }
    clearFails(req.ip);
    setSession(res, user);
    res.json({ usuario: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

cuentaRouter.post('/logout', (_req, res) => {
  setSession(res, null);
  res.json({ ok: true });
});

cuentaRouter.get('/me', requireUser, (req, res) => res.json({ usuario: publicUser(req.user) }));

cuentaRouter.put('/perfil', requireUser, async (req, res, next) => {
  try {
    const p = profileFields(req.body);
    if (!p.nombre) return res.status(400).json({ error: 'Escribe tu nombre' });
    await pool.query('UPDATE usuarios SET nombre = ?, telefono = ?, ciudad = ?, direccion = ? WHERE id = ?', [
      p.nombre, p.telefono, p.ciudad, p.direccion, req.user.id,
    ]);
    res.json({ usuario: publicUser({ ...req.user, ...p }) });
  } catch (e) {
    next(e);
  }
});

cuentaRouter.put('/password', requireUser, async (req, res, next) => {
  try {
    if (isOwner(req.user)) {
      return res.status(400).json({ error: 'La contraseña del dueño de la tienda se cambia en la variable ADMIN_PASSWORD de Hostinger' });
    }
    const actual = String(req.body?.actual || '');
    const nueva = String(req.body?.nueva || '');
    if (!(await verifyPassword(actual, req.user.password_hash))) {
      return res.status(400).json({ error: 'La contraseña actual no es correcta' });
    }
    if (nueva.length < MIN_PASSWORD || nueva.length > 200) {
      return res.status(400).json({ error: `La nueva contraseña debe tener al menos ${MIN_PASSWORD} caracteres` });
    }
    const hash = await hashPassword(nueva);
    await pool.query('UPDATE usuarios SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
    setSession(res, { id: req.user.id, password_hash: hash }); // renueva la sesión actual
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

// Pedidos del cliente
cuentaRouter.get('/pedidos', requireUser, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT datos FROM pedidos WHERE usuario_id = ? ORDER BY creado_en DESC LIMIT 100',
      [req.user.id]
    );
    res.json({ pedidos: rows.map((r) => JSON.parse(r.datos)) });
  } catch (e) {
    next(e);
  }
});

const int = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : 0);

/** Limpia un pedido que llega del navegador (con o sin cuenta). Devuelve null si no es válido. */
function buildPedido(o = {}) {
  const id = str(o.id, 40);
  const items = Array.isArray(o.items) ? o.items.slice(0, 50) : [];
  if (!/^[A-Z0-9-]{4,40}$/i.test(id) || !items.length) return null;
  return {
    id,
    createdAt: new Date().toISOString(),
    customerName: str(o.customerName, 120),
    document: str(o.document, 20).replace(/[^\dA-Za-z]/g, '') || undefined,
    phone: str(o.phone, 30),
    city: str(o.city, 120),
    department: str(o.department, 60) || undefined,
    address: str(o.address, 255),
    paymentMethod: str(o.paymentMethod, 40),
    courier: str(o.courier, 60),
    items: items.map((i) => ({
      productId: str(i?.productId, 80),
      name: str(i?.name, 200),
      size: str(i?.size, 10),
      color: str(i?.color, 40) || undefined,
      quantity: Math.min(int(i?.quantity), 99),
      unitPrice: int(i?.unitPrice),
      image: /^(https:\/\/|\/)[^\s"'<>]{1,500}$/.test(str(i?.image, 500)) ? str(i?.image, 500) : undefined,
      brand: str(i?.brand, 80) || undefined,
      sku: str(i?.sku, 60) || undefined,
    })),
    subtotal: int(o.subtotal),
    shippingCost: int(o.shippingCost),
    codFee: int(o.codFee) || undefined,
    boldFee: int(o.boldFee) || undefined,
    deposit: int(o.deposit) || undefined,
    balance: o.paymentMethod === 'Separado' ? int(o.balance) : undefined,
    reservedUntil: /^\d{4}-\d{2}-\d{2}/.test(str(o.reservedUntil, 30)) ? str(o.reservedUntil, 30) : undefined,
    paidTo: str(o.paidTo, 80) || undefined,
    paymentStatus: o.paymentMethod === 'Bold' ? 'PENDIENTE' : undefined,
    receiptUrl: /^https:\/\/[^\s"'<>]{8,300}$/.test(str(o.receiptUrl, 300)) ? str(o.receiptUrl, 300) : undefined,
    total: int(o.total),
    statusStep: 0,
    estimatedDelivery: str(o.estimatedDelivery, 60),
  }
}

async function guardarPedido(pedido, usuarioId) {
  if (usuarioId) {
    await pool.query('INSERT IGNORE INTO pedidos (codigo, usuario_id, datos, total) VALUES (?, ?, ?, ?)', [
      pedido.id, usuarioId, JSON.stringify(pedido), pedido.total,
    ]);
  } else {
    // Sin cuenta: se evita duplicar si el navegador reintenta el mismo pedido
    const [ya] = await pool.query('SELECT id FROM pedidos WHERE codigo = ? AND usuario_id IS NULL LIMIT 1', [pedido.id]);
    if (ya?.[0]) return;
    await pool.query('INSERT INTO pedidos (codigo, usuario_id, datos, total) VALUES (?, NULL, ?, ?)', [
      pedido.id, JSON.stringify(pedido), pedido.total,
    ]);
  }
}

cuentaRouter.post('/pedidos', requireUser, async (req, res, next) => {
  try {
    const pedido = buildPedido(req.body || {});
    if (!pedido) return res.status(400).json({ error: 'Pedido no válido' });
    await guardarPedido(pedido, req.user.id);
    // Guarda los datos de envío en el perfil para el próximo pedido
    await pool.query(
      "UPDATE usuarios SET telefono = IF(telefono = '', ?, telefono), ciudad = ?, direccion = ? WHERE id = ?",
      [pedido.phone, pedido.city, pedido.address, req.user.id]
    );
    res.status(201).json({ pedido });
  } catch (e) {
    next(e);
  }
});

// ---------- Pedidos de clientes sin cuenta ----------
// Todos los pedidos llegan al panel, aunque el cliente no haya iniciado sesión.
export const pedidosRouter = express.Router();
const pedidosPorIp = new Map();
pedidosRouter.post('/', async (req, res, next) => {
  try {
    const user = await loadSessionUser(req).catch(() => null);
    const pedido = buildPedido(req.body || {});
    if (!pedido) return res.status(400).json({ error: 'Pedido no válido' });
    if (!pedido.customerName || !pedido.phone) return res.status(400).json({ error: 'Faltan el nombre o el teléfono' });
    if (!user) {
      const ahora = Date.now();
      const recientes = (pedidosPorIp.get(req.ip) || []).filter((t) => ahora - t < 3600_000);
      if (recientes.length >= 20) return res.status(429).json({ error: 'Demasiados pedidos seguidos. Escríbenos por WhatsApp.' });
      recientes.push(ahora);
      pedidosPorIp.set(req.ip, recientes);
      if (pedidosPorIp.size > 5000) pedidosPorIp.clear();
    }
    await guardarPedido(pedido, user?.id ?? null);
    res.status(201).json({ pedido });
  } catch (e) {
    next(e);
  }
});

// ---------- Rutas de administrador ----------
export const adminAuthRouter = express.Router();

adminAuthRouter.post('/login', async (req, res, next) => {
  try {
    if (!authConfigured()) return res.status(503).json({ error: 'El panel no está configurado en el servidor' });
    if (tooManyAttempts(req.ip)) return res.status(429).json({ error: 'Demasiados intentos. Espera 15 minutos.' });
    const user = await checkCredentials(str(req.body?.email, 190).toLowerCase(), String(req.body?.password || ''));
    if (!user || user.rol !== 'admin') {
      registerFail(req.ip);
      return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
    }
    clearFails(req.ip);
    setSession(res, user);
    res.json({ ok: true, email: user.email });
  } catch (e) {
    next(e);
  }
});
adminAuthRouter.post('/logout', (_req, res) => {
  setSession(res, null);
  res.json({ ok: true });
});
adminAuthRouter.get('/me', verificarAdmin, (req, res) =>
  res.json({ ok: true, email: req.user.email, nombre: req.user.nombre, dueno: isOwner(req.user) })
);

// ---------- Equipo (varios administradores) ----------
const equipoRow = (u) => ({
  id: u.id,
  email: u.email,
  nombre: u.nombre,
  telefono: u.telefono,
  dueno: u.email === ownerEmail(),
  creado_en: u.creado_en,
});

adminAuthRouter.get('/equipo', verificarAdmin, async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT id, email, nombre, telefono, creado_en FROM usuarios WHERE rol = 'admin' ORDER BY id ASC");
    res.json({ equipo: rows.map(equipoRow) });
  } catch (e) {
    next(e);
  }
});

function soloDueno(req, res, next) {
  if (!isOwner(req.user)) return res.status(403).json({ error: 'Solo el dueño de la tienda puede cambiar el equipo' });
  next();
}

/**
 * Agrega un administrador. Si el correo ya tiene cuenta (p. ej. de cliente), se le da acceso de
 * administrador; la contraseña solo se cambia si se escribe una.
 */
adminAuthRouter.post('/equipo', verificarAdmin, soloDueno, async (req, res, next) => {
  try {
    const email = str(req.body?.email, 190).toLowerCase();
    const nombre = str(req.body?.nombre, 120);
    const password = String(req.body?.password || '');
    if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'El correo no es válido' });
    if (password && (password.length < MIN_PASSWORD || password.length > 200)) {
      return res.status(400).json({ error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres` });
    }
    const [rows] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
    const u = rows[0];
    if (u?.rol === 'admin') return res.status(409).json({ error: 'Ese correo ya es administrador' });
    if (u) {
      const hash = password ? await hashPassword(password) : u.password_hash;
      await pool.query("UPDATE usuarios SET rol = 'admin', nombre = ?, password_hash = ? WHERE id = ?", [nombre || u.nombre, hash, u.id]);
      return res.json({ ok: true, admin: equipoRow({ ...u, nombre: nombre || u.nombre }), existia: true });
    }
    if (!password) return res.status(400).json({ error: 'Escribe una contraseña para la cuenta nueva' });
    const [r] = await pool.query(
      "INSERT INTO usuarios (email, password_hash, rol, nombre) VALUES (?, ?, 'admin', ?)",
      [email, await hashPassword(password), nombre]
    );
    res.status(201).json({ ok: true, admin: equipoRow({ id: r.insertId, email, nombre, telefono: '', creado_en: new Date().toISOString() }), existia: false });
  } catch (e) {
    next(e);
  }
});

/** El dueño le pone una contraseña nueva a otro administrador (si la olvidó o no puede entrar). */
adminAuthRouter.put('/equipo/:id/password', verificarAdmin, soloDueno, async (req, res, next) => {
  try {
    const password = String(req.body?.password || '');
    if (password.length < MIN_PASSWORD || password.length > 200) {
      return res.status(400).json({ error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres` });
    }
    const [rows] = await pool.query('SELECT id, email, rol FROM usuarios WHERE id = ?', [Number(req.params.id)]);
    const u = rows[0];
    if (!u || u.rol !== 'admin') return res.status(404).json({ error: 'No es administrador' });
    if (u.email === ownerEmail()) return res.status(400).json({ error: 'La contraseña del dueño se cambia en Hostinger (ADMIN_PASSWORD)' });
    // El sello de la contraseña va en la sesión: las sesiones abiertas con la clave anterior se cierran solas
    await pool.query('UPDATE usuarios SET password_hash = ? WHERE id = ?', [await hashPassword(password), u.id]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

/** Quita el acceso de administrador (la cuenta queda como cliente; no se borra nada). */
adminAuthRouter.delete('/equipo/:id', verificarAdmin, soloDueno, async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, email, rol FROM usuarios WHERE id = ?', [Number(req.params.id)]);
    const u = rows[0];
    if (!u || u.rol !== 'admin') return res.status(404).json({ error: 'No es administrador' });
    if (u.email === ownerEmail()) return res.status(400).json({ error: 'La cuenta del dueño no se puede quitar' });
    // verificarAdmin lee el rol en cada petición: pierde el acceso al panel al instante
    await pool.query("UPDATE usuarios SET rol = 'cliente' WHERE id = ?", [u.id]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

adminAuthRouter.get('/clientes', verificarAdmin, async (req, res, next) => {
  try {
    const entry = await cachedJson('panel', 'clientes', async () => {
      const [rows] = await pool.query(`
        SELECT u.id, u.email, u.rol, u.nombre, u.telefono, u.ciudad, u.direccion, u.creado_en,
               LEFT(u.password_hash, 3) AS pw,
               COUNT(p.id) AS pedidos, COALESCE(SUM(p.total), 0) AS total_comprado
        FROM usuarios u LEFT JOIN pedidos p ON p.usuario_id = u.id
        GROUP BY u.id ORDER BY u.creado_en DESC LIMIT 1000
      `);
      return {
        clientes: rows.map((r) => ({
          ...publicUser(r),
          creado_en: r.creado_en,
          // 'wp:' = migrado de WordPress y aún no entra; '!si' = migrado sin contraseña
          cuenta: r.pw === 'wp:' ? 'migrado' : String(r.pw).startsWith('!') ? 'sin_clave' : 'activa',
          pedidos: Number(r.pedidos),
          total_comprado: Number(r.total_comprado),
        })),
      };
    });
    sendCached(req, res, entry, 'private, no-cache');
  } catch (e) {
    next(e);
  }
});

// ---------- Pedidos (administrador) ----------
// Los cancelados (statusStep 4) no cuentan en las ventas
const NO_CANCELADO = "COALESCE(JSON_EXTRACT(datos, '$.statusStep'), 0) <> 4";
const pedidoRow = (r) => {
  const datos = JSON.parse(r.datos);
  return {
    ...datos,
    pedidoId: r.id,
    creadoEn: r.creado_en,
    cliente: r.usuario_id
      ? { id: r.usuario_id, nombre: r.nombre, email: r.email, telefono: r.telefono }
      : { id: null, nombre: datos.customerName || 'Cliente', email: '', telefono: datos.phone || '', invitado: true },
  };
};

adminAuthRouter.get('/pedidos', verificarAdmin, async (req, res, next) => {
  try {
    // Se lee la base de datos solo cuando entra un pedido o cambia un estado; si nada cambió, responde 304
    const entry = await cachedJson('pedidos', 'admin', async () => {
      const [rows] = await pool.query(`
        SELECT p.id, p.usuario_id, p.datos, p.creado_en, u.nombre, u.email, u.telefono
        FROM pedidos p LEFT JOIN usuarios u ON u.id = p.usuario_id
        ORDER BY p.creado_en DESC LIMIT 500
      `);
      return { pedidos: rows.map(pedidoRow) };
    });
    sendCached(req, res, entry, 'private, no-cache');
  } catch (e) {
    next(e);
  }
});

adminAuthRouter.put('/pedidos/:id/estado', verificarAdmin, async (req, res, next) => {
  try {
    const step = Number(req.body?.statusStep);
    if (!Number.isInteger(step) || step < 0 || step > 4) { // 4 = cancelado
      return res.status(400).json({ error: 'Estado no válido' });
    }
    const [rows] = await pool.query('SELECT id, datos FROM pedidos WHERE id = ?', [Number(req.params.id)]);
    if (!rows[0]) return res.status(404).json({ error: 'Pedido no encontrado' });
    const datos = { ...JSON.parse(rows[0].datos), statusStep: step };
    await pool.query('UPDATE pedidos SET datos = ? WHERE id = ?', [JSON.stringify(datos), rows[0].id]);
    res.json({ ok: true, statusStep: step });
  } catch (e) {
    next(e);
  }
});

// Eliminar un pedido: solo si antes se canceló (así no se borra uno activo por error)
adminAuthRouter.delete('/pedidos/:id', verificarAdmin, async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT id, datos FROM pedidos WHERE id = ?', [Number(req.params.id)]);
    if (!rows[0]) return res.status(404).json({ error: 'Pedido no encontrado' });
    if (JSON.parse(rows[0].datos).statusStep !== 4) {
      return res.status(409).json({ error: 'Primero cancela el pedido; solo los cancelados se pueden eliminar' });
    }
    await pool.query('DELETE FROM pedidos WHERE id = ?', [rows[0].id]);
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

// Resumen para la pantalla de inicio del panel
adminAuthRouter.get('/resumen', verificarAdmin, async (req, res, next) => {
  try {
    // Totales del panel: se recalculan cuando algo cambia o cada 10 minutos (por los "últimos 30 días")
    const entry = await cachedJson('panel', 'resumen', async () => {
      const [[prod]] = await pool.query(
        'SELECT COUNT(*) AS total, COALESCE(SUM(activo), 0) AS activos FROM productos'
      );
      const [[cli]] = await pool.query("SELECT COUNT(*) AS total FROM usuarios WHERE rol = 'cliente'");
      const [[ped]] = await pool.query(
        `SELECT COUNT(*) AS total, COALESCE(SUM(total), 0) AS ventas FROM pedidos WHERE ${NO_CANCELADO}`
      );
      const [[mes]] = await pool.query(
        `SELECT COUNT(*) AS total, COALESCE(SUM(total), 0) AS ventas FROM pedidos WHERE creado_en >= DATE_SUB(NOW(), INTERVAL 30 DAY) AND ${NO_CANCELADO}`
      );
      return {
        productos: { total: Number(prod.total), activos: Number(prod.activos) },
        clientes: Number(cli.total),
        pedidos: { total: Number(ped.total), ventas: Number(ped.ventas) },
        ultimos30: { pedidos: Number(mes.total), ventas: Number(mes.ventas) },
      };
    }, 10 * 60 * 1000);
    sendCached(req, res, entry, 'private, no-cache');
  } catch (e) {
    next(e);
  }
});
