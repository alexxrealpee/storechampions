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
  cliente: { id: number; nombre: string; email: string; telefono: string };
};

export interface Resumen {
  productos: { total: number; activos: number };
  clientes: number;
  pedidos: { total: number; ventas: number };
  ultimos30: { pedidos: number; ventas: number };
}

export const adminApi = {
  resumen: () => request<Resumen>('/api/admin/resumen'),
  pedidos: () => request<{ pedidos: AdminPedido[] }>('/api/admin/pedidos'),
  setEstado: (pedidoId: number, statusStep: number) =>
    request<{ ok: boolean }>(`/api/admin/pedidos/${pedidoId}/estado`, json('PUT', { statusStep })),
  clientes: () => request<{ clientes: Cliente[] }>('/api/admin/clientes'),
  me: () => request<{ email: string }>('/api/admin/me'),
  login: (email: string, password: string) =>
    request<{ email: string }>('/api/admin/login', json('POST', { email, password })),
  logout: () => request('/api/admin/logout', json('POST')),
  list: () => request<{ productos: AdminProduct[] }>('/api/admin/productos'),
  create: (p: AdminProduct) =>
    request<{ producto: Product }>('/api/admin/productos', json('POST', p)),
  update: (id: string, p: AdminProduct) =>
    request<{ producto: Product }>(`/api/admin/productos/${encodeURIComponent(id)}`, json('PUT', p)),
  remove: (id: string) =>
    request(`/api/admin/productos/${encodeURIComponent(id)}`, json('DELETE')),
  importar: (productos: Product[]) =>
    request<{ creados: number; omitidos: number; errores: string[] }>(
      '/api/admin/productos/importar',
      json('POST', { productos })
    ),
};

/** Sube imágenes a img.linnk.pro a través del servidor y devuelve sus URLs. */
export async function subirImagenes(archivos: FileList | File[]): Promise<string[]> {
  const form = new FormData();
  for (const a of Array.from(archivos)) form.append('imagen', a);
  const data = await request<{ urls: string[] }>('/api/subir-imagen', {
    method: 'POST',
    body: form,
  });
  return data.urls || [];
}
