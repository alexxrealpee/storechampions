import { priceFor } from './utils/format';
import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Flame,
  Percent,
  Store,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { BrandsSection } from './components/BrandsSection';
import { CatalogGallerySection } from './components/CatalogGallerySection';
import { GamaAltaShowcase } from './components/GamaAltaShowcase';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ProductCard } from './components/ProductCard';
import { TrustAndFooter } from './components/TrustAndFooter';
import { ensureFullCatalog, hasDetail, loadProductDetail, prefetchFullCatalogWhenIdle, useCatalog } from './data/catalogStore';
import {
  BRAND_CARDS,
  GAMA_ALTA_SHOWCASE,
  INITIAL_ORDERS,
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

// Ventanas que no se ven al abrir la página: se descargan aparte para que el inicio cargue más rápido
const cargarDetalle = () => import('./components/ProductDetailModal');
const ProductDetailModal = lazy(() => cargarDetalle().then((m) => ({ default: m.ProductDetailModal })));
const CartDrawer = lazy(() => import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer })));
const UtilityModals = lazy(() => import('./components/UtilityModals').then((m) => ({ default: m.UtilityModals })));

const BRAND_KEYS_TIENDA = new Set<BrandKey>([...BRAND_CARDS.map((b) => b.key), ...GAMA_ALTA_SHOWCASE.map((g) => g.key)]);
import { ResilientImage } from './components/ResilientImage';
import { ReviewsSection } from './components/ReviewsSection';
import { VideoSection } from './components/VideoSection';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'discount';
type AppPage = 'home' | 'catalog';

