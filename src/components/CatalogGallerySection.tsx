import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Heart,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Truck,
  X,
} from 'lucide-react';
import { useCatalog } from '../data/catalogStore';
import { BrandKey, CategorySegment, Product } from '../types/store';
import { formatCOPShort } from '../utils/format';
import { ResilientImage } from './ResilientImage';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';

interface CatalogGallerySectionProps {
  activeCategory: CategorySegment;
  onSelectCategory: (cat: CategorySegment) => void;
  selectedBrand: BrandKey | null;
  onSelectBrand: (brand: BrandKey | null) => void;
  searchQuery: string;
  maxPrice: number;
  onMaxPriceChange: (price: number) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, size: string, color?: string) => void;
  onOpenDetail: (product: Product) => void;
  onOpenSizeGuide: () => void;
  onResetGlobalFilters: () => void;
}

const STYLE_TAGS = ['Drop Limitado', 'Running', 'Baloncesto', 'Trail', 'Archivo', 'Gama Alta 1.1', 'Streetwear'];
const EUR_SIZES = ['36', '37', '38', '39', '40', '41', '42', '43'];
const COLORWAY_OPTIONS = [
  { name: 'Negro', hex: '#111111' },
  { name: 'Blanco', hex: '#ffffff' },
  { name: 'Rojo', hex: '#c8102e' },
  { name: 'Gris', hex: '#9ca3af' },
  { name: 'Crema', hex: '#e7dcc8' },
  { name: 'Azul', hex: '#1d4ed8' },
  { name: 'Rosa', hex: '#f472b6' },
];

