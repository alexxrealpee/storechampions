import type { Product, ProductVariant } from '../types/store';

export function formatCOP(amount: number): string {
  const formatted = new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 0,
  }).format(amount);
  return `$${formatted} COP`;
}

export function formatCOPShort(amount: number): string {
  const formatted = new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 0,
  }).format(amount);
  return `$${formatted}`;
}

/** WhatsApp para comprar un producto (al detal) */
export const WHATSAPP_VENTAS = '573217299890';
/** WhatsApp para compras al por mayor */
export const WHATSAPP_MAYORISTA = '573243978705';

export function buildWhatsAppUrl(message: string, phone = '573243978705'): string {
  return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`;
}

export function generateOrderCode(): string {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `SC-${new Date().getFullYear()}-${randomDigits}`;
}

// ---------- Variantes (talla/color con precio y stock propios) ----------

/** Variante que corresponde a una talla (y color, si aplica). */
export function variantFor(product: Product, size?: string, color?: string): ProductVariant | undefined {
  const list = product.variants;
  if (!list?.length) return undefined;
  const bySize = list.filter((v) => !v.size || v.size === size);
  if (color) {
    const exact = bySize.find((v) => v.color === color);
    if (exact) return exact;
  }
  return bySize.find((v) => v.available) ?? bySize[0];
}

/** Precio de venta para una talla/color concreta (o el del producto si no tiene variantes). */
export function priceFor(product: Product, size?: string, color?: string): number {
  return variantFor(product, size, color)?.price ?? product.price;
}

/** ¿Hay unidades de esa talla? Sin variantes, depende del stock general. */
export function isSizeAvailable(product: Product, size: string): boolean {
  if (!product.variants?.length) return product.inStock !== false;
  return product.variants.some((v) => (!v.size || v.size === size) && v.available);
}

/** Texto alternativo de la foto de un producto (accesibilidad y SEO de imágenes). */
export function altFor(product: Product, vista?: number): string {
  const name = product.name.trim();
  const brand = product.brand && !name.toLowerCase().includes(product.brand.toLowerCase()) ? ` ${product.brand}` : '';
  const color = product.colorway?.length ? `, color ${product.colorway.join(' y ').toLowerCase()}` : '';
  return `${name}${brand}${color}${vista ? `, vista ${vista}` : ''}`;
}

const CLOTHING_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
/** Tallas en orden: números de menor a mayor (34, 35 … 44) y ropa de XXS a XXL. */
export function sortSizes(sizes: string[]): string[] {
  const rank = (s: string) => {
    const n = parseFloat(s.replace(',', '.'));
    if (Number.isFinite(n)) return n;
    const i = CLOTHING_ORDER.indexOf(s.toUpperCase());
    return i >= 0 ? 1000 + i : 2000;
  };
  return [...sizes].sort((a, b) => rank(a) - rank(b));
}
