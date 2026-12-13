import { useCallback, useEffect, useState } from 'react';
import { OrderRecord, Product } from '../types/store';

export type AdminProduct = Product & { activo?: boolean; orden?: number };

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { credentials: 'same-origin', ...init });
  let data: any = null;
  try {
    data = await r.json();
  } catch {
    // El servidor respondió algo que no es JSON (p. ej. error del hosting)
  }
  if (!r.ok) throw new Error(data?.error || `Error ${r.status}`);
  return data as T;
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export interface Cliente {
  id: number;
  email: string;
  rol: 'cliente' | 'admin';
  nombre: string;
  telefono: string;
  ciudad: string;
  direccion: string;
  creado_en: string;
  cuenta?: 'activa' | 'migrado' | 'sin_clave';
  pedidos: number;
  total_comprado: number;
}

export type AdminPedido = OrderRecord & {
  pedidoId: number;
  creadoEn: string;
  cliente: { id: number | null; nombre: string; email: string; telefono: string; invitado?: boolean };
};

export interface Resumen {
  productos: { total: number; activos: number };
  clientes: number;
  pedidos: { total: number; ventas: number };
  ultimos30: { pedidos: number; ventas: number };
}

export interface Admin {
  id: number;
  email: string;
  nombre: string;
  telefono: string;
  dueno: boolean;
  creado_en: string;
}

export const adminApi = {
  resumen: () => request<Resumen>('/api/admin/resumen'),
  pedidos: () => request<{ pedidos: AdminPedido[] }>('/api/admin/pedidos'),
  eliminarPedido: (pedidoId: number) =>
    request<{ ok: boolean }>(`/api/admin/pedidos/${pedidoId}`, json('DELETE')).then((r) => {
      actualizar('pedidos', (l) => l.filter((x) => x.pedidoId !== pedidoId));
      refrescar('resumen');
      return r;
    }),
  setEstado: (pedidoId: number, statusStep: number) =>
    request<{ ok: boolean }>(`/api/admin/pedidos/${pedidoId}/estado`, json('PUT', { statusStep })).then((r) => {
      actualizar('pedidos', (l) => l.map((x) => (x.pedidoId === pedidoId ? { ...x, statusStep } : x)));
      refrescar('resumen'); // un cancelado deja de contar en las ventas
      return r;
    }),
  ajustes: () => request<{ heroImagen?: string; resenas?: string[] }>('/api/admin/ajustes'),
  guardarAjustes: (cambios: { heroImagen?: string | null; resenas?: string[] }) =>
    request<{ heroImagen?: string; resenas?: string[] }>('/api/admin/ajustes', json('PUT', cambios)),
  clientes: () => request<{ clientes: Cliente[] }>('/api/admin/clientes'),
  me: () => request<{ email: string; nombre?: string; dueno: boolean }>('/api/admin/me'),
  equipo: () => request<{ equipo: Admin[] }>('/api/admin/equipo'),
  agregarAdmin: (data: { email: string; nombre: string; password: string }) =>
    request<{ admin: Admin; existia: boolean }>('/api/admin/equipo', json('POST', data)).finally(() =>
      refrescar('equipo', 'clientes', 'resumen')
    ),
  cambiarClaveAdmin: (id: number, password: string) =>
    request(`/api/admin/equipo/${id}/password`, json('PUT', { password })),
  quitarAdmin: (id: number) =>
    request(`/api/admin/equipo/${id}`, json('DELETE')).finally(() => refrescar('equipo', 'clientes', 'resumen')),
  login: (email: string, password: string) =>
    request<{ email: string }>('/api/admin/login', json('POST', { email, password })),
  logout: () => request('/api/admin/logout', json('POST')),
  list: () => request<{ productos: AdminProduct[] }>('/api/admin/productos'),
  // Al guardar se actualiza la lista en memoria (sin volver a descargar los 1.800+ productos)
  create: (p: AdminProduct) =>
    request<{ producto: Product }>('/api/admin/productos', json('POST', p)).then((r) => {
      actualizar('productos', (l) => [{ ...r.producto, activo: p.activo !== false, orden: p.orden ?? 0 }, ...l]);
      refrescar('resumen');
      return r;
    }),
  update: (id: string, p: AdminProduct) =>
    request<{ producto: Product }>(`/api/admin/productos/${encodeURIComponent(id)}`, json('PUT', p)).then((r) => {
      actualizar('productos', (l) =>
        l.map((x) => (x.id === id ? { ...r.producto, activo: p.activo !== false, orden: p.orden ?? x.orden } : x))
      );
      refrescar('resumen');
      return r;
    }),
  remove: (id: string) =>
    request(`/api/admin/productos/${encodeURIComponent(id)}`, json('DELETE')).then((r) => {
      actualizar('productos', (l) => l.filter((x) => x.id !== id));
      refrescar('resumen');
      return r;
    }),
  /** Guarda el orden de una sección de la portada (ids en el orden nuevo) */
  ordenSeccion: (seccion: 'ofertas' | 'nuevos', ids: string[]) =>
    request<{ ok: boolean }>(`/api/admin/productos/orden/${seccion}`, json('POST', { ids })).then((r) => {
      const pos = new Map(ids.map((id, i) => [id, i]));
      const campo = seccion === 'ofertas' ? 'ofertaOrden' : 'nuevoOrden';
      actualizar('productos', (l) => l.map((x) => (pos.has(x.id) ? { ...x, [campo]: pos.get(x.id) } : x)));
      return r;
    }),
  importar: (productos: Product[]) =>
    request<{ creados: number; omitidos: number; errores: string[] }>(
      '/api/admin/productos/importar',
      json('POST', { productos })
    ).finally(() => refrescar('productos', 'resumen')),
};

