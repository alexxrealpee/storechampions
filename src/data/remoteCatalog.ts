import { Product } from '../types/store';
import { PRODUCTS } from './catalog';

// Copia del catálogo escrito en el código, usada para "Importar catálogo actual"
// en el panel y como respaldo si la API no responde.
export const STATIC_PRODUCTS: Product[] = [...PRODUCTS];

/**
 * Carga los productos guardados en MySQL (vía /api/productos) y los pone en PRODUCTS
 * antes del primer render, así todos los componentes existentes los usan sin cambios.
 * Si la API falla, tarda más de 4 s o aún no hay productos, se queda el catálogo del código.
 */
export async function loadRemoteCatalog(): Promise<'remote' | 'static'> {
  try {
    const r = await fetch('/api/productos', { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return 'static';
    const data = (await r.json()) as { productos?: Product[] };
    const list = Array.isArray(data.productos) ? data.productos : [];
    if (!list.length) return 'static';
    PRODUCTS.splice(0, PRODUCTS.length, ...list);
    return 'remote';
  } catch {
    return 'static';
  }
}
