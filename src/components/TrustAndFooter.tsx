import React from 'react';
import {
  Flame,
  Headset,
  Home,
  LayoutGrid,
  Mail,
  MessageCircle,
  Package,
  Percent,
  Plane,
  ShieldCheck,
  Truck,
  User,
} from 'lucide-react';
import { COURIERS, PAYMENT_GATEWAYS } from '../data/catalog';
import { ActiveModal, CategorySegment } from '../types/store';
import { buildWhatsAppUrl, WHATSAPP_VENTAS } from '../utils/format';
import { WhatsAppLogo } from './WhatsAppLogo';

interface TrustAndFooterProps {
  onSelectCategory: (cat: CategorySegment) => void;
  onOpenModal: (modal: ActiveModal) => void;
  onOpenCart: () => void;
  activeMobileTab: 'inicio' | 'catalogo' | 'marcas' | 'ofertas' | 'cuenta';
  onMobileTabClick: (tab: 'inicio' | 'catalogo' | 'marcas' | 'ofertas' | 'cuenta') => void;
}

export const TrustAndFooter: React.FC<TrustAndFooterProps> = ({
  onSelectCategory,
  onOpenModal,
  onOpenCart,
  activeMobileTab,
  onMobileTabClick,
}) => {
  return (
    <>
      {/* 8. Logistics & Colombian Payments Trust Bar */}
      <section className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-10 w-full">
        {/* Desktop Card */}
        <div className="hidden md:flex bg-surface-card rounded-2xl p-8 shadow-xs border border-border-subtle/60 flex-col lg:flex-row items-center justify-between gap-8">
          <div className="flex flex-col gap-2 max-w-sm">
            <h4 className="font-display text-base uppercase font-extrabold text-on-surface">
              Red de Envíos &amp; Recaudos Colombia
            </h4>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Despachamos de lunes a sábado desde bodegas en Bogotá y Medellín con guía de rastreo
              inmediata.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="flex flex-col items-center sm:items-start gap-2">
              <span className="text-[11px] uppercase text-on-surface-variant font-bold tracking-wider">
                Empresas de Transporte Aliadas
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {COURIERS.map((c) => (
                  <span
                    key={c.name}
                    className="px-3 py-1.5 bg-surface-container rounded-lg text-[11px] font-extrabold text-on-surface uppercase"
                  >
                    {c.name}
                  </span>
                ))}
              </div>
            </div>

            <div className="h-10 w-px bg-border-subtle hidden sm:block" />

            <div className="flex flex-col items-center sm:items-start gap-2">
              <span className="text-[11px] uppercase text-on-surface-variant font-bold tracking-wider">
                Pasarelas de Pago Seguras
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {PAYMENT_GATEWAYS.slice(0, 4).map((p) => (
                  <span
                    key={p}
                    className="px-3 py-1.5 bg-surface-container-high rounded-lg text-[11px] font-extrabold text-on-surface uppercase"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Trust Card */}
        <div className="md:hidden bg-surface-card rounded-2xl p-4 shadow-xs border border-border-subtle/50 flex flex-col gap-4">
          <div>
            <div className="flex items-center gap-1.5 mb-1.5">
              <ShieldCheck className="w-4 h-4 text-primary-container" />
              <h4 className="font-display text-sm uppercase font-bold text-on-surface">
                Aliados de Pago Seguros
              </h4>
            </div>
            <p className="text-xs text-secondary mb-2.5">
              Paga seguro con débito, crédito o efectivo en toda Colombia:
            </p>
            <div className="flex flex-wrap gap-2 items-center">
              {PAYMENT_GATEWAYS.map((p) => (
                <span
                  key={p}
                  className="px-3 py-1.5 rounded-lg bg-surface-container text-on-surface text-[11px] font-extrabold uppercase"
                >
                  {p}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-1">
            <div className="flex items-center gap-1.5 mb-1.5">
              <Truck className="w-4 h-4 text-primary-container" />
              <h4 className="font-display text-sm uppercase font-bold text-on-surface">
                Aliados de Envío Nacional
              </h4>
            </div>
            <p className="text-xs text-secondary mb-2.5">
              Entregas rápidas con guía de rastreo oficial:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-surface-container-low flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary-container shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-on-surface uppercase">Envía</span>
                  <span className="text-[10px] text-secondary">Rastreo activo</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-container-low flex items-center gap-2">
                <Truck className="w-4 h-4 text-primary-container shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-on-surface uppercase">
                    Inter Rapidísimo
                  </span>
                  <span className="text-[10px] text-secondary">Cobertura total</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-container-low flex items-center gap-2">
                <Package className="w-4 h-4 text-primary-container shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-on-surface uppercase">
                    Servientrega
                  </span>
                  <span className="text-[10px] text-secondary">Envío express</span>
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-surface-container-low flex items-center gap-2">
                <Plane className="w-4 h-4 text-primary-container shrink-0" />
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-on-surface uppercase">Deprisa</span>
                  <span className="text-[10px] text-secondary">Aéreo y terrestre</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Direct Support Notice */}
        <div className="md:hidden mt-4 p-4 rounded-2xl bg-surface-container-high flex items-center gap-3">
          <div className="w-10 h-10 rounded-full text-on-primary flex items-center justify-center shrink-0 bg-on-background">
            <Headset className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <h5 className="font-display text-xs font-bold uppercase text-on-surface">
              ¿Dudas con tu talla o pedido?
            </h5>
            <p className="text-[11px] text-secondary">
              Escríbenos en tiempo real para confirmar disponibilidad inmediata en bodega.
            </p>
          </div>
        </div>
      </section>

      {/* DESKTOP FOOTER */}
      <footer className="hidden md:block w-full bg-surface-card pt-14 pb-8 shadow-[0_-4px_16px_rgba(17,17,17,0.03)] border-t border-border-subtle/50">
        <div className="max-w-7xl mx-auto px-6">
          {/* Wholesale CTA Banner */}
          <div className="bg-surface-container-low rounded-xl p-6 mb-12 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-badge-new flex items-center justify-center text-on-primary shrink-0">
                <Headset className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-display text-base text-on-surface font-bold">
                  ¿Ventas al por mayor o asesoría en tallas?
                </h4>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Habla directamente por WhatsApp con un asesor experto en calzado y dropshipping
                  nacional.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenModal({ type: 'wholesale' })}
              className="inline-flex items-center gap-2 bg-badge-new text-on-primary px-6 py-3 rounded-full text-sm font-bold shadow-xs hover:bg-on-surface transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Asesoría Mayoristas</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
            <div className="flex flex-col gap-3">
              <img
                src="/store-champions-logo.webp"
                alt="Store Champions Colombia"
                className="h-8 w-auto object-contain self-start"
              />
              <p className="text-xs text-on-surface-variant leading-relaxed">
                Líderes en calzado deportivo, urbano y streetwear en Colombia. Calidad certificada,
                modelos importados y atención personalizada con envíos 100% asegurados.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold text-on-surface">
                <span>Bogotá</span>
                <span aria-hidden="true">·</span>
                <span>Medellín</span>
                <span aria-hidden="true">·</span>
                <span>Cali</span>
                <span aria-hidden="true">·</span>
                <span>Todo el país</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <h5 className="font-display text-sm text-on-surface font-bold mb-1">
                Categorías Principales
              </h5>
              <button
                type="button"
                onClick={() => onSelectCategory('hombre')}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Sneakers Hombre
              </button>
              <button
                type="button"
                onClick={() => onSelectCategory('dama')}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Sneakers Dama
              </button>
              <button
                type="button"
                onClick={() => onSelectCategory('unisex')}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Línea Urbana Unisex
              </button>
              <button
                type="button"
                onClick={() => onSelectCategory('importados')}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Tenis Importados Exclusivos
              </button>
              <button
                type="button"
                onClick={() => onSelectCategory('gama-alta')}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Gama Alta 1.1
              </button>
              <button
                type="button"
                onClick={() => onSelectCategory('ofertas')}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Promociones y Descuentos
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <h5 className="font-display text-sm text-on-surface font-bold mb-1">
                Servicio al Cliente
              </h5>
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'tracking' })}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Rastreo de Pedido Nacional
              </button>
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'faq' })}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Preguntas Frecuentes (FAQ)
              </button>
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'size-guide' })}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Guía Oficial de Tallas (EUR / COL / US)
              </button>
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'warranty' })}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Políticas de Garantía y Cambios
              </button>
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'terms' })}
                className="text-left text-xs text-on-surface-variant hover:text-primary-container transition-colors cursor-pointer"
              >
                Términos y Condiciones
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <h5 className="font-display text-sm text-on-surface font-bold mb-1">
                Logística &amp; Cobertura
              </h5>
              <p className="text-xs text-on-surface-variant">
                Aliados logísticos autorizados con rastreo en tiempo real:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {COURIERS.map((c) => (
                  <span
                    key={c.name}
                    className="px-2.5 py-1 bg-surface-container rounded text-[11px] text-on-surface font-bold"
                  >
                    {c.name}
                  </span>
                ))}
              </div>
              <p className="text-xs text-on-surface-variant pt-1">Métodos de pago encriptados:</p>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_GATEWAYS.map((p) => (
                  <span
                    key={p}
                    className="px-2.5 py-1 bg-surface-container-high rounded text-[11px] text-on-surface font-bold"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant">
            <p>© 2026 Store Champions Colombia S.A.S. Todos los derechos reservados.</p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'terms' })}
                className="hover:text-on-surface transition-colors cursor-pointer"
              >
                Privacidad
              </button>
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'terms' })}
                className="hover:text-on-surface transition-colors cursor-pointer"
              >
                Aviso Legal
              </button>
              <button
                type="button"
                onClick={() => onOpenModal({ type: 'warranty' })}
                className="hover:text-on-surface transition-colors cursor-pointer"
              >
                Protección al Consumidor
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* MOBILE COMPACT FOOTER */}
      <footer className="md:hidden mt-4 px-4 pt-2 pb-24 flex flex-col gap-3 text-center">
        <div className="flex justify-center items-center gap-3 text-secondary text-xs uppercase font-bold tracking-wide">
          <button type="button" onClick={() => onMobileTabClick('inicio')}>
            Inicio
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => onOpenModal({ type: 'tracking' })}>
            Rastreo
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => onOpenModal({ type: 'account' })}>
            Mi Cuenta
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={onOpenCart}>
            Carrito
          </button>
        </div>
        <div className="text-[11px] text-secondary">
          <p>© Store Champions 2026. Todos los derechos reservados.</p>
          <p className="text-[10px] mt-0.5 text-on-surface-variant">
            Sneakers, Streetwear &amp; Gama Alta en Colombia
          </p>
        </div>
      </footer>

      {/* DESKTOP FLOATING WHATSAPP WIDGET */}
      <aside className="hidden md:flex fixed bottom-6 right-6 z-40 items-center gap-3">
        <div className="flex flex-col items-end bg-surface-card px-4 py-2 rounded-2xl shadow-lg border border-border-subtle">
          <span className="font-display text-xs text-on-surface font-bold leading-tight">
            ¿Dudas con tu talla o pedido?
          </span>
          <span className="text-[11px] text-on-surface font-semibold">
            Asesoría directa Colombia
          </span>
        </div>
        <a
          aria-label="Contactar por WhatsApp"
          href={buildWhatsAppUrl('Hola Store Champions, deseo asesoría con unos tenis.', WHATSAPP_VENTAS)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-13 h-13 rounded-full bg-badge-new text-on-primary flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-transform"
        >
          <WhatsAppLogo className="w-7 h-7" />
        </a>
      </aside>

      {/* MOBILE FLOATING WHATSAPP BUTTON: fijo sobre la barra de navegación */}
      <a
        aria-label="¿Dudas con tu talla o pedido? Escríbenos por WhatsApp"
        href={buildWhatsAppUrl('Hola Store Champions, deseo asesoría con unos tenis.', WHATSAPP_VENTAS)}
        target="_blank"
        rel="noopener noreferrer"
        className="md:hidden fixed right-4 z-40 w-13 h-13 rounded-full bg-badge-new text-on-primary flex items-center justify-center shadow-xl ring-4 ring-surface/80 active:scale-95 transition-transform"
        style={{ bottom: 'calc(3.5rem + 0.875rem + env(safe-area-inset-bottom))' }}
      >
        <WhatsAppLogo className="w-7 h-7" />
      </a>

      {/* MOBILE BOTTOM NAVIGATION BAR (5 tabs) */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface/95 backdrop-blur-xl shadow-[0_-4px_16px_rgba(17,17,17,0.06)] border-t border-border-subtle/50"
      >
        <div className="flex justify-around items-center h-14 px-1">
          {[
            { id: 'inicio' as const, label: 'Inicio', icon: Home },
            { id: 'catalogo' as const, label: 'Catálogo', icon: LayoutGrid },
            { id: 'marcas' as const, label: 'Marcas', icon: Flame },
            { id: 'ofertas' as const, label: 'Ofertas', icon: Percent },
            { id: 'cuenta' as const, label: 'Mi Cuenta', icon: User },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeMobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onMobileTabClick(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] h-12 transition-colors ${
                  isActive ? 'text-primary-container font-bold' : 'text-secondary'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] leading-tight whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
