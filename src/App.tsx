import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Flame,
  Percent,
  RotateCcw,
  SlidersHorizontal,
  Store,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { BrandsSection } from './components/BrandsSection';
import { CartDrawer } from './components/CartDrawer';
import { GamaAltaShowcase } from './components/GamaAltaShowcase';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { TrustAndFooter } from './components/TrustAndFooter';
import { UtilityModals } from './components/UtilityModals';
import {
  INITIAL_ORDERS,
  PRODUCTS,
  PROMO_FLASH_BG,
  PROMO_WHOLESALE_BG,
} from './data/catalog';
import {
  ActiveModal,
  BrandKey,
  CartItem,
  CategorySegment,
  OrderRecord,
  Product,
} from './types/store';
import { ResilientImage } from './components/ResilientImage';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';

const STORAGE_CART_KEY = 'sc_colombia_cart_v1';
const STORAGE_WISHLIST_KEY = 'sc_colombia_wishlist_v1';
const STORAGE_ORDERS_KEY = 'sc_colombia_orders_v1';

export default function App() {
  const catalogRef = useRef<HTMLElement>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategorySegment>('todos');
  const [selectedBrand, setSelectedBrand] = useState<BrandKey | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number>(400000);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WISHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ORDERS_KEY);
      return saved ? JSON.parse(saved) : INITIAL_ORDERS;
    } catch {
      return INITIAL_ORDERS;
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [activeMobileTab, setActiveMobileTab] = useState<
    'inicio' | 'catalogo' | 'marcas' | 'ofertas' | 'cuenta'
  >('inicio');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectCategory = (cat: CategorySegment, shouldScroll = true) => {
    setActiveCategory(cat);
    if (shouldScroll && cat !== 'todos') {
      setTimeout(() => scrollToCatalog(), 60);
    }
  };

  const handleSelectBrand = (brand: BrandKey | null) => {
    setSelectedBrand(brand);
    if (brand) {
      setTimeout(() => scrollToCatalog(), 60);
    }
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleAddToCart = (product: Product, size: string, color?: string) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.product.id === product.id && item.size === size && item.color === color
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + 1 };
        return updated;
      }
      return [...prev, { product, size, color, quantity: 1 }];
    });
  };

  const handleUpdateQty = (
    productId: string,
    size: string,
    color: string | undefined,
    delta: number
  ) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId && item.size === size && item.color === color) {
            return { ...item, quantity: item.quantity + delta };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (productId: string, size: string, color?: string) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(item.product.id === productId && item.size === size && item.color === color)
      )
    );
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const newArrivals = useMemo(() => PRODUCTS.filter((p) => p.isNewArrival), []);
  const flashDeals = useMemo(() => PRODUCTS.filter((p) => p.isFlashDeal), []);

  const isFiltering =
    activeCategory !== 'todos' ||
    selectedBrand !== null ||
    searchQuery.trim().length > 0 ||
    maxPrice < 400000 ||
    sortBy !== 'featured';

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      const matchCategory =
        activeCategory === 'todos' || p.categories.includes(activeCategory);
      const matchBrand = !selectedBrand || p.brandKey === selectedBrand;
      const matchPrice = p.price <= maxPrice;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q);
      return matchCategory && matchBrand && matchPrice && matchSearch;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'discount')
      return [...list].sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    return list;
  }, [activeCategory, selectedBrand, maxPrice, searchQuery, sortBy]);

  const resetAllFilters = () => {
    setActiveCategory('todos');
    setSelectedBrand(null);
    setSearchQuery('');
    setMaxPrice(400000);
    setSortBy('featured');
  };

  const handleMobileTabClick = (
    tab: 'inicio' | 'catalogo' | 'marcas' | 'ofertas' | 'cuenta'
  ) => {
    setActiveMobileTab(tab);
    if (tab === 'inicio') {
      resetAllFilters();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (tab === 'catalogo') {
      setActiveCategory('todos');
      scrollToCatalog();
    } else if (tab === 'marcas') {
      document.getElementById('marcas')?.scrollIntoView({ behavior: 'smooth' });
    } else if (tab === 'ofertas') {
      handleSelectCategory('ofertas', true);
    } else if (tab === 'cuenta') {
      setActiveModal({ type: 'account' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-bg text-on-surface">
      <Header
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
        }}
        activeCategory={activeCategory}
        onSelectCategory={(cat) => handleSelectCategory(cat, true)}
        wishlistCount={wishlistIds.length}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setActiveModal({ type: 'wishlist' })}
        onOpenTracking={() => setActiveModal({ type: 'tracking' })}
        onOpenAccount={() => setActiveModal({ type: 'account' })}
        onOpenFilters={() => {
          setShowFiltersPanel((v) => !v);
          scrollToCatalog();
        }}
        onLogoClick={() => {
          resetAllFilters();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Main Content */}
      <main className="w-full md:pt-[116px] flex-1">
        <HeroSection
          onExploreCatalog={scrollToCatalog}
          onOpenWholesale={() => setActiveModal({ type: 'wholesale' })}
        />

        <BrandsSection
          selectedBrand={selectedBrand}
          onSelectBrand={handleSelectBrand}
          onComingSoonBrand={(brandName) =>
            setActiveModal({ type: 'coming-soon', brandName })
          }
          activeCategory={activeCategory}
          onSelectCategory={(cat) => handleSelectCategory(cat, false)}
          onOpenAllBrands={() => setActiveModal({ type: 'all-brands' })}
        />

        {/* Conditional Filtered Catalog View (shown prominently when user searches, selects a brand, or applies a category filter) */}
        <section
          ref={catalogRef}
          id="catalogo"
          className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 w-full flex flex-col gap-5"
        >
          {/* Optional Price & Sort Toolbar */}
          {(isFiltering || showFiltersPanel) && (
            <div className="bg-surface-card rounded-2xl p-4 sm:p-5 border border-border-subtle shadow-xs flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-primary-container">
                    Catálogo Store Champions
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-on-surface uppercase">
                    {filteredCatalog.length}{' '}
                    {filteredCatalog.length === 1 ? 'Referencia encontrada' : 'Referencias encontradas'}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFiltersPanel((v) => !v)}
                    className="px-3.5 py-2 rounded-full bg-surface-container hover:bg-surface-container-high text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Filtrar precio</span>
                  </button>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Ordenar catálogo"
                    className="px-3.5 py-2 rounded-full bg-surface-container text-xs font-bold text-on-surface focus:outline-none cursor-pointer"
                  >
                    <option value="featured">Orden: Destacados</option>
                    <option value="price-asc">Precio: Menor a Mayor</option>
                    <option value="price-desc">Precio: Mayor a Menor</option>
                    <option value="discount">Mayor Descuento</option>
                  </select>

                  {isFiltering && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="px-3.5 py-2 rounded-full bg-primary-fixed text-primary text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Limpiar</span>
                    </button>
                  )}
                </div>
              </div>

              {showFiltersPanel && (
                <div className="pt-3 border-t border-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 max-w-md">
                    <span className="text-xs font-bold whitespace-nowrap">
                      Precio máximo:
                    </span>
                    <input
                      type="range"
                      min={100000}
                      max={400000}
                      step={10000}
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(Number(e.target.value))}
                      className="w-full accent-primary-container cursor-pointer"
                    />
                    <span className="font-mono text-xs font-bold tabular-nums whitespace-nowrap">
                      ${(maxPrice / 1000).toFixed(0)}k
                    </span>
                  </div>
                </div>
              )}

              {filteredCatalog.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center gap-2">
                  <p className="font-display font-bold text-base text-on-surface">
                    No encontramos modelos con esos filtros
                  </p>
                  <p className="text-xs text-on-surface-variant">
                    Prueba ajustando el rango de precio o seleccionando otra categoría.
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="mt-2 px-5 py-2 rounded-full bg-badge-new text-on-primary text-xs font-bold cursor-pointer"
                  >
                    Ver todos los modelos
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 pt-2">
                  {filteredCatalog.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      variant={product.isFlashDeal ? 'flash-deal' : 'standard'}
                      isWishlisted={wishlistIds.includes(product.id)}
                      onToggleWishlist={handleToggleWishlist}
                      onAddToCart={handleAddToCart}
                      onOpenDetail={(p) => setActiveModal({ type: 'product', product: p })}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* SECTION 1: Modelos Nuevos (Golden Goose 1.1 & Sneakers) */}
        {!isFiltering && (
          <>
            <section className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 w-full flex flex-col gap-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-primary-container text-xs uppercase tracking-widest font-bold">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Nuevos Lanzamientos en Catálogo</span>
                  </div>
                  <h3 className="font-display text-lg sm:text-2xl text-on-surface uppercase tracking-tight font-extrabold pt-0.5">
                    Modelos Nuevos: Golden Goose 1.1 &amp; Sneakers
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('gama-alta', true)}
                  className="flex items-center gap-1 text-xs sm:text-sm font-bold text-primary-container hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Ver Todo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                {newArrivals.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    variant="standard"
                    isWishlisted={wishlistIds.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                    onOpenDetail={(p) => setActiveModal({ type: 'product', product: p })}
                  />
                ))}
              </div>
            </section>

            {/* Split Promotional Banners (Desktop 2-col / Mobile Flash Callout) */}
            <section className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 w-full">
              {/* Mobile Callout */}
              <button
                type="button"
                onClick={() => handleSelectCategory('ofertas', true)}
                className="md:hidden w-full bg-gradient-to-r from-primary to-badge-discount text-on-primary rounded-2xl p-4 flex items-center justify-between shadow-lg text-left"
              >
                <div className="flex flex-col gap-0.5 max-w-[72%]">
                  <span className="bg-surface/20 text-surface text-[10px] uppercase font-black px-2 py-0.5 rounded w-fit">
                    Temporada 2026
                  </span>
                  <h4 className="font-display text-lg uppercase font-extrabold leading-tight text-surface mt-1">
                    Hasta 20% OFF en Ofertas
                  </h4>
                  <p className="text-xs text-surface-container-high">
                    Precios especiales por tiempo limitado.
                  </p>
                </div>
                <div className="w-14 h-14 rounded-full bg-surface text-primary flex flex-col items-center justify-center shadow-md shrink-0">
                  <span className="font-display text-sm font-black leading-none tabular-nums">
                    -20%
                  </span>
                  <span className="text-[9px] uppercase font-bold">HOT</span>
                </div>
              </button>

              {/* Desktop 2-col Promo Banners */}
              <div className="hidden md:grid grid-cols-2 gap-6">
                <div className="relative rounded-2xl overflow-hidden bg-primary-container text-on-primary p-8 sm:p-10 flex flex-col justify-between min-h-[250px] shadow-md group">
                  <ResilientImage
                    src={PROMO_FLASH_BG}
                    alt="Ofertas de temporada Store Champions"
                    className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-multiply group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="relative z-10 flex flex-col gap-2 max-w-md">
                    <span className="bg-surface-card text-badge-discount px-3 py-1 rounded-md text-[11px] uppercase tracking-widest font-extrabold w-fit shadow-xs">
                      HASTA 20% OFF
                    </span>
                    <h3 className="font-display text-2xl uppercase font-extrabold text-on-primary tracking-tight pt-1">
                      Ofertas de Temporada Flash
                    </h3>
                    <p className="text-sm text-on-primary-container leading-relaxed">
                      Aprovecha precios especiales en calzado Adidas Samba, Tokyo y Zpecial con
                      envío nacional incluido.
                    </p>
                  </div>
                  <div className="relative z-10 pt-4">
                    <button
                      type="button"
                      onClick={() => handleSelectCategory('ofertas', true)}
                      className="inline-flex items-center gap-2 bg-surface-card text-on-surface px-6 py-3 rounded-full text-sm font-bold shadow-xs hover:bg-surface-container transition-colors cursor-pointer"
                    >
                      <span>Ver Rebajas Activas</span>
                      <ArrowRight className="w-4 h-4 text-primary-container" />
                    </button>
                  </div>
                </div>

                <div className="relative rounded-2xl overflow-hidden bg-on-surface text-on-primary p-8 sm:p-10 flex flex-col justify-between min-h-[250px] shadow-md group">
                  <ResilientImage
                    src={PROMO_WHOLESALE_BG}
                    alt="Bodega de ventas al por mayor Store Champions"
                    className="absolute inset-0 w-full h-full object-cover opacity-20 group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="relative z-10 flex flex-col gap-2 max-w-md">
                    <span className="bg-surface-card text-on-surface px-3 py-1 rounded-md text-[11px] uppercase tracking-widest font-extrabold w-fit shadow-xs flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" />
                      MÁRGENES +40%
                    </span>
                    <h3 className="font-display text-2xl uppercase font-extrabold text-on-primary tracking-tight pt-1">
                      Ventas al Mayor &amp; Distribuidores
                    </h3>
                    <p className="text-sm text-surface-container leading-relaxed">
                      Inicia o escala tu negocio de zapatillas y streetwear en cualquier ciudad del
                      país con soporte logístico prioritario.
                    </p>
                  </div>
                  <div className="relative z-10 pt-4">
                    <button
                      type="button"
                      onClick={() => setActiveModal({ type: 'wholesale' })}
                      className="inline-flex items-center gap-2 bg-surface-card text-on-surface px-6 py-3 rounded-full text-sm font-bold shadow-xs hover:bg-surface-container transition-colors cursor-pointer"
                    >
                      <Store className="w-4 h-4" />
                      <span>Contactar Mayoristas</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* SECTION 2: Ofertas Activas con Descuento */}
            <section className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 w-full flex flex-col gap-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-badge-discount text-xs uppercase tracking-widest font-bold">
                    <Flame className="w-4 h-4" />
                    <span>Descuentos Inmediatos</span>
                  </div>
                  <h3 className="font-display text-lg sm:text-2xl text-on-surface uppercase tracking-tight font-extrabold pt-0.5">
                    Ofertas Activas con Descuento
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('ofertas', true)}
                  className="flex items-center gap-1 text-xs sm:text-sm font-bold text-primary-container hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Ver Todas las Ofertas</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
                {flashDeals.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    variant="flash-deal"
                    isWishlisted={wishlistIds.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                    onOpenDetail={(p) => setActiveModal({ type: 'product', product: p })}
                  />
                ))}
              </div>

              <div className="md:hidden mt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => handleSelectCategory('ofertas', true)}
                  className="px-6 py-2.5 rounded-full bg-badge-discount text-on-primary text-xs uppercase tracking-wide flex items-center gap-2 shadow-md font-bold"
                >
                  <Percent className="w-4 h-4" />
                  <span>Ver Todas las Ofertas</span>
                </button>
              </div>
            </section>

            {/* SECTION 3: Sneakers Importados & Destacados */}
            <section className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 w-full flex flex-col gap-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-on-surface-variant text-xs uppercase tracking-widest font-bold">
                    <span>Nike · Jordan · New Balance · On Cloud</span>
                  </div>
                  <h3 className="font-display text-lg sm:text-2xl text-on-surface uppercase tracking-tight font-extrabold pt-0.5">
                    Tenis Importados &amp; Streetwear
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('importados', true)}
                  className="flex items-center gap-1 text-xs sm:text-sm font-bold text-primary-container hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explorar Catálogo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {PRODUCTS.filter((p) => !p.isNewArrival && !p.isFlashDeal).map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    variant="standard"
                    isWishlisted={wishlistIds.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                    onOpenDetail={(p) => setActiveModal({ type: 'product', product: p })}
                  />
                ))}
              </div>
            </section>
          </>
        )}

        <GamaAltaShowcase
          onExploreGamaAlta={() => handleSelectCategory('gama-alta', true)}
          onSelectShowcaseBrand={(brandKey) => {
            if (brandKey === 'balenciaga' || brandKey === 'gucci' || brandKey === 'dior') {
              handleSelectCategory('gama-alta', true);
            } else {
              handleSelectBrand(brandKey);
            }
          }}
        />

        <TrustAndFooter
          onSelectCategory={(cat) => handleSelectCategory(cat, true)}
          onOpenModal={(m) => setActiveModal(m)}
          onOpenCart={() => setIsCartOpen(true)}
          activeMobileTab={activeMobileTab}
          onMobileTabClick={handleMobileTabClick}
        />
      </main>

      {/* Modals & Drawers */}
      {activeModal?.type === 'product' && (
        <ProductDetailModal
          product={activeModal.product}
          isWishlisted={wishlistIds.includes(activeModal.product.id)}
          onToggleWishlist={handleToggleWishlist}
          onAddToCart={handleAddToCart}
          onOpenSizeGuide={() => setActiveModal({ type: 'size-guide' })}
          onClose={() => setActiveModal(null)}
        />
      )}

      <UtilityModals
        modal={activeModal}
        orders={orders}
        wishlistIds={wishlistIds}
        onClose={() => setActiveModal(null)}
        onToggleWishlist={handleToggleWishlist}
        onSelectProduct={(p) => setActiveModal({ type: 'product', product: p })}
        onSelectBrand={(b) => handleSelectBrand(b)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onOrderCreated={(newOrder) => setOrders((prev) => [newOrder, ...prev])}
        onTrackOrder={(orderId) => setActiveModal({ type: 'tracking', initialCode: orderId })}
      />
    </div>
  );
}
