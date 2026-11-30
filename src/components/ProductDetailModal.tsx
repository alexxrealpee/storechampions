import React, { useState } from 'react';
import {
  CheckCircle2,
  Heart,
  MessageCircle,
  Ruler,
  ShieldCheck,
  ShoppingCart,
  Truck,
  X,
} from 'lucide-react';
import { Product } from '../types/store';
import { buildWhatsAppUrl, formatCOP, formatCOPShort } from '../utils/format';
import { ResilientImage } from './ResilientImage';

interface ProductDetailModalProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, size: string, color?: string) => void;
  onOpenSizeGuide: () => void;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onOpenSizeGuide,
  onClose,
}) => {
  const [selectedSize, setSelectedSize] = useState(product.defaultSize);
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0]?.name);
  const [activeImg, setActiveImg] = useState(product.image);

  const images = [
    product.image,
    ...(product.altImage ? [product.altImage] : []),
    ...(product.gallery ?? []),
  ];

  const handleBuyNow = () => {
    onAddToCart(product, selectedSize, selectedColor);
    onClose();
  };

  const whatsappText = `Hola Store Champions! Quiero pedir: ${product.name} (SKU: ${product.sku}), Talla ${selectedSize}${
    selectedColor ? `, Color ${selectedColor}` : ''
  } por ${formatCOP(product.price)}.`;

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
            <span aria-hidden="true">·</span>
            <span className="font-mono">{product.sku}</span>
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
                alt={product.name}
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
                      alt={`${product.name} vista ${idx + 1}`}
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
                  {formatCOP(product.price)}
                </span>
                {product.originalPrice && (
                  <span className="text-sm line-through text-on-surface-variant tabular-nums">
                    {formatCOPShort(product.originalPrice)}
                  </span>
                )}
              </div>

              <p className="text-sm text-on-surface-variant leading-relaxed">
                {product.description}
              </p>

              <ul className="flex flex-col gap-1.5 text-xs text-on-surface">
                {product.highlights.map((item) => (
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
                    onClick={onOpenSizeGuide}
                    className="text-xs font-bold text-primary-container hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>Guía de tallas</span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`min-w-10 h-10 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                        selectedSize === sz
                          ? 'bg-badge-new text-on-primary'
                          : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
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
                  className="flex-1 bg-primary-container text-on-primary py-3 px-5 rounded-full font-bold text-sm flex items-center justify-center gap-2 hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Añadir al Carrito · {selectedSize}</span>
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

              <a
                href={buildWhatsAppUrl(whatsappText)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-badge-shipping" />
                <span>Pedir directo por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