export const CatalogGallerySection: React.FC<CatalogGallerySectionProps> = ({
  activeCategory,
  onSelectCategory,
  selectedBrand,
  onSelectBrand,
  searchQuery,
  maxPrice,
  onMaxPriceChange,
  sortBy,
  onSortChange,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onOpenDetail,
  onOpenSizeGuide,
  onResetGlobalFilters,
}) => {
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColorway, setSelectedColorway] = useState<string | null>(null);
  const [onlyFreeShipping, setOnlyFreeShipping] = useState(false);
  const [onlyGamaAlta, setOnlyGamaAlta] = useState(false);
  const [onlyDiscounted, setOnlyDiscounted] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const { products: PRODUCTS, full: catalogReady, total: catalogTotal } = useCatalog();

  const brandCounts = useMemo(() => {
    const map = new Map<BrandKey, { label: string; count: number }>();
    for (const p of PRODUCTS) {
      const existing = map.get(p.brandKey);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(p.brandKey, { label: p.brand, count: 1 });
      }
    }
    return Array.from(map.entries());
  }, [PRODUCTS]);

  const categoryCounts = useMemo(
    () => ({
      hombre: PRODUCTS.filter((p) => p.categories.includes('hombre')).length,
      dama: PRODUCTS.filter((p) => p.categories.includes('dama')).length,
      unisex: PRODUCTS.filter((p) => p.categories.includes('unisex')).length,
    }),
    [PRODUCTS]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      const matchCat = activeCategory === 'todos' || p.categories.includes(activeCategory);
      const matchBrand = !selectedBrand || p.brandKey === selectedBrand;
      const matchPrice = p.price <= maxPrice;
      const matchStyle = !selectedStyle || Boolean(p.styleTags?.includes(selectedStyle));
      const matchSize = !selectedSize || p.sizes.includes(selectedSize);
      const matchColor = !selectedColorway || Boolean(p.colorway?.includes(selectedColorway));
      const matchShipping = !onlyFreeShipping || Boolean(p.freeShipping);
      const matchGamaAlta = !onlyGamaAlta || p.qualityTier === 'Gama Alta 1.1';
      const matchDiscount = !onlyDiscounted || Boolean(p.discountPercent);
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        (p.sku ?? '').toLowerCase().includes(q);

      return (
        matchCat &&
        matchBrand &&
        matchPrice &&
        matchStyle &&
        matchSize &&
        matchColor &&
        matchShipping &&
        matchGamaAlta &&
        matchDiscount &&
        matchSearch
      );
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'discount')
      return [...list].sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    return list;
  }, [
    PRODUCTS,
    activeCategory,
    selectedBrand,
    maxPrice,
    selectedStyle,
    selectedSize,
    selectedColorway,
    onlyFreeShipping,
    onlyGamaAlta,
    onlyDiscounted,
    searchQuery,
    sortBy,
  ]);

  // Se muestran por tandas: 24 y luego más al bajar (con 1.800+ productos no se dibujan todos)
  const PAGE_SIZE = 24;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => setVisibleCount(PAGE_SIZE), [filteredProducts]);
  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const remaining = filteredProducts.length - visibleProducts.length;
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || remaining <= 0 || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setVisibleCount((c) => c + PAGE_SIZE);
      },
      { rootMargin: '800px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [remaining, visibleCount]);


  const activeLocalFilterCount =
    (activeCategory !== 'todos' ? 1 : 0) +
    (selectedBrand ? 1 : 0) +
    (selectedStyle ? 1 : 0) +
    (selectedSize ? 1 : 0) +
    (selectedColorway ? 1 : 0) +
    (maxPrice < 400000 ? 1 : 0) +
    (onlyFreeShipping ? 1 : 0) +
    (onlyGamaAlta ? 1 : 0) +
    (onlyDiscounted ? 1 : 0);

  const resetAll = () => {
    setSelectedStyle(null);
    setSelectedSize(null);
    setSelectedColorway(null);
    setOnlyFreeShipping(false);
    setOnlyGamaAlta(false);
    setOnlyDiscounted(false);
    onResetGlobalFilters();
  };

  const handleQuickBuy = (e: React.MouseEvent, product: Product) => {
    e.stopPropagation();
    const chosenSize =
      selectedSize && product.sizes.includes(selectedSize) ? selectedSize : product.defaultSize;
    onAddToCart(product, chosenSize, product.colors?.[0]?.name);
    setAddedId(product.id);
    setTimeout(() => setAddedId((prev) => (prev === product.id ? null : prev)), 1200);
  };

  const renderFilterContent = () => (
    <div className="flex flex-col gap-5">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b border-border-subtle pb-3">
        <div className="flex items-center gap-2 font-display font-extrabold text-sm uppercase tracking-tight text-[#111111]">
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filtros</span>
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="text-[11px] font-bold uppercase tracking-wider text-secondary hover:text-[#111111] underline cursor-pointer"
        >
          Reset
        </button>
      </div>

      {/* Categoría & Género */}
      <div className="flex flex-col gap-2">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-secondary">
          Categoría &amp; Género
        </span>
        <div className="flex flex-col gap-1.5">
          {[
            { id: 'hombre' as const, label: 'Hombre', count: categoryCounts.hombre },
            { id: 'dama' as const, label: 'Mujer / Dama', count: categoryCounts.dama },
            { id: 'unisex' as const, label: 'Unisex / Collabs', count: categoryCounts.unisex },
          ].map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(isActive ? 'todos' : cat.id)}
                className={`w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#111111] border-border-subtle hover:border-[#111111]'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums ${
                    isActive ? 'bg-primary-container text-white' : 'text-secondary'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Style chips */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {STYLE_TAGS.map((tag) => {
            const active = selectedStyle === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedStyle(active ? null : tag)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-secondary border-border-subtle hover:border-[#111111] hover:text-[#111111]'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Talla (EUR) */}
      <div className="flex flex-col gap-2 pt-2 border-t border-border-subtle">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-secondary">
            Talla (EUR / COL)
          </span>
          <button
            type="button"
            onClick={onOpenSizeGuide}
            className="text-[10px] font-extrabold uppercase tracking-wider text-primary-container hover:underline cursor-pointer"
          >
            Guía Tallas
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {EUR_SIZES.map((sz) => {
            const active = selectedSize === sz;
            return (
              <button
                key={sz}
                type="button"
                onClick={() => setSelectedSize(active ? null : sz)}
                className={`py-1.5 rounded-lg border text-center flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111111] text-white border-[#111111]'
                    : 'bg-white text-[#111111] border-border-subtle hover:border-[#111111]'
                }`}
              >
                <span className={`text-[8px] font-bold uppercase ${active ? 'text-white/75' : 'text-secondary'}`}>
                  EUR
                </span>
                <span className="text-xs font-extrabold tabular-nums leading-tight">{sz}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Rango de Precio (COP) */}
      <div className="flex flex-col gap-2.5 pt-2 border-t border-border-subtle">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-secondary">
          Rango de Precio (COP)
        </span>
        <input
          type="range"
          min={90000}
          max={400000}
          step={10000}
          value={maxPrice}
          onChange={(e) => onMaxPriceChange(Number(e.target.value))}
          aria-label="Filtrar por precio máximo"
          className="w-full accent-[#111111] cursor-pointer"
        />
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-border-subtle bg-neutral-50 px-2.5 py-1.5 text-center">
            <span className="block text-[9px] font-bold text-secondary uppercase">Mín</span>
            <span className="font-mono text-xs font-extrabold text-[#111111] tabular-nums">
              $89.900
            </span>
          </div>
          <div className="rounded-lg border border-border-subtle bg-neutral-50 px-2.5 py-1.5 text-center">
            <span className="block text-[9px] font-bold text-secondary uppercase">Máx</span>
            <span className="font-mono text-xs font-extrabold text-[#111111] tabular-nums">
              {formatCOPShort(maxPrice)}
            </span>
          </div>
        </div>
      </div>

      {/* Colorway */}
      <div className="flex flex-col gap-2 pt-2 border-t border-border-subtle">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-secondary">
          Colorway
        </span>
        <div className="flex flex-wrap gap-2">
          {COLORWAY_OPTIONS.map((c) => {
            const active = selectedColorway === c.name;
            return (
              <button
                key={c.name}
                type="button"
                title={c.name}
                aria-label={`Color ${c.name}`}
                onClick={() => setSelectedColorway(active ? null : c.name)}
                style={{ backgroundColor: c.hex }}
                className={`w-7 h-7 rounded-md border transition-transform cursor-pointer flex items-center justify-center ${
                  active
                    ? 'ring-2 ring-offset-2 ring-[#111111] scale-105 border-[#111111]'
                    : 'border-black/20 hover:scale-105'
                }`}
              >
                {active && (
                  <Check
                    className={`w-3.5 h-3.5 ${
                      c.name === 'Blanco' || c.name === 'Crema' ? 'text-[#111111]' : 'text-white'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Marca & Diseñador */}
      <div className="flex flex-col gap-2 pt-2 border-t border-border-subtle">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-secondary">
          Marca &amp; Diseñador
        </span>
        <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
          {brandCounts.map(([key, info]) => {
            const checked = selectedBrand === key;
            return (
              <label
                key={key}
                className="flex items-center justify-between text-xs cursor-pointer py-0.5 hover:text-[#111111]"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onSelectBrand(checked ? null : key)}
                    className="rounded border-border-subtle accent-[#111111] cursor-pointer"
                  />
                  <span className={checked ? 'font-bold text-[#111111]' : 'text-on-surface-variant'}>
                    {info.label}
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-secondary tabular-nums">
                  {info.count}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Disponibilidad */}
      <div className="flex flex-col gap-2 pt-2 border-t border-border-subtle">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-secondary">
          Disponibilidad
        </span>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={onlyFreeShipping}
            onChange={(e) => setOnlyFreeShipping(e.target.checked)}
            className="rounded border-border-subtle accent-[#111111] cursor-pointer"
          />
          <span>Solo Envío Gratis</span>
        </label>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={onlyGamaAlta}
            onChange={(e) => setOnlyGamaAlta(e.target.checked)}
            className="rounded border-border-subtle accent-[#111111] cursor-pointer"
          />
          <span>Edición Limitada / Gama Alta 1.1</span>
        </label>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={onlyDiscounted}
            onChange={(e) => setOnlyDiscounted(e.target.checked)}
            className="rounded border-border-subtle accent-[#111111] cursor-pointer"
          />
          <span>En Rebaja Especial</span>
        </label>
      </div>

      {/* Sidebar Bottom Actions */}
      <div className="flex flex-col gap-2 pt-2">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          className="w-full py-2.5 rounded-lg bg-[#111111] text-white text-xs font-extrabold uppercase tracking-wide hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          Ver Resultados ({filteredProducts.length})
        </button>
        <button
          type="button"
          onClick={resetAll}
          className="w-full py-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-[#111111] text-[11px] font-bold uppercase tracking-wide transition-colors cursor-pointer"
        >
          Limpiar Todos
        </button>
      </div>
    </div>
  );

  return (
    <section
      id="galeria-catalogo"
      className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 w-full flex flex-col gap-5"
    >
      <div className="flex items-start gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-[260px] shrink-0 bg-surface-card border border-border-subtle rounded-2xl p-4 shadow-xs sticky top-[128px]">
          {renderFilterContent()}
        </aside>

        {/* Main Gallery Area */}
        <div className="flex-1 min-w-0 flex flex-col gap-4">
          {/* Top Black Express Shipping Banner */}
          <div className="rounded-2xl bg-[#111111] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-1.5 bg-primary-container text-white px-2.5 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider w-fit">
                <Truck className="w-3 h-3" />
                Despacho Express Colombia
              </span>
              <h3 className="font-display text-lg sm:text-2xl font-black uppercase tracking-tight leading-tight">
                Envío Gratis a Toda Colombia
              </h3>
              <p className="text-xs text-neutral-300">
                En referencias seleccionadas y pedidos superiores a $250.000 COP.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setOnlyFreeShipping((prev) => !prev)}
              className={`px-5 py-2.5 rounded-lg text-xs font-extrabold uppercase tracking-wide transition-colors shrink-0 cursor-pointer ${
                onlyFreeShipping
                  ? 'bg-primary-container text-white'
                  : 'bg-white hover:bg-neutral-100 text-[#111111]'
              }`}
            >
              {onlyFreeShipping ? 'Viendo Envío Gratis ✓' : 'Ver Selección'}
            </button>
          </div>

          {/* Mobile Filter Trigger + Sort Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-surface-card border border-border-subtle rounded-xl px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                className="lg:hidden px-3 py-1.5 rounded-lg bg-[#111111] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filtros</span>
                {activeLocalFilterCount > 0 && (
                  <span className="bg-primary-container text-white px-1.5 rounded text-[10px] font-extrabold">
                    {activeLocalFilterCount}
                  </span>
                )}
              </button>

              <span className="text-xs font-bold text-[#111111] tabular-nums" aria-live="polite">
                {catalogReady ? (
                  <>
                    {filteredProducts.length} {filteredProducts.length === 1 ? 'modelo' : 'modelos'} en galería
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-secondary">
                    <span className="w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin" />
                    Cargando {catalogTotal.toLocaleString('es-CO')} modelos…
                  </span>
                )}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {activeLocalFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="text-xs font-bold text-primary-container hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Limpiar</span>
                </button>
              )}

              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                aria-label="Ordenar galería"
                className="px-3 py-1.5 rounded-lg bg-neutral-100 text-xs font-bold text-[#111111] border border-border-subtle focus:outline-none cursor-pointer"
              >
                <option value="featured">Destacados</option>
                <option value="price-asc">Precio: Menor a Mayor</option>
                <option value="price-desc">Precio: Mayor a Menor</option>
                <option value="discount">Mayor Descuento</option>
              </select>
            </div>
          </div>

          {/* Gallery Cards Grid */}
          {!catalogReady && filteredProducts.length === 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="bg-surface-card border border-border-subtle rounded-2xl overflow-hidden">
                  <div className="aspect-square bg-surface-container animate-pulse" />
                  <div className="p-3 flex flex-col gap-2">
                    <span className="h-3 w-4/5 rounded bg-surface-container animate-pulse" />
                    <span className="h-3 w-2/5 rounded bg-surface-container animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-surface-card border border-border-subtle rounded-2xl p-10 text-center flex flex-col items-center gap-2">
              <p className="font-display font-bold text-base text-[#111111]">
                No encontramos zapatillas con esos filtros
              </p>
              <p className="text-xs text-secondary">
                Prueba limpiando la talla, color o ajustando el rango de precio.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-2 px-5 py-2 rounded-lg bg-[#111111] text-white text-xs font-bold uppercase cursor-pointer"
              >
                Ver toda la galería
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
              {visibleProducts.map((product) => {
                const isWishlisted = wishlistIds.includes(product.id);
                const isAdded = addedId === product.id;
                const tag = product.availabilityTag || 'ESENCIAL';
                return (
                  <article
                    key={product.id}
                    className="group rounded-xl border border-border-subtle bg-surface-card overflow-hidden flex flex-col shadow-xs hover:shadow-md transition-all"
                  >
                    {/* Tall Editorial Photo */}
                    <div
                      onClick={() => onOpenDetail(product)}
                      className="relative w-full aspect-[4/5] bg-neutral-100 overflow-hidden cursor-pointer"
                    >
                      {product.badge && (
                        <span
                          className={`absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide text-white ${
                            product.discountPercent || product.badge === 'MÁS VENDIDO'
                              ? 'bg-badge-discount'
                              : 'bg-[#111111]'
                          }`}
                        >
                          {product.badge}
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWishlist(product.id);
                        }}
                        aria-label={isWishlisted ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                        className={`absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors cursor-pointer ${
                          isWishlisted
                            ? 'bg-primary-container text-white'
                            : 'bg-white/95 text-[#111111] hover:text-primary-container'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                      </button>

                      <ResilientImage
                        src={product.image}
                        alt={product.name}
                        fallbackTitle={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    {/* Card Details */}
                    <div className="p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 flex-1">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider">
                          <span className="text-secondary truncate">{product.brand}</span>
                          <span
                            className={`shrink-0 ${
                              tag === 'ÚLTIMOS PARES' ? 'text-badge-discount' : 'text-[#111111]'
                            }`}
                          >
                            {tag}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenDetail(product)}
                          className="text-left w-full cursor-pointer"
                        >
                          <h4 className="font-display text-xs sm:text-sm font-extrabold uppercase text-[#111111] line-clamp-1 pt-1 group-hover:text-primary-container transition-colors">
                            {product.name}
                          </h4>
                        </button>
                      </div>

                      <div className="flex items-end justify-between gap-2 pt-0.5">
                        <div className="flex flex-col leading-none min-w-0">
                          {product.originalPrice && (
                            <span className="text-[10px] sm:text-[11px] line-through text-secondary tabular-nums mb-0.5">
                              {formatCOPShort(product.originalPrice)}
                            </span>
                          )}
                          <span
                            className={`font-display text-sm sm:text-base font-black tabular-nums ${
                              product.originalPrice ? 'text-badge-discount' : 'text-[#111111]'
                            }`}
                          >
                            {formatCOPShort(product.price)}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleQuickBuy(e, product)}
                          className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-md text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide flex items-center gap-1 shrink-0 transition-colors cursor-pointer ${
                            isAdded
                              ? 'bg-primary-container text-white'
                              : 'bg-[#111111] hover:bg-neutral-800 text-white'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3 h-3 shrink-0" />
                              <span>Listo</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3 h-3 shrink-0" />
                              <span>Comprar</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {remaining > 0 && (
            <div ref={sentinelRef} className="flex flex-col items-center gap-2 pt-6 pb-2 [overflow-anchor:none]">
              <p className="text-xs text-secondary tabular-nums">
                Mostrando {visibleProducts.length} de {filteredProducts.length}
              </p>
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="px-6 py-2.5 rounded-full border border-[#111111] text-xs font-bold text-[#111111] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
              >
                Cargar más ({remaining > PAGE_SIZE ? PAGE_SIZE : remaining} de {remaining} restantes)
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs flex justify-start"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[86%] max-w-xs h-full bg-white p-4 overflow-y-auto shadow-2xl flex flex-col"
          >
            <div className="flex justify-end pb-1">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Cerrar filtros"
                className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderFilterContent()}
          </div>
        </div>
      )}
    </section>
  );
};
