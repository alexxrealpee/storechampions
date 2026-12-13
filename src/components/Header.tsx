import React, { useEffect, useRef } from 'react';
import {
  Heart,
  MessageCircle,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Truck,
  User,
  X,
} from 'lucide-react';
import { CategorySegment } from '../types/store';
import { formatCOP, formatCOPShort } from '../utils/format';
import { useAccount } from '../account/AccountContext';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeCategory: CategorySegment;
  onSelectCategory: (cat: CategorySegment) => void;
  wishlistCount: number;
  cartCount: number;
  cartSubtotal: number;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenTracking: () => void;
  onOpenAccount: () => void;
  onOpenFilters: () => void;
  onLogoClick: () => void;
  isCatalogPage?: boolean;
  onOpenCatalog?: () => void;
}

const DESKTOP_NAV_ITEMS: { id: CategorySegment; label: string; accent?: boolean }[] = [
  { id: 'hombre', label: 'Hombre' },
  { id: 'dama', label: 'Dama' },
  { id: 'unisex', label: 'Unisex' },
  { id: 'importados', label: 'Tenis Importados' },
  { id: 'gama-alta', label: 'Gama Alta 1.1' },
  { id: 'ofertas', label: 'Ofertas Flash', accent: true },
];

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  activeCategory,
  onSelectCategory,
  wishlistCount,
  cartCount,
  cartSubtotal,
  onOpenCart,
  onOpenWishlist,
  onOpenTracking,
  onOpenAccount,
  onOpenFilters,
  onLogoClick,
  isCatalogPage = false,
  onOpenCatalog,
}) => {
  const { user } = useAccount();
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        desktopSearchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      {/* DESKTOP HEADER */}
      <header className="hidden md:block fixed top-0 left-0 right-0 z-50 bg-surface-card/95 backdrop-blur-md shadow-[0_1px_8px_rgba(0,0,0,0.05)]">
        {/* Top Announcement Strip */}
        <div className="bg-badge-new text-on-primary py-1.5 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between text-[11px] font-semibold tracking-wider uppercase">
            <div className="flex items-center gap-2 whitespace-nowrap">
              <Truck className="w-3.5 h-3.5 shrink-0" />
              <span>Envíos a todo Colombia · Contraentrega disponible</span>
            </div>
            <div className="flex items-center gap-6 whitespace-nowrap">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                Pagos seguros Bold / Transferencia
              </span>
              <a
                href="https://api.whatsapp.com/send?phone=573243978705&text=Hola%20Store%20Champions,%20necesito%20asesoria"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-on-primary font-bold hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                WhatsApp +57 324 397 8705
              </a>
            </div>
          </div>
        </div>

        {/* Main Row + Category Nav */}
        <div className="max-w-7xl mx-auto px-6 py-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-8">
            {/* Brand Logo */}
            <button
              type="button"
              onClick={onLogoClick}
              className="flex items-center gap-3 shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-primary-container rounded-lg"
            >
              <img
                src="/store-champions-logo.webp"
                alt="Store Champions Colombia"
                className="h-9 w-auto object-contain"
              />
              <span className="text-[11px] font-bold tracking-widest uppercase text-on-surface-variant whitespace-nowrap">
                COLOMBIA
              </span>
            </button>

            {/* Search Input */}
            <div className="flex-1 max-w-2xl">
              <div className="relative flex items-center bg-surface-container rounded-full px-4 py-2 border border-transparent focus-within:border-on-surface/20 focus-within:bg-surface-card transition-colors">
                <Search className="w-4 h-4 text-on-surface-variant mr-3 shrink-0" />
                <input
                  ref={desktopSearchRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Busca zapatillas, marcas, referencias o streetwear..."
                  aria-label="Buscar zapatillas, marcas o streetwear"
                  className="w-full bg-transparent border-0 focus:outline-none text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Limpiar búsqueda"
                    className="p-1 text-on-surface-variant hover:text-on-surface mr-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <div className="flex items-center gap-2 pl-2 shrink-0">
                  <kbd className="hidden lg:inline-block px-2 py-0.5 text-[10px] font-bold bg-surface-card text-on-surface-variant rounded shadow-xs">
                    ⌘K
                  </kbd>
                  <button
                    type="button"
                    onClick={onOpenFilters}
                    aria-label="Abrir filtros del catálogo"
                    className="text-on-surface-variant hover:text-on-surface p-1 rounded-full transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={onOpenWishlist}
                className="flex items-center gap-2 text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer whitespace-nowrap py-1.5 px-2 rounded-lg"
                aria-label={`Ver lista de deseos (${wishlistCount})`}
              >
                <div className="relative flex items-center">
                  <Heart className="w-5 h-5" />
                  <span className="absolute -top-1.5 -right-2 bg-primary-container text-on-primary text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold tabular-nums">
                    {wishlistCount}
                  </span>
                </div>
                <span className="hidden xl:inline text-sm font-bold">Deseos</span>
              </button>

              <button
                type="button"
                onClick={onOpenCart}
                className="flex items-center gap-3 bg-surface-container px-3.5 py-1.5 rounded-full hover:bg-surface-container-high transition-colors cursor-pointer whitespace-nowrap"
                aria-label={`Abrir carrito con ${cartCount} productos`}
              >
                <div className="relative flex items-center">
                  <ShoppingBag className="w-5 h-5 text-on-surface" />
                  <span className="absolute -top-1.5 -right-2 bg-badge-new text-on-primary text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold tabular-nums">
                    {cartCount}
                  </span>
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-[11px] font-semibold text-on-surface-variant leading-none">
                    Carrito
                  </span>
                  <span className="text-xs font-extrabold text-on-surface leading-tight tabular-nums">
                    {formatCOP(cartSubtotal)}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenAccount}
                aria-label={user ? `Mi cuenta (${user.nombre || user.email})` : 'Iniciar sesión o crear cuenta'}
                title={user ? user.nombre || user.email : 'Iniciar sesión'}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  user
                    ? 'bg-primary-container text-on-primary font-display font-black text-sm'
                    : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                }`}
              >
                {user ? (user.nombre || user.email).charAt(0).toUpperCase() : <User className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Navigation Row */}
          <nav
            aria-label="Categorías principales"
            className="flex items-center gap-2 overflow-x-auto scrollbar-none pt-0.5"
          >
            <button
              type="button"
              onClick={() => onSelectCategory('todos')}
              className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !isCatalogPage && activeCategory === 'todos'
                  ? 'bg-badge-new text-on-primary'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
              }`}
            >
              Inicio
            </button>
            {onOpenCatalog && (
              <button
                type="button"
                onClick={onOpenCatalog}
                className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isCatalogPage && activeCategory === 'todos'
                    ? 'bg-badge-new text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                }`}
              >
                Galería
              </button>
            )}
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activeCategory === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectCategory(item.id)}
                  className={`px-3.5 py-1 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? item.accent
                        ? 'bg-badge-discount text-on-primary'
                        : 'bg-badge-new text-on-primary'
                      : item.accent
                        ? 'text-badge-discount hover:bg-primary-fixed/40'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenTracking}
              className="ml-auto px-3 py-1 text-xs font-semibold text-on-surface-variant hover:text-on-surface transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Rastrea tu pedido</span>
            </button>
          </nav>
        </div>
      </header>

      {/* MOBILE HEADER (matches mobile Stitch export & <=15% sticky height) */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-50 bg-surface/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.05)]">
        <div className="h-14 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={onLogoClick}
            className="flex items-center shrink-0"
            aria-label="Ir al inicio de Store Champions"
          >
            <img
              src="/store-champions-logo.webp"
              alt="Store Champions"
              className="h-7 w-auto object-contain"
            />
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => mobileSearchRef.current?.focus()}
              aria-label="Buscar calzado o ropa"
              className="w-11 h-11 flex items-center justify-center text-on-surface hover:text-primary-container transition-colors"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onOpenWishlist}
              aria-label="Ver favoritos"
              className="relative w-11 h-11 flex items-center justify-center text-on-surface hover:text-primary-container transition-colors"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute top-2 right-1.5 bg-primary-container text-on-primary text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="Ver carrito de compras"
              className="h-11 px-2 flex items-center gap-1.5 text-on-surface hover:text-primary-container transition-colors"
            >
              <div className="relative flex items-center justify-center w-7 h-7">
                <ShoppingBag className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 bg-primary-container text-on-primary text-[10px] w-4 h-4 rounded-full flex items-center justify-center leading-none font-bold tabular-nums">
                  {cartCount}
                </span>
              </div>
              <span className="text-xs font-extrabold text-on-surface tabular-nums whitespace-nowrap">
                {formatCOPShort(cartSubtotal)}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE TRUST TICKER & SEARCH HUB (in flow below top bar) */}
      <div className="md:hidden pt-14 w-full">
        <div className="w-full bg-on-background text-surface overflow-hidden py-2 shadow-xs">
          <div className="animate-marquee-rtl items-center">
            {[0, 1].map((dupIdx) => (
              <div
                key={dupIdx}
                aria-hidden={dupIdx === 1}
                className="flex items-center gap-4 pr-4 shrink-0"
              >
                <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-bold tracking-wide uppercase">
                  <Truck className="w-3.5 h-3.5 shrink-0" />
                  <span>Envíos a todo Colombia</span>
                </div>
                <span className="text-secondary select-none" aria-hidden="true">·</span>
                <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-bold tracking-wide uppercase">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Pagos con Bold · Transferencia</span>
                </div>
                <span className="text-secondary select-none" aria-hidden="true">·</span>
                <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-bold tracking-wide uppercase">
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Atención 100% WhatsApp</span>
                </div>
                <span className="text-secondary select-none" aria-hidden="true">·</span>
              </div>
            ))}
          </div>
        </div>

        <div className="px-4 pt-3 pb-2 w-full">
          <div className="flex items-center gap-2 bg-surface-card rounded-full px-3.5 py-2 shadow-sm border border-border-subtle">
            <Search className="w-4 h-4 text-secondary shrink-0" />
            <input
              ref={mobileSearchRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Buscar productos"
              placeholder="Buscar tenis, marcas, ropa..."
              className="bg-transparent w-full text-sm text-on-surface placeholder:text-secondary focus:outline-none"
            />
            <button
              type="button"
              onClick={onOpenFilters}
              aria-label="Filtros de búsqueda"
              className="w-8 h-8 rounded-full bg-surface-container-high flex items-center justify-center text-on-surface hover:text-primary-container transition-transform active:scale-95 shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