const STORAGE_CART_KEY = 'sc_colombia_cart_v1';
const STORAGE_WISHLIST_KEY = 'sc_colombia_wishlist_v1';
const STORAGE_ORDERS_KEY = 'sc_colombia_orders_v1';

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>(() =>
    window.location.hash === '#/catalogo' ? 'catalog' : 'home'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CategorySegment>('todos');
  const [selectedBrand, setSelectedBrand] = useState<BrandKey | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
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

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentPage(window.location.hash === '#/catalogo' ? 'catalog' : 'home');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateToPage = (page: AppPage) => {
    const changing = page !== currentPage;
    setCurrentPage(page);
    const targetHash = page === 'catalog' ? '#/catalogo' : '#/inicio';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setActiveMobileTab(page === 'catalog' ? 'catalogo' : 'inicio');
    // Al cambiar de página se salta arriba al instante (con animación el catálogo cargaría tandas de más)
    window.scrollTo({ top: 0, behavior: changing ? ('instant' as ScrollBehavior) : 'smooth' });
  };

  const handleSelectCategory = (cat: CategorySegment, openCatalogPage = true) => {
    setActiveCategory(cat);
    if (openCatalogPage) {
      navigateToPage('catalog');
    }
  };

  const handleSelectBrand = (brand: BrandKey | null) => {
    setSelectedBrand(brand);
    if (brand) {
      navigateToPage('catalog');
    }
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleAddToCart = (summary: Product, size: string, color?: string) => {
    setActiveModal(null);
    setIsCartOpen(true);
    // Desde la tarjeta llega la versión liviana: se trae la ficha (precio por talla) antes de agregarla
    if (hasDetail(summary)) addToCart(summary, size, color);
    else loadProductDetail(summary).then((full) => addToCart(full, size, color));
  };

  const addToCart = (product: Product, size: string, color?: string) => {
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
    (sum, item) => sum + priceFor(item.product, item.size, item.color) * item.quantity,
    0
  );

  // La portada muestra solo un adelanto de cada sección; el catálogo completo va en su página
  const catalog = useCatalog();
  const homeSource = catalog.products;
  // Se calcula una sola vez con lo que llegó primero, para que la portada no salte cuando llega el catálogo completo
  const [homeLists] = useState(() => ({
    newArrivals: homeSource
      .filter((p) => p.isNewArrival && p.inStock !== false)
      .sort((a, b) => (a.nuevoOrden ?? 1e9) - (b.nuevoOrden ?? 1e9))
      .slice(0, 8),
    flashDeals: homeSource
      .filter((p) => p.isFlashDeal && p.inStock !== false)
      .sort((a, b) => (a.ofertaOrden ?? 1e9) - (b.ofertaOrden ?? 1e9))
      .slice(0, 8),
    homeCatalog: homeSource.filter((p) => !p.isNewArrival && !p.isFlashDeal && p.inStock !== false).slice(0, 12),
  }));
  const { newArrivals, flashDeals, homeCatalog } = homeLists;

  // Catálogo completo: al entrar al catálogo o abrir favoritos; si no, en un momento libre con buena conexión
  useEffect(() => {
    if (currentPage === 'catalog' || activeModal?.type === 'wishlist') void ensureFullCatalog();
  }, [currentPage, activeModal]);
  useEffect(() => prefetchFullCatalogWhenIdle(), []);
  // La ficha de producto se deja lista apenas carga la página (abrir el primer producto es instantáneo)
  useEffect(() => {
    const t = window.setTimeout(() => void cargarDetalle(), 1500);
    return () => window.clearTimeout(t);
  }, []);

  // ---------- Direcciones propias para Google y para compartir: /producto/:id y /marca/:key ----------
  const TITULO_INICIO = useRef(document.title);
  const empujado = useRef(false); // true si abrimos el producto con pushState (cerrar = volver atrás)
  const abrirProductoDeUrl = (id: string) =>
    fetch(`/api/productos/${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { producto?: Product } | null) => {
        if (d?.producto) setActiveModal({ type: 'product', product: d.producto });
        else window.history.replaceState(null, '', '/' + window.location.hash);
      })
      .catch(() => undefined);
  useEffect(() => {
    const prod = window.location.pathname.match(/^\/producto\/([^/]+)/);
    if (prod) void abrirProductoDeUrl(decodeURIComponent(prod[1]));
    const marca = window.location.pathname.match(/^\/marca\/([^/]+)/);
    if (marca) {
      const key = decodeURIComponent(marca[1]) as BrandKey;
      if (BRAND_KEYS_TIENDA.has(key)) handleSelectBrand(key);
    }
    const onPop = () => {
      const m = window.location.pathname.match(/^\/producto\/([^/]+)/);
      empujado.current = false;
      if (m) void abrirProductoDeUrl(decodeURIComponent(m[1]));
      else setActiveModal((cur) => (cur?.type === 'product' ? null : cur));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const enProducto = window.location.pathname.startsWith('/producto/');
    if (activeModal?.type === 'product') {
      const p = activeModal.product;
      const destino = `/producto/${encodeURIComponent(p.id)}`;
      if (window.location.pathname !== destino) {
        if (window.location.pathname.startsWith('/producto/')) {
          window.history.replaceState(null, '', destino + window.location.hash); // de un producto a otro
        } else {
          window.history.pushState(null, '', destino + window.location.hash);
          empujado.current = true;
        }
      }
      document.title = `${p.name} | Store Champions`;
    } else if (enProducto) {
      document.title = TITULO_INICIO.current;
      if (empujado.current) {
        empujado.current = false;
        window.history.back();
      } else {
        window.history.replaceState(null, '', '/' + window.location.hash);
      }
    } else if (activeModal === null) {
      document.title = TITULO_INICIO.current;
    }
  }, [activeModal]);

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
      navigateToPage('home');
    } else if (tab === 'catalogo') {
      setActiveCategory('todos');
      navigateToPage('catalog');
    } else if (tab === 'marcas') {
      if (currentPage !== 'home') {
        navigateToPage('home');
        setTimeout(() => {
          document.getElementById('marcas')?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById('marcas')?.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (tab === 'ofertas') {
      setActiveCategory('ofertas');
      navigateToPage('catalog');
      setActiveMobileTab('ofertas');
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
          if (val.trim().length > 0 && currentPage !== 'catalog') {
            navigateToPage('catalog');
          }
        }}
        activeCategory={activeCategory}
        onSelectCategory={(cat) => {
          if (cat === 'todos') {
            resetAllFilters();
            navigateToPage('home');
          } else {
            handleSelectCategory(cat, true);
          }
        }}
        wishlistCount={wishlistIds.length}
        cartCount={cartCount}
        cartSubtotal={cartSubtotal}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setActiveModal({ type: 'wishlist' })}
        onOpenTracking={() => setActiveModal({ type: 'tracking' })}
        onOpenAccount={() => setActiveModal({ type: 'account' })}
        onOpenFilters={() => navigateToPage('catalog')}
        isCatalogPage={currentPage === 'catalog'}
        onOpenCatalog={() => {
          setActiveCategory('todos');
          setSelectedBrand(null);
          navigateToPage('catalog');
        }}
        onLogoClick={() => {
          resetAllFilters();
          navigateToPage('home');
        }}
      />

      {/* Main Content */}
      <main className="w-full md:pt-[116px] flex-1">
        {currentPage === 'catalog' ? (
          <div className="flex flex-col">
            {/* Sub-header Breadcrumb Bar */}
            <div className="max-w-7xl mx-auto px-4 md:px-6 pt-3 md:pt-5 w-full flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateToPage('home')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-surface-card border border-border-subtle hover:border-[#111111] text-xs font-bold text-[#111111] transition-colors cursor-pointer shadow-xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Volver al Inicio</span>
                </button>
                <span className="hidden sm:inline text-xs font-semibold text-secondary">
                  Inicio / Galería de Catálogo
                </span>
              </div>

              <h1 className="font-display text-sm sm:text-lg font-extrabold uppercase tracking-tight text-[#111111]">
                Catálogo Completo Store Champions
              </h1>
            </div>

            <CatalogGallerySection
              activeCategory={activeCategory}
              onSelectCategory={(cat) => handleSelectCategory(cat, false)}
              selectedBrand={selectedBrand}
              onSelectBrand={(brand) => setSelectedBrand(brand)}
              searchQuery={searchQuery}
              maxPrice={maxPrice}
              onMaxPriceChange={setMaxPrice}
              sortBy={sortBy}
              onSortChange={setSortBy}
              wishlistIds={wishlistIds}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={handleAddToCart}
              onOpenDetail={(p) => setActiveModal({ type: 'product', product: p })}
              onOpenSizeGuide={() => setActiveModal({ type: 'size-guide' })}
              onResetGlobalFilters={resetAllFilters}
            />
          </div>
        ) : (
          <>
            <HeroSection
              onExploreCatalog={() => {
                setActiveCategory('todos');
                setSelectedBrand(null);
                navigateToPage('catalog');
              }}
              onOpenWholesale={() => setActiveModal({ type: 'wholesale' })}
            />

            <BrandsSection
              selectedBrand={selectedBrand}
              onSelectBrand={handleSelectBrand}
              onComingSoonBrand={(brandName) =>
                setActiveModal({ type: 'coming-soon', brandName })
              }
              activeCategory={activeCategory}
              onSelectCategory={(cat) => handleSelectCategory(cat, true)}
              onOpenAllBrands={() => setActiveModal({ type: 'all-brands' })}
            />

            {/* SECTION 1: Modelos Nuevos (Golden Goose 1.1 & Sneakers) */}
            <section className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6 w-full flex flex-col gap-5">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="hidden sm:flex items-center gap-1.5 text-primary-container text-xs uppercase tracking-widest font-bold">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Nuevos Lanzamientos en Catálogo</span>
                  </div>
                  <h3 className="font-display text-lg sm:text-2xl text-on-surface uppercase tracking-tight font-extrabold pt-0.5">
                    <span className="sm:hidden">Novedades</span>
                    <span className="hidden sm:inline">Modelos Nuevos: Golden Goose 1.1 &amp; Sneakers</span>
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

              {/* En celular se desliza de lado (deja ver la siguiente tarjeta); desde tablet, cuadrícula */}
              <div className="flex md:grid md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-px-4 scrollbar-none -mx-4 px-4 md:mx-0 md:px-0 pb-1">
                {newArrivals.map((product) => (
                  <div key={product.id} className="shrink-0 w-[46%] sm:w-[38%] md:w-auto snap-start flex">
                  <ProductCard
                    key={product.id}
                    product={product}
                    variant="standard"
                    isWishlisted={wishlistIds.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                    onOpenDetail={(p) => setActiveModal({ type: 'product', product: p })}
                  />
                  </div>
                ))}
              </div>
            </section>

            {/* Video de cliente */}
            <VideoSection onVerCatalogo={() => navigateToPage('catalog')} />

            {/* Reseñas de clientes (capturas subidas en el panel) */}
            <ReviewsSection />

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
                  <div className="hidden sm:flex items-center gap-1.5 text-badge-discount text-xs uppercase tracking-widest font-bold">
                    <Flame className="w-4 h-4" />
                    <span>Descuentos Inmediatos</span>
                  </div>
                  <h3 className="font-display text-lg sm:text-2xl text-on-surface uppercase tracking-tight font-extrabold pt-0.5">
                    <span className="sm:hidden">Ofertas activas</span>
                    <span className="hidden sm:inline">Ofertas Activas con Descuento</span>
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('ofertas', true)}
                  className="flex items-center gap-1 text-xs sm:text-sm font-bold text-primary-container hover:text-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="sm:hidden">Ver todas</span>
                  <span className="hidden sm:inline">Ver Todas las Ofertas</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* En celular se desliza de lado (deja ver la siguiente tarjeta); desde tablet, cuadrícula */}
              <div className="flex md:grid md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory scroll-px-4 scrollbar-none -mx-4 px-4 md:mx-0 md:px-0 pb-1">
                {flashDeals.map((product) => (
                  <div key={product.id} className="shrink-0 w-[46%] sm:w-[38%] md:w-auto snap-start flex">
                  <ProductCard
                    key={product.id}
                    product={product}
                    variant="flash-deal"
                    isWishlisted={wishlistIds.includes(product.id)}
                    onToggleWishlist={handleToggleWishlist}
                    onAddToCart={handleAddToCart}
                    onOpenDetail={(p) => setActiveModal({ type: 'product', product: p })}
                  />
                  </div>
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
                  <div className="hidden sm:flex items-center gap-1.5 text-on-surface-variant text-xs uppercase tracking-widest font-bold">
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
                {homeCatalog.map((product) => (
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

              {catalog.total > homeCatalog.length && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => navigateToPage('catalog')}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#111111] text-white text-sm font-bold hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Ver los {catalog.total.toLocaleString('es-CO')} productos del catálogo
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </section>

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
          </>
        )}

        <TrustAndFooter
          onSelectCategory={(cat) => handleSelectCategory(cat, true)}
          onOpenModal={(m) => setActiveModal(m)}
          onOpenCart={() => setIsCartOpen(true)}
          activeMobileTab={activeMobileTab}
          onMobileTabClick={handleMobileTabClick}
        />
      </main>

      {/* Modals & Drawers */}
      <Suspense fallback={null}>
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
        onBrowseCatalog={() => {
          setActiveModal(null);
          navigateToPage('catalog');
        }}
      />

      <CartDrawer
        isOpen={isCartOpen}
        items={cart}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onOrderCreated={(newOrder) => setOrders((prev) => [newOrder, ...prev])}
        onRequestOpen={() => setIsCartOpen(true)}
        onTrackOrder={(orderId) => setActiveModal({ type: 'tracking', initialCode: orderId })}
      />
      </Suspense>
    </div>
  );
}
