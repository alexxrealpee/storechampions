import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Heart,
  MessageCircle,
  Package,
  Ruler,
  ShieldCheck,
  ShoppingCart,
  Truck,
  X,
} from 'lucide-react';
import { Product } from '../types/store';
import { WHATSAPP_MAYORISTA, WHATSAPP_VENTAS, buildWhatsAppUrl, sortSizes, formatCOP, formatCOPShort, isSizeAvailable, variantFor, altFor } from '../utils/format';
import { ResilientImage } from './ResilientImage';
import { SizeGuide, defaultLine, isShoeSizes } from './SizeGuide';
import { hasDetail, loadProductDetail, peekDetail } from '../data/catalogStore';

interface ProductDetailModalProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, size: string, color?: string) => void;
  onOpenSizeGuide: () => void;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product: base,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onOpenSizeGuide,
  onClose,
}) => {
  // La lista trae solo datos de tarjeta; la ficha completa (variaciones, descripción, galería) se pide al abrir
  const [product, setProduct] = useState<Product>(() => peekDetail(base.id) ?? base);
  const ready = hasDetail(product);
  useEffect(() => {
    let alive = true;
    if (!hasDetail(product)) loadProductDetail(base).then((full) => alive && setProduct(full));
    return () => {
      alive = false;
    };
  }, [base.id]);
  const [selectedSize, setSelectedSize] = useState(
    isSizeAvailable(product, product.defaultSize)
      ? product.defaultSize
      : product.sizes.find((sz) => isSizeAvailable(product, sz)) ?? product.defaultSize
  );
  useEffect(() => {
    if (ready && !isSizeAvailable(product, selectedSize)) {
      const first = product.sizes.find((sz) => isSizeAvailable(product, sz));
      if (first) setSelectedSize(first);
    }
  }, [ready]);
  // Guía de tallas dentro de la ficha (solo calzado): el enlace la abre y la lleva a la vista
  const shoe = isShoeSizes(product.sizes);
  const [guideOpen, setGuideOpen] = useState(false);
  const guideRef = useRef<HTMLDetailsElement>(null);
  const openGuide = () => {
    if (!shoe) return onOpenSizeGuide();
    setGuideOpen(true);
    requestAnimationFrame(() => guideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  };
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0]?.name);
  const [activeImg, setActiveImg] = useState(product.image);
  const variant = variantFor(product, selectedSize, selectedColor);
  const unitPrice = variant?.price ?? product.price;
  const unitOriginal = variant ? variant.originalPrice : product.originalPrice;
  const soldOut = !isSizeAvailable(product, selectedSize);
  const lowStock = variant && typeof variant.stock === 'number' && variant.stock > 0 && variant.stock <= 3 ? variant.stock : 0;
  const extraAttributes = (product.attributes ?? []).filter(
    (a) => !/talla|size|n[uú]mero|color|colour|marca|brand/i.test(a.name)
  );

  const images = [
    product.image,
    ...(product.altImage ? [product.altImage] : []),
    ...(product.gallery ?? []),
  ];

  const handleBuyNow = () => {
    if (soldOut || !ready) return;
    onAddToCart(product, selectedSize, selectedColor);
    onClose();
  };

  // Compra al detal → 321 729 9890
  const whatsappText = `Hola Store Champions! Quiero comprar al detal: ${product.name}${product.sku ? ` (SKU: ${product.sku})` : ''}, Talla ${selectedSize}${
    selectedColor ? `, Color ${selectedColor}` : ''
  } por ${formatCOP(unitPrice)}.`;
  // Mayorista → 324 397 8705
  const mayoristaText = `Hola Store Champions! Quiero ser mayorista. Me interesa: ${product.name}${
    product.sku ? ` (SKU: ${product.sku})` : ''
  }. ¿Me envías los precios al por mayor y las cantidades mínimas?`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        onClick={(e) => e.stopPropagation()}
        className="bg-surface-card w-full sm:max-w-3xl rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border-subtle">
          <div className="flex items-center gap-2 text-xs font-semibold text-on-surface-variant">
            <span>{product.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{product.qualityTier}</span>
            {product.sku && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{product.sku}</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de producto"
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-on-surface cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Gallery */}
          <div className="flex flex-col gap-3">
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-surface-container">
              {product.badge && (
                <span className="absolute top-3 left-3 z-10 bg-primary-container text-on-primary px-2.5 py-0.5 rounded-md text-xs font-bold uppercase">
                  {product.badge}
                </span>
              )}
              <ResilientImage
                src={activeImg}
                alt={altFor(product)}
                fallbackTitle={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {images.length > 1 && (
              <div className="flex items-center gap-2">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImg(img)}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      activeImg === img
                        ? 'border-on-surface shadow-xs'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={img}
                      alt={altFor(product, idx + 1)}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Purchase Module */}
          <div className="flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3">
              <div>
                <p className="text-xs font-bold uppercase text-on-surface-variant tracking-wider">
                  {product.subtitle}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-on-surface uppercase tracking-tight mt-1">
                  {product.name}
                </h2>
              </div>

              <div className="flex items-baseline gap-3">
                <span className="font-display text-2xl font-extrabold text-on-surface tabular-nums">
                  {formatCOP(unitPrice)}
                </span>
                {unitOriginal && unitOriginal > unitPrice && (
                  <span className="text-sm line-through text-on-surface-variant tabular-nums">
                    {formatCOPShort(unitOriginal)}
                  </span>
                )}
              </div>

              {ready ? (
                <p className="text-sm text-on-surface-variant leading-relaxed">{product.description}</p>
              ) : (
                <div className="flex flex-col gap-2 py-1" aria-label="Cargando detalles">
                  <span className="h-3 rounded bg-surface-container animate-pulse w-full" />
                  <span className="h-3 rounded bg-surface-container animate-pulse w-11/12" />
                  <span className="h-3 rounded bg-surface-container animate-pulse w-3/5" />
                </div>
              )}

              <ul className="flex flex-col gap-1.5 text-xs text-on-surface">
                {(product.highlights ?? []).map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-badge-shipping shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Color Picker */}
              {product.colors && product.colors.length > 0 && (
                <div className="pt-1">
                  <span className="text-xs font-bold uppercase text-on-surface-variant block mb-2">
                    Color: <strong className="text-on-surface">{selectedColor}</strong>
                  </span>
                  <div className="flex items-center gap-2">
                    {product.colors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setSelectedColor(c.name)}
                        title={c.name}
                        style={{ backgroundColor: c.hex }}
                        className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                          selectedColor === c.name
                            ? 'ring-2 ring-offset-2 ring-on-surface scale-105'
                            : 'ring-1 ring-border-subtle'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Size Picker */}
              <div className="pt-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase text-on-surface-variant">
                    Selecciona Talla ({product.sizes[0] === 'M' ? 'Ropa' : 'COL / US'}):
                  </span>
                  <button
                    type="button"
                    onClick={openGuide}
                    className="text-xs font-bold text-primary-container hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Guía de tallas</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sortSizes(product.sizes).map((sz) => {
                    const available = isSizeAvailable(product, sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          setSelectedSize(sz);
                          const img = variantFor(product, sz, selectedColor)?.image;
                          if (img) setActiveImg(img);
                        }}
                        aria-pressed={selectedSize === sz}
                        aria-label={available ? `Talla ${sz}` : `Talla ${sz}, agotada`}
                        title={available ? undefined : 'Agotada'}
                        className={`min-w-10 h-10 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                          selectedSize === sz
                            ? available
                              ? 'bg-badge-new text-on-primary'
                              : 'bg-surface-container-highest text-on-surface-variant ring-2 ring-on-surface-variant line-through'
                            : available
                              ? 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                              : 'bg-surface-container/60 text-on-surface-variant/50 line-through'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
                {soldOut ? (
                  <p className="mt-2 text-xs font-semibold text-primary">Talla {selectedSize} agotada. Elige otra o pregúntanos por WhatsApp.</p>
                ) : lowStock ? (
                  <p className="mt-2 text-xs font-semibold text-primary">Quedan {lowStock} {lowStock === 1 ? 'par' : 'pares'} en talla {selectedSize}</p>
                ) : null}
                {extraAttributes.length > 0 && (
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                    {extraAttributes.map((a) => (
                      <React.Fragment key={a.name}>
                        <dt className="font-bold text-on-surface-variant">{a.name}</dt>
                        <dd className="text-on-surface">{a.options.join(', ')}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                )}

                {shoe && (
                  <details
                    ref={guideRef}
                    open={guideOpen}
                    onToggle={(e) => setGuideOpen(e.currentTarget.open)}
                    className="group mt-3 rounded-2xl border border-border-subtle bg-surface-card scroll-mt-4"
                  >
                    <summary className="flex items-center justify-between gap-2 px-4 py-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                      <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-on-surface">
                        <Ruler className="w-4 h-4 text-badge-shipping" />
                        Guía de tallas
                      </span>
                      <ChevronDown className="w-4 h-4 text-on-surface-variant transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="px-4 pb-4">
                      <SizeGuide
                        key={product.id}
                        initial={defaultLine(product.gender, selectedSize)}
                        selectedSize={selectedSize}
                      />
                    </div>
                  </details>
                )}
              </div>
            </div>

            {/* Delivery & CTA stack */}
            <div className="flex flex-col gap-2.5 pt-2 border-t border-border-subtle">
              <div className="flex items-center justify-between text-xs text-on-surface-variant">
                <span className="flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-badge-shipping" />
                  Despacho en 24–48h a toda Colombia
                </span>
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-primary-container" />
                  Garantía 30 días
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleBuyNow}
                  disabled={soldOut || !ready}
                  className="flex-1 bg-[#111111] text-white py-3 px-5 rounded-full font-bold text-sm flex items-center justify-center gap-2 hover:bg-black transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>
                    {!ready
                      ? 'Cargando tallas…'
                      : soldOut
                        ? `Talla ${selectedSize} agotada`
                        : `Añadir al Carrito · ${selectedSize}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label="Guardar en deseos"
                  className={`w-11 h-11 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                    isWishlisted
                      ? 'bg-primary-fixed border-primary-container text-primary-container'
                      : 'border-border-subtle text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
                </button>
              </div>

              {/* Dos líneas de WhatsApp: compra del producto y compras al por mayor */}
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={buildWhatsAppUrl(whatsappText, WHATSAPP_VENTAS)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-11 py-2.5 px-3 rounded-full bg-primary-container hover:opacity-90 text-on-primary text-xs font-bold flex items-center justify-center gap-1.5 transition-colors text-center leading-tight"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Comprar por WhatsApp</span>
                </a>
                <a
                  href={buildWhatsAppUrl(mayoristaText, WHATSAPP_MAYORISTA)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-11 py-2.5 px-3 rounded-full border-2 border-primary-container bg-surface-card hover:bg-primary-container/10 text-primary-container text-xs font-bold flex items-center justify-center gap-1.5 transition-colors text-center leading-tight"
                >
                  <Package className="w-4 h-4 shrink-0" />
                  <span>Comprar al por mayor</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
