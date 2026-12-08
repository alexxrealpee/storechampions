import React, { useState } from 'react';
import { Check, Heart, ShoppingCart } from 'lucide-react';
import { Product } from '../types/store';
import { formatCOP, formatCOPShort, altFor, sortSizes } from '../utils/format';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  variant?: 'standard' | 'flash-deal';
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, size: string, color?: string) => void;
  onOpenDetail: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  variant = 'standard',
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
  onOpenDetail,
}) => {
  const [selectedSize, setSelectedSize] = useState<string>(product.defaultSize);
  const [selectedColor, setSelectedColor] = useState<string | undefined>(
    product.colors?.[0]?.name
  );
  const [justAdded, setJustAdded] = useState(false);

  // Todas las tallas del producto, en orden (antes se cortaban en 5 y faltaban la 35 o la 44)
  const sizes = sortSizes(product.sizes);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    // En celular la tarjeta no tiene selector de talla: se abre la ficha para elegirla
    if (soldOut || window.matchMedia('(max-width: 639px)').matches) return onOpenDetail(product);
    onAddToCart(product, selectedSize, selectedColor);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  const isFlash = variant === 'flash-deal' || Boolean(product.discountPercent);

  const hasPriceRange =
    product.priceRange ?? (!!product.variants && new Set(product.variants.map((v) => v.price)).size > 1);
  const soldOut = product.inStock === false;

  return (
    <article className="group w-full bg-surface-card rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col border border-border-subtle/50">
      {/* Image Container */}
      <div
        onClick={() => onOpenDetail(product)}
        className="relative w-full aspect-square bg-surface-container overflow-hidden cursor-pointer"
      >
        {/* Single clean corner tag */}
        {soldOut ? (
          <span className="absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-md text-[10px] uppercase font-extrabold tracking-wider text-on-primary bg-badge-new">
            Agotado
          </span>
        ) : product.badge && (
          <span
            className={`absolute top-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-md text-[10px] uppercase font-extrabold tracking-wider text-on-primary ${
              product.discountPercent || product.badge === 'MÁS VENDIDO'
                ? 'bg-badge-discount'
                : product.badge === 'GAMA ALTA 1.1'
                  ? 'bg-primary-container'
                  : 'bg-badge-new'
            }`}
          >
            {product.badge}
          </span>
        )}

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          className={`absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full backdrop-blur-sm flex items-center justify-center transition-colors cursor-pointer ${
            isWishlisted
              ? 'bg-primary-container text-on-primary'
              : 'bg-surface-card/85 hover:bg-surface-card text-on-surface-variant hover:text-primary-container'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        <ResilientImage
          src={product.image}
          alt={altFor(product)}
          fallbackTitle={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />

        {/* Desktop Hover Quick Size Selector for Standard Cards */}
        {!isFlash && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="hidden sm:flex absolute bottom-2 inset-x-2 bg-surface-card/95 backdrop-blur-sm rounded-xl py-1.5 px-2.5 items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
          >
            <span className="text-[11px] font-semibold text-on-surface-variant self-start pt-0.5">Talla:</span>
            <div className="flex flex-wrap justify-end items-center gap-1">
              {sizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`px-1.5 py-0.5 text-[11px] font-bold rounded transition-colors cursor-pointer tabular-nums ${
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
        )}
      </div>

      {/* Card Body */}
      <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase text-on-surface-variant font-semibold tracking-wide truncate">
            {product.subtitle}
          </p>
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="text-left w-full cursor-pointer"
          >
            <h4 className="font-display text-xs sm:text-sm font-bold text-on-surface uppercase pt-1 line-clamp-2 min-h-[2.6em] leading-[1.3] hover:text-primary-container transition-colors">
              {product.name}
            </h4>
          </button>

          {/* Price Row */}
          <div className="flex items-baseline flex-wrap gap-2 pt-2">
            <span
              className={`font-display text-sm sm:text-base font-extrabold tabular-nums ${
                product.originalPrice ? 'text-badge-discount' : 'text-on-surface'
              }`}
            >
              {hasPriceRange && <span className="font-semibold text-xs text-on-surface-variant mr-1">Desde</span>}
              <span className="hidden sm:inline">{formatCOP(product.price)}</span>
              <span className="sm:hidden">{formatCOPShort(product.price)} COP</span>
            </span>

            {product.originalPrice ? (
              <span className="text-xs line-through text-on-surface-variant tabular-nums">
                {formatCOPShort(product.originalPrice)}
              </span>
            ) : product.freeShipping ? (
              <span className="text-[11px] font-bold text-badge-shipping">Envío Gratis</span>
            ) : null}
          </div>

          {/* Color Swatches (e.g. Oversize Tee) */}
          {product.colors && product.colors.length > 0 && (
            <div className="mt-2.5 flex items-center gap-2">
              <span className="text-[11px] text-on-surface-variant font-semibold">
                {selectedColor}:
              </span>
              <div className="flex items-center gap-1.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    title={c.name}
                    aria-label={`Color ${c.name}`}
                    onClick={() => setSelectedColor(c.name)}
                    style={{ backgroundColor: c.hex }}
                    className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                      selectedColor === c.name
                        ? 'ring-2 ring-offset-1 ring-on-surface scale-110'
                        : 'ring-1 ring-border-subtle'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Always-visible Interactive Size Picker on Flash Deals (or mobile) */}
          {isFlash && (
            <div className="mt-2.5 hidden sm:block">
              <span className="text-[11px] text-on-surface-variant font-semibold block mb-1">
                Talla ({product.sizes[0] === 'M' ? 'Ropa' : 'Col / US'}):
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`min-w-7 h-7 px-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer tabular-nums ${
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
          )}
        </div>

        {/* Action CTA */}
        <button
          type="button"
          onClick={handleAdd}
          className={`w-full h-9 sm:h-10 px-2.5 sm:px-4 rounded-full text-[11px] sm:text-sm font-bold flex items-center justify-center gap-1.5 sm:gap-2 transition-all whitespace-nowrap cursor-pointer shadow-xs active:scale-[0.98] ${
            justAdded
              ? 'bg-badge-shipping text-on-primary'
              : isFlash
                ? 'bg-badge-discount text-on-primary hover:opacity-90'
                : 'bg-badge-new text-on-primary hover:bg-on-surface'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="sm:hidden">Listo ({selectedSize})</span>
              <span className="hidden sm:inline">Agregado ({selectedSize})</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="sm:hidden">{soldOut ? 'Ver detalles' : 'Elegir talla'}</span>
              <span className="hidden sm:inline">{isFlash ? 'Añadir al Carrito' : `Comprar (${selectedSize})`}</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
};
