import { BrandKey, CategorySegment, Product, ProductVariant } from '../types/store';
import { BRAND_CARDS, GAMA_ALTA_SHOWCASE } from '../data/catalog';
import { AdminProduct } from './api';

// ---------- Opciones de los selectores ----------
export const BRAND_OPTIONS: { key: BrandKey; name: string }[] = (() => {
  const map = new Map<BrandKey, string>();
  for (const b of BRAND_CARDS) map.set(b.key, b.name);
  for (const g of GAMA_ALTA_SHOWCASE) if (!map.has(g.key)) map.set(g.key, g.name);
  // En el panel, nombres completos
  map.set('nb', 'New Balance');
  map.set('on-cloud', 'On Cloud');
  map.set('streetwear', 'Streetwear');
  return [...map].map(([key, name]) => ({ key, name }));
})();
export const CATEGORY_OPTIONS: { key: CategorySegment; label: string }[] = [
  { key: 'hombre', label: 'Hombre' },
  { key: 'dama', label: 'Dama' },
  { key: 'unisex', label: 'Unisex' },
  { key: 'importados', label: 'Importados' },
  { key: 'gama-alta', label: 'Gama Alta' },
  { key: 'ofertas', label: 'Ofertas' },
];
export const GENDERS: Product['gender'][] = ['Hombre', 'Dama', 'Unisex'];

/** Tallas de cada línea (calzado, tallas colombianas) para agregarlas con un clic */
export const TALLAS_LINEA = {
  dama: ['35', '36', '37', '38', '39', '40'],
  caballero: ['40', '41', '42', '43', '44'],
  unisex: ['35', '36', '37', '38', '39', '40', '41', '42', '43', '44'],
};
export const TALLAS_POR_GENERO: Partial<Record<Product['gender'], string[]>> = {
  Dama: TALLAS_LINEA.dama,
  Hombre: TALLAS_LINEA.caballero,
  Unisex: TALLAS_LINEA.unisex,
};
export const TIERS: Product['qualityTier'][] = ['Gama Alta 1.1', 'Importado Premium', 'Streetwear Champions'];
export const AVAIL: NonNullable<Product['availabilityTag']>[] = ['ESENCIAL', 'ÚLTIMOS PARES', 'GAMA ALTA 1.1'];

// ---------- Borrador del formulario (listas como texto) ----------
export interface Draft {
  id: string;
  isNew: boolean;
  name: string;
  sku: string;
  brand: string;
  brandKey: BrandKey;
  subtitle: string;
  gender: Product['gender'];
  qualityTier: Product['qualityTier'];
  categories: CategorySegment[];
  price: string;
  originalPrice: string;
  badge: string;
  freeShipping: boolean;
  isNewArrival: boolean;
  isFlashDeal: boolean;
  availabilityTag: string;
  images: string[]; // [principal, alterna, ...galería]
  sizes: string;
  defaultSize: string;
  colorway: string;
  styleTags: string;
  description: string;
  highlights: string;
  activo: boolean;
  orden: string;
  colors?: Product['colors'];
  /** Variantes con precio y stock por talla (vienen de WooCommerce o se agregan aquí) */
  variants: ProductVariant[];
  /** Datos que el editor no muestra pero no se deben perder al guardar */
  keep: Pick<Product, 'attributes' | 'source' | 'shipping' | 'ofertaOrden' | 'nuevoOrden'> & { stock?: number | null; inStock?: boolean };
}

export const emptyDraft = (): Draft => ({
  id: '',
  isNew: true,
  name: '',
  sku: '',
  brand: 'Nike',
  brandKey: 'nike',
  subtitle: '',
  gender: 'Unisex',
  qualityTier: 'Importado Premium',
  categories: ['unisex', 'importados'],
  price: '',
  originalPrice: '',
  badge: '',
  freeShipping: true,
  isNewArrival: false,
  isFlashDeal: false,
  availabilityTag: '',
  images: [],
  sizes: '38, 39, 40, 41, 42',
  defaultSize: '40',
  colorway: '',
  styleTags: '',
  description: '',
  highlights: '',
  activo: true,
  orden: '0',
  variants: [],
  keep: {},
});

export const toDraft = (p: AdminProduct): Draft => ({
  id: p.id,
  isNew: false,
  name: p.name,
  sku: p.sku,
  brand: p.brand,
  brandKey: p.brandKey,
  subtitle: p.subtitle,
  gender: p.gender,
  qualityTier: p.qualityTier,
  categories: p.categories.filter((c) => c !== 'todos'),
  price: String(p.price ?? ''),
  originalPrice: p.originalPrice ? String(p.originalPrice) : '',
  badge: p.badge ?? '',
  freeShipping: !!p.freeShipping,
  isNewArrival: !!p.isNewArrival,
  isFlashDeal: !!p.isFlashDeal,
  availabilityTag: p.availabilityTag ?? '',
  images: [p.image, ...(p.altImage ? [p.altImage] : []), ...(p.gallery ?? [])].filter(Boolean),
  sizes: p.sizes.join(', '),
  defaultSize: p.defaultSize,
  colorway: (p.colorway ?? []).join(', '),
  styleTags: (p.styleTags ?? []).join(', '),
  description: p.description ?? '',
  highlights: (p.highlights ?? []).join('\n'),
  activo: p.activo !== false,
  orden: String(p.orden ?? 0),
  colors: p.colors,
  variants: p.variants ?? [],
  keep: { attributes: p.attributes, source: p.source, shipping: p.shipping, stock: p.stock, inStock: p.inStock, ofertaOrden: p.ofertaOrden, nuevoOrden: p.nuevoOrden },
});

export const splitList = (s: string) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

export const fromDraft = (d: Draft): AdminProduct => {
  const [image = '', altImage, ...gallery] = d.images;
  return {
    id: d.id,
    sku: d.sku,
    name: d.name,
    brand: d.brand,
    brandKey: d.brandKey,
    subtitle: d.subtitle,
    gender: d.gender,
    qualityTier: d.qualityTier,
    categories: ['todos', ...d.categories],
    price: d.variants.length
      ? Math.min(...d.variants.map((v) => v.price).filter((n) => n > 0))
      : Number(d.price.replace(/\D/g, '')),
    originalPrice: d.originalPrice ? Number(d.originalPrice.replace(/\D/g, '')) : undefined,
    badge: d.badge || undefined,
    freeShipping: d.freeShipping,
    isNewArrival: d.isNewArrival,
    isFlashDeal: d.isFlashDeal,
    availabilityTag: (d.availabilityTag || undefined) as Product['availabilityTag'],
    image,
    altImage,
    gallery,
    sizes: splitList(d.sizes),
    defaultSize: d.defaultSize.trim(),
    colorway: splitList(d.colorway),
    styleTags: splitList(d.styleTags),
    description: d.description,
    highlights: d.highlights
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean),
    colors: d.colors,
    activo: d.activo,
    orden: Number(d.orden) || 0,
    ...(d.keep.attributes ? { attributes: d.keep.attributes } : {}),
    ...(d.keep.source ? { source: d.keep.source } : {}),
    ...(d.keep.shipping ? { shipping: d.keep.shipping } : {}),
    ...(d.keep.ofertaOrden !== undefined ? { ofertaOrden: d.keep.ofertaOrden } : {}),
    ...(d.keep.nuevoOrden !== undefined ? { nuevoOrden: d.keep.nuevoOrden } : {}),
    ...(d.variants.length
      ? { variants: d.variants }
      : { stock: d.keep.stock ?? null, inStock: d.keep.inStock }),
  };
};

