import { useSyncExternalStore } from 'react';
import { Product } from '../types/store';
import { PRODUCTS } from './catalog';

/**
 * Carga inteligente del catálogo:
 *  1. La portada pide solo sus ~28 productos (/api/productos?vista=inicio, ~20 KB).
 *  2. El catálogo completo (solo datos de tarjeta) se pide una vez, cuando hace falta:
 *     al abrir el catálogo, buscar, ver favoritos… o en un momento libre si la conexión es buena.
 *  3. La ficha completa (descripción, galería, variaciones) se pide al abrir el producto
 *     y queda guardada para no volver a pedirla.
 * Si la API no responde se usa el catálogo escrito en el código.
 */

// Copia del catálogo escrito en el código: respaldo y botón "Importar catálogo actual" del panel
export const STATIC_PRODUCTS: Product[] = [...PRODUCTS];

type State = {
  products: Product[];
  total: number;
  full: boolean; // ¿ya está el catálogo completo?
  loading: boolean;
  source: 'remote' | 'static';
};

let state: State = {
  products: STATIC_PRODUCTS,
  total: STATIC_PRODUCTS.length,
  full: true,
  loading: false,
  source: 'static',
};
const listeners = new Set<() => void>();
const details = new Map<string, Product>();

function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  // Mantiene PRODUCTS al día para el código que aún lo lee directamente
  PRODUCTS.splice(0, PRODUCTS.length, ...state.products);
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useCatalog(): State {
  return useSyncExternalStore(subscribe, () => state);
}

async function getJson<T>(url: string, ms: number): Promise<T | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Antes del primer render: solo lo que muestra la portada. */
export async function loadHomeCatalog(): Promise<void> {
  const data = await getJson<{ productos?: Product[]; total?: number }>('/api/productos?vista=inicio', 4000);
  const list = Array.isArray(data?.productos) ? data!.productos : [];
  if (!list.length) return; // se queda el catálogo del código
  setState({
    products: list,
    total: Number(data?.total) || list.length,
    full: (Number(data?.total) || 0) <= list.length,
    source: 'remote',
  });
}

let fullPromise: Promise<void> | null = null;

/** Pide el catálogo completo una sola vez (las llamadas repetidas esperan la misma petición). */
export function ensureFullCatalog(): Promise<void> {
  if (state.full || state.source === 'static') return Promise.resolve();
  if (fullPromise) return fullPromise;
  setState({ loading: true });
  fullPromise = getJson<{ productos?: Product[]; total?: number }>('/api/productos', 20000).then((data) => {
    const list = Array.isArray(data?.productos) ? data!.productos : [];
    if (list.length) setState({ products: list, total: list.length, full: true, loading: false });
    else {
      setState({ loading: false });
      fullPromise = null; // se reintenta la próxima vez
    }
  });
  return fullPromise;
}

/** Precarga el catálogo en un momento libre, solo si la conexión es buena y no hay ahorro de datos. */
export function prefetchFullCatalogWhenIdle(delayMs = 3500) {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
    .connection;
  if (conn?.saveData || (conn?.effectiveType && conn.effectiveType !== '4g')) return;
  const run = () => void ensureFullCatalog();
  setTimeout(() => {
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
    if (ric) ric(run);
    else run();
  }, delayMs);
}

/** ¿Este producto ya tiene su ficha completa (variaciones, descripción…)? */
export const hasDetail = (p: Product) => details.has(p.id) || p.description !== undefined;

/** Ficha completa del producto (se pide una vez y se guarda). Si falla, devuelve lo que ya había. */
export async function loadProductDetail(p: Product): Promise<Product> {
  if (state.source === 'static') return p;
  const cached = details.get(p.id);
  if (cached) return cached;
  const data = await getJson<{ producto?: Product }>(`/api/productos/${encodeURIComponent(p.id)}`, 8000);
  if (!data?.producto) return p;
  details.set(p.id, data.producto);
  return data.producto;
}

export const peekDetail = (id: string) => details.get(id);
