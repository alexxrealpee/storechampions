export type CategorySegment =
  | 'todos'
  | 'hombre'
  | 'dama'
  | 'unisex'
  | 'importados'
  | 'gama-alta'
  | 'ofertas';

export type BrandKey =
  | 'nike'
  | 'adidas'
  | 'nb'
  | 'jordan'
  | 'on-cloud'
  | 'bape'
  | 'puma'
  | 'asics'
  | 'vans'
  | 'onitsuka-tiger'
  | 'saucony'
  | 'salomon'
  | 'dg'
  | 'lv'
  | 'off-white'
  | 'hugo-boss'
  | 'golden-goose'
  | 'versace'
  | 'balenciaga'
  | 'gucci'
  | 'dior'
  | 'streetwear';

export interface ColorOption {
  name: string;
  hex: string;
}

/** Variación con precio y stock propios (p. ej. una talla importada de WooCommerce). */
export interface ProductVariant {
  id?: string;
  sku?: string;
  size?: string;
  color?: string;
  attributes?: Record<string, string>;
  price: number;
  originalPrice?: number;
  /** null = no se controla el stock */
  stock: number | null;
  available: boolean;
  image?: string;
}

export interface ProductAttribute {
  name: string;
  options: string[];
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  brandKey: BrandKey;
  subtitle: string;
  gender: 'Hombre' | 'Dama' | 'Unisex';
  qualityTier: 'Gama Alta 1.1' | 'Importado Premium' | 'Streetwear Champions';
  categories: CategorySegment[];
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  badge?: string;
  freeShipping?: boolean;
  isNewArrival?: boolean;
  isFlashDeal?: boolean;
  /** Posición en "Ofertas activas" (se ordena arrastrando en el panel) */
  ofertaOrden?: number;
  /** Posición en "Modelos nuevos" de la portada */
  nuevoOrden?: number;
  image: string;
  altImage?: string;
  gallery?: string[];
  sizes: string[];
  defaultSize: string;
  colors?: ColorOption[];
  styleTags?: string[];
  colorway?: string[];
  availabilityTag?: 'ESENCIAL' | 'ÚLTIMOS PARES' | 'GAMA ALTA 1.1';
  /** Falta en la lista liviana: llega con la ficha completa (/api/productos/:id) */
  description?: string;
  highlights?: string[];
  variants?: ProductVariant[];
  /** Solo en la lista liviana: las variaciones tienen precios distintos ("Desde") */
  priceRange?: boolean;
  attributes?: ProductAttribute[];
  stock?: number | null;
  inStock?: boolean;
  shipping?: { weight?: string; length?: string; width?: string; height?: string };
  source?: { platform: string; id?: number; url?: string; importedAt?: string };
}

export interface BrandCardItem {
  key: BrandKey;
  name: string;
  mobileShortName?: string;
  modelsLabel: string;
  comingSoon?: boolean;
}

export interface CartItem {
  product: Product;
  size: string;
  color?: string;
  quantity: number;
}

export type PaymentMethod =
  | 'Transferencia'
  | 'Contraentrega'
  | 'Bold'
  | 'Separado';

export interface OrderRecord {
  id: string;
  createdAt: string;
  customerName: string;
  /** Cédula o número de documento del cliente */
  document?: string;
  phone: string;
  /** Ciudad y departamento juntos ("Ipiales, Nariño") para mostrarlos tal cual */
  city: string;
  department?: string;
  address: string;
  paymentMethod: PaymentMethod;
  courier: string;
  items: {
    productId: string;
    name: string;
    size: string;
    color?: string;
    quantity: number;
    unitPrice: number;
    /** Foto, marca y SKU del producto al momento de comprar */
    image?: string;
    brand?: string;
    sku?: string;
  }[];
  subtotal: number;
  shippingCost: number;
  /** Recargo por pago contra entrega */
  codFee?: number;
  /** Costo adicional por pagar con Bold (11 %) */
  boldFee?: number;
  /** Separado: abono pagado hoy, saldo pendiente y fecha límite (ISO) para pagar el resto */
  deposit?: number;
  balance?: number;
  reservedUntil?: string;
  /** Foto del comprobante de la transferencia */
  receiptUrl?: string;
  /** Cuenta a la que el cliente transfirió ("Nequi 3243978705") */
  paidTo?: string;
  /** Estado del pago en Bold: PENDIENTE, APPROVED, REJECTED… */
  paymentStatus?: string;
  total: number;
  statusStep: number; // 0: Confirmado, 1: Alistamiento, 2: Despachado, 3: En camino
  estimatedDelivery: string;
}

export type ActiveModal =
  | null
  | { type: 'product'; product: Product }
  | { type: 'tracking'; initialCode?: string }
  | { type: 'size-guide' }
  | { type: 'wholesale' }
  | { type: 'faq' }
  | { type: 'warranty' }
  | { type: 'terms' }
  | { type: 'wishlist' }
  | { type: 'account' }
  | { type: 'all-brands' }
  | { type: 'coming-soon'; brandName: string };
