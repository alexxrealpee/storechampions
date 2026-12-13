// Validación y normalización de productos (panel, importación del catálogo y WooCommerce)

export const BRAND_KEYS = new Set([
  'nike', 'adidas', 'nb', 'jordan', 'on-cloud', 'bape', 'puma', 'asics', 'vans', 'onitsuka-tiger', 'saucony', 'salomon',
  'dg', 'lv', 'off-white', 'hugo-boss', 'golden-goose', 'versace', 'balenciaga', 'gucci',
  'dior', 'streetwear',
]);
const CATEGORIES = new Set(['todos', 'hombre', 'dama', 'unisex', 'importados', 'gama-alta', 'ofertas']);
const GENDERS = new Set(['Hombre', 'Dama', 'Unisex']);
const TIERS = new Set(['Gama Alta 1.1', 'Importado Premium', 'Streetwear Champions']);
const AVAIL = new Set(['ESENCIAL', 'ÚLTIMOS PARES', 'GAMA ALTA 1.1']);

export const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const strList = (v, max = 40) =>
  Array.isArray(v) ? v.map((x) => str(String(x), 300)).filter(Boolean).slice(0, max) : [];
export const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
};
export const isUrl = (v) => /^(https?:\/\/|\/)[^\s]+$/i.test(v);

export function slugify(text) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

// Valida y normaliza un producto recibido del panel. Devuelve { product } o { error }.
export function cleanProduct(input, idFromUrl) {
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
    description: str(p.description, 6000),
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
  if (p.isNewArrival) {
    product.isNewArrival = true;
    // Posición dentro de "Modelos nuevos" (se ordena arrastrando en el panel)
    const nuevoOrden = num(p.nuevoOrden);
    if (nuevoOrden !== undefined) product.nuevoOrden = nuevoOrden;
  }
  if (p.isFlashDeal) {
    product.isFlashDeal = true;
    // Posición dentro de "Ofertas activas" (se ordena arrastrando en el panel)
    const ofertaOrden = num(p.ofertaOrden);
    if (ofertaOrden !== undefined) product.ofertaOrden = ofertaOrden;
  }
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
  // ---- Variantes (talla/color) con precio y stock propios, p. ej. importadas de WooCommerce ----
  const variants = cleanVariants(p.variants);
  if (variants.length) {
    product.variants = variants;
    // Tallas = las de las variantes, en su orden
    const vSizes = [...new Set(variants.map((v) => v.size).filter(Boolean))];
    if (vSizes.length) {
      product.sizes = vSizes;
      const firstAvailable = variants.find((v) => v.available && v.size)?.size;
      product.defaultSize = vSizes.includes(str(p.defaultSize, 20)) ? str(p.defaultSize, 20) : firstAvailable || vSizes[0];
    }
    // Precio mostrado = el más bajo entre las variantes disponibles (o todas si ninguna lo está)
    const pool = variants.some((v) => v.available) ? variants.filter((v) => v.available) : variants;
    const cheapest = pool.reduce((a, b) => (b.price < a.price ? b : a));
    product.price = cheapest.price;
    delete product.originalPrice;
    delete product.discountPercent;
    if (cheapest.originalPrice && cheapest.originalPrice > cheapest.price) {
      product.originalPrice = cheapest.originalPrice;
      product.discountPercent = Math.round((1 - cheapest.price / cheapest.originalPrice) * 100);
    }
    const counted = variants.filter((v) => typeof v.stock === 'number');
    if (counted.length === variants.length) product.stock = counted.reduce((n, v) => n + Math.max(0, v.stock), 0);
    product.inStock = variants.some((v) => v.available);
  } else {
    if (p.stock === null || p.stock === undefined || p.stock === '') {
      // sin control de stock
    } else if (Number.isFinite(Number(p.stock))) product.stock = Math.round(Number(p.stock));
    product.inStock = p.inStock === false ? false : product.stock === undefined ? true : product.stock > 0;
  }

  // ---- Atributos (todos, también los que no generan variantes: material, suela…) ----
  if (Array.isArray(p.attributes)) {
    const attributes = p.attributes
      .map((a) => ({ name: str(a?.name, 60), options: strList(a?.options, 60).map((o) => o.slice(0, 80)) }))
      .filter((a) => a.name && a.options.length)
      .slice(0, 20);
    if (attributes.length) product.attributes = attributes;
  }

  // ---- Origen (para poder repetir la migración sin duplicar) ----
  if (p.source && typeof p.source === 'object' && str(p.source.platform, 20)) {
    product.source = {
      platform: str(p.source.platform, 20),
      id: Number.isFinite(Number(p.source.id)) ? Number(p.source.id) : undefined,
      url: isUrl(str(p.source.url, 500)) ? str(p.source.url, 500) : undefined,
      importedAt: str(p.source.importedAt, 40) || undefined,
    };
  }
  const extra = {};
  for (const k of ['weight', 'length', 'width', 'height']) {
    const v = str(String(p.shipping?.[k] ?? ''), 20);
    if (v) extra[k] = v;
  }
  if (Object.keys(extra).length) product.shipping = extra;

  return { product };
}

function cleanVariants(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const v of list.slice(0, 200)) {
    if (!v || typeof v !== 'object') continue;
    const price = num(v.price);
    if (price === undefined || price <= 0) continue;
    const originalPrice = num(v.originalPrice);
    const stockRaw = v.stock;
    const stock = stockRaw === null || stockRaw === undefined || stockRaw === '' ? null : Math.round(Number(stockRaw));
    const attrs = {};
    if (v.attributes && typeof v.attributes === 'object') {
      for (const [k, val] of Object.entries(v.attributes).slice(0, 10)) {
        const kk = str(k, 60);
        const vv = str(String(val ?? ''), 80);
        if (kk && vv) attrs[kk] = vv;
      }
    }
    const item = {
      size: str(String(v.size ?? ''), 20) || undefined,
      color: str(String(v.color ?? ''), 60) || undefined,
      price,
      available: v.available === false ? false : stock === null ? true : stock > 0,
    };
    if (Number.isFinite(stock)) item.stock = stock;
    else item.stock = null;
    if (originalPrice && originalPrice > price) item.originalPrice = originalPrice;
    if (str(String(v.id ?? ''), 30)) item.id = str(String(v.id), 30);
    if (str(v.sku, 60)) item.sku = str(v.sku, 60);
    if (str(v.image, 1000) && isUrl(str(v.image, 1000))) item.image = str(v.image, 1000);
    if (Object.keys(attrs).length) item.attributes = attrs;
    out.push(item);
  }
  return out;
}


