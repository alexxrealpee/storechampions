// Caché en memoria para respuestas JSON que se leen mucho y cambian poco (catálogo, pedidos del panel…).
//
// - Cada grupo ("productos", "pedidos", "panel") tiene un número de versión. Escribir algo sube la versión
//   y la próxima lectura vuelve a consultar la base de datos; mientras tanto se responde desde memoria.
// - La versión también se guarda en MySQL (tabla cache_versiones). Si el hosting arranca varios procesos
//   de Node, cada uno comprueba esa versión como mucho cada CHECK_MS con una consulta mínima, así ninguno
//   se queda con datos viejos.
// - Cada respuesta lleva ETag: si el navegador ya tiene esa versión, recibe un 304 sin cuerpo.
import crypto from 'node:crypto';
import { pool } from './db.js';

const CHECK_MS = 5000;
const local = new Map(); // grupo → versión conocida por este proceso
const store = new Map(); // `${grupo}:${clave}` → { version, body, etag, creado }
const checked = new Map(); // grupo → último momento en que se comparó con la base de datos
const remoteSeen = new Map(); // grupo → última versión vista en la base de datos
let tableReady = null;

function ensureTable() {
  tableReady ??= pool
    .query(
      `CREATE TABLE IF NOT EXISTS cache_versiones (
         grupo VARCHAR(40) PRIMARY KEY,
         version BIGINT NOT NULL DEFAULT 0
       ) ENGINE=InnoDB`,
    )
    .catch((e) => {
      tableReady = null;
      throw e;
    });
  return tableReady;
}

const version = (grupo) => local.get(grupo) ?? 0;

function dropGroup(grupo) {
  for (const k of store.keys()) if (k.startsWith(`${grupo}:`)) store.delete(k);
}

/** Marca grupos como cambiados (en este proceso y en la base de datos para los demás). */
export function invalidate(...grupos) {
  for (const g of grupos) {
    local.set(g, version(g) + 1);
    dropGroup(g);
    ensureTable()
      .then(() =>
        pool.query(
          'INSERT INTO cache_versiones (grupo, version) VALUES (?, 1) ON DUPLICATE KEY UPDATE version = version + 1',
          [g],
        ),
      )
      .then(() => {
        // Nuestra propia escritura: no hace falta volver a construir al notarla en la base de datos
        if (remoteSeen.has(g)) remoteSeen.set(g, remoteSeen.get(g) + 1);
      })
      .catch((e) => console.warn('[cache] no se pudo guardar la versión', g, e.message));
  }
}

/** Compara (como mucho cada CHECK_MS) la versión del grupo con la de la base de datos. */
async function syncGroup(grupo) {
  const now = Date.now();
  if (now - (checked.get(grupo) ?? 0) < CHECK_MS) return;
  checked.set(grupo, now);
  try {
    await ensureTable();
    const [rows] = await pool.query('SELECT version FROM cache_versiones WHERE grupo = ?', [grupo]);
    const remote = Number(rows?.[0]?.version ?? 0);
    const seen = remoteSeen.get(grupo);
    if (seen !== undefined && seen !== remote) {
      local.set(grupo, version(grupo) + 1);
      dropGroup(grupo);
    }
    remoteSeen.set(grupo, remote);
  } catch {
    // Si la consulta falla seguimos con lo que hay en memoria; se reintenta en CHECK_MS
  }
}

/**
 * Devuelve { body, etag } desde memoria o lo construye con build().
 * ttlMs (opcional) caduca la entrada aunque nada haya cambiado (p. ej. totales "últimos 30 días").
 */
export async function cachedJson(grupo, clave, build, ttlMs = 0) {
  await syncGroup(grupo);
  const k = `${grupo}:${clave}`;
  const v = version(grupo);
  const hit = store.get(k);
  if (hit && hit.version === v && (!ttlMs || Date.now() - hit.creado < ttlMs)) return hit;
  const body = JSON.stringify(await build());
  const etag = `W/"${crypto.createHash('sha1').update(body).digest('base64url').slice(0, 27)}"`;
  const entry = { version: v, body, etag, creado: Date.now() };
  // Si algo se escribió mientras se construía, no se guarda (la próxima lectura lo rehace)
  if (version(grupo) === v) store.set(k, entry);
  return entry;
}

/** Envía la entrada con ETag; responde 304 si el navegador ya tiene esa misma versión. */
export function sendCached(req, res, entry, cacheControl) {
  res.set('ETag', entry.etag);
  res.set('Cache-Control', cacheControl);
  const inm = req.get('If-None-Match');
  if (inm && inm.split(/\s*,\s*/).includes(entry.etag)) return res.status(304).end();
  res.type('application/json').send(entry.body);
}