/** Sube imágenes a img.linnk.pro a través del servidor y devuelve sus URLs. */
export async function subirImagenes(
  archivos: FileList | File[],
  opciones: { nombre?: string; desde?: number } = {}
): Promise<{ urls: string[]; peso?: { antes: number; despues: number } }> {
  const form = new FormData();
  // Los campos de texto van antes que los archivos para que el servidor los tenga al procesarlos
  if (opciones.nombre) form.append('nombre', opciones.nombre);
  if (opciones.desde) form.append('desde', String(opciones.desde));
  for (const a of Array.from(archivos)) form.append('imagen', a);
  const data = await request<{ urls: string[]; peso?: { antes: number; despues: number } }>('/api/subir-imagen', {
    method: 'POST',
    body: form,
  });
  return { urls: data.urls || [], peso: data.peso };
}

// ---------- Datos compartidos entre pestañas (carga inteligente) ----------
// Cada lista se pide una vez y se guarda en memoria: cambiar de pestaña no vuelve a pedirla.
// Si tiene más de FRESH_MS se muestra lo guardado al instante y se revalida por detrás
// (el servidor responde 304 sin datos si nada cambió). Las escrituras marcan qué hay que refrescar.

type Datos = {
  productos: AdminProduct[];
  pedidos: AdminPedido[];
  resumen: Resumen;
  clientes: Cliente[];
  equipo: Admin[];
};
export type Clave = keyof Datos;

const FRESH_MS = 30_000;
const fetchers: { [K in Clave]: () => Promise<Datos[K]> } = {
  productos: () => adminApi.list().then((r) => r.productos),
  pedidos: () => adminApi.pedidos().then((r) => r.pedidos),
  resumen: () => adminApi.resumen(),
  clientes: () => adminApi.clientes().then((r) => r.clientes),
  equipo: () => adminApi.equipo().then((r) => r.equipo),
};
type Entrada = { data?: unknown; at: number; error?: string; loading: boolean };
const memoria = new Map<Clave, Entrada>();
const enCurso = new Map<Clave, Promise<void>>();
const oyentes = new Map<Clave, Set<() => void>>();

const avisar = (k: Clave) => oyentes.get(k)?.forEach((f) => f());
const entrada = (k: Clave): Entrada => memoria.get(k) ?? { at: 0, loading: false };

export function cargar(k: Clave, forzar = false): Promise<void> {
  const e = entrada(k);
  if (!forzar && e.data !== undefined && Date.now() - e.at < FRESH_MS) return Promise.resolve();
  const ya = enCurso.get(k);
  if (ya) return ya;
  memoria.set(k, { ...e, loading: true });
  avisar(k);
  const p = fetchers[k]()
    .then((data) => memoria.set(k, { data, at: Date.now(), loading: false }))
    .catch((err: Error) => memoria.set(k, { ...entrada(k), loading: false, error: err.message }))
    .then(() => {
      enCurso.delete(k);
      avisar(k);
    });
  enCurso.set(k, p);
  return p;
}

/** Marca datos como cambiados; los que están en pantalla se vuelven a pedir ya. */
export function refrescar(...claves: Clave[]) {
  for (const k of claves) {
    const e = memoria.get(k);
    if (e) memoria.set(k, { ...e, at: 0 });
    if (oyentes.get(k)?.size) void cargar(k, true);
  }
}

/** Cambia los datos guardados sin pedirlos otra vez (p. ej. el estado de un pedido). */
export function actualizar<K extends Clave>(k: K, fn: (d: Datos[K]) => Datos[K]) {
  const e = memoria.get(k);
  if (e?.data === undefined) return;
  memoria.set(k, { ...e, data: fn(e.data as Datos[K]) });
  avisar(k);
}

export function useDatos<K extends Clave>(k: K) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const f = () => setTick((t) => t + 1);
    if (!oyentes.has(k)) oyentes.set(k, new Set());
    oyentes.get(k)!.add(f);
    void cargar(k);
    return () => {
      oyentes.get(k)!.delete(f);
    };
  }, [k]);
  const e = entrada(k);
  const reload = useCallback(() => cargar(k, true), [k]);
  return { data: e.data as Datos[K] | undefined, loading: e.loading, error: e.error, reload };
}

// Al volver a la pestaña del navegador, se revisa lo que está en pantalla (llegan pedidos nuevos)
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    for (const [k, set] of oyentes) if (set.size) void cargar(k);
  });
}
