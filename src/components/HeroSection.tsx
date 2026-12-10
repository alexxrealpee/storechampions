import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Headset,
  MessageCircle,
  Package,
  ShieldCheck,
  Sparkles,
  Store,
  Truck,
  User,
  BadgeCheck,
} from 'lucide-react';
import { HERO_DESKTOP_IMAGE, HERO_MOBILE_IMAGE } from '../data/catalog';
import { buildWhatsAppUrl, WHATSAPP_VENTAS } from '../utils/format';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  onExploreCatalog: () => void;
  onOpenWholesale: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreCatalog,
  onOpenWholesale,
}) => {
  return (
    <>
      {/* 1. Desktop USP Highlights Bar */}
      <section className="hidden md:block w-full bg-surface-card shadow-xs py-4 border-b border-border-subtle/60">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-center gap-3.5 group">
            <div className="w-11 h-11 rounded-full bg-surface-container flex items-center justify-center text-primary-container shrink-0 group-hover:bg-primary-container group-hover:text-on-primary transition-colors">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-display font-bold text-sm text-on-surface block leading-tight">
                Envíos Gratis Colombia
              </span>
              <span className="text-xs text-on-surface-variant block truncate">
                En todos los productos
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5 group">
            <div className="w-11 h-11 rounded-full bg-surface-container flex items-center justify-center text-primary-container shrink-0 group-hover:bg-primary-container group-hover:text-on-primary transition-colors">
              <BadgeCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-display font-bold text-sm text-on-surface block leading-tight">
                Calidad Gama Alta 1.1
              </span>
              <span className="text-xs text-on-surface-variant block truncate">
                Importaciones premium seleccionadas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5 group">
            <div className="w-11 h-11 rounded-full bg-surface-container flex items-center justify-center text-primary-container shrink-0 group-hover:bg-primary-container group-hover:text-on-primary transition-colors">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-display font-bold text-sm text-on-surface block leading-tight">
                Pagos 100% Seguros
              </span>
              <span className="text-xs text-on-surface-variant block truncate">
                Bold, transferencia y contra entrega
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenWholesale}
            className="flex items-center gap-3.5 group text-left cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-surface-container flex items-center justify-center text-primary-container shrink-0 group-hover:bg-primary-container group-hover:text-on-primary transition-colors">
              <Headset className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-display font-bold text-sm text-on-surface block leading-tight group-hover:text-primary-container transition-colors">
                Ventas al por Mayor
              </span>
              <span className="text-xs text-on-surface-variant block truncate">
                Margen +40% por WhatsApp directo
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* 2. Desktop Hero Showcase */}
      <section className="hidden md:block max-w-7xl mx-auto px-6 py-6 w-full">
        <div className="relative w-full rounded-2xl overflow-hidden bg-[#f6f5f2] text-[#111111] shadow-lg border border-border-subtle min-h-[490px] flex items-center">
          <ResilientImage
            src={HERO_DESKTOP_IMAGE}
            loading="eager"
            fetchPriority="high"
            alt="Zapatillas exclusivas Store Champions Colombia"
            className="absolute inset-y-0 right-0 w-[56%] h-full object-cover object-[50%_62%]"
            fallbackTitle="Store Champions Colombia"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#f6f5f2] from-42% via-[#f6f5f2]/85 via-50% to-transparent to-62%" />

          <div className="relative z-10 p-10 lg:p-14 max-w-2xl flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold tracking-wider uppercase text-[#4b4e57]">
              <span className="inline-flex items-center gap-1.5 text-on-primary bg-primary-container px-3 py-1 rounded-md shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
                Colección 2026
              </span>
              <span aria-hidden="true">·</span>
              <span>Despachos Bogotá &amp; Medellín</span>
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-display text-4xl lg:text-[42px] uppercase tracking-tight leading-[1.08] font-extrabold text-[#111111] text-balance">
                Somos Una Tienda De Campeones Como Tú
              </h1>
              <p className="text-base text-[#3f424b] leading-relaxed max-w-xl">
                Las mejores marcas internacionales y ediciones exclusivas{' '}
                <strong className="text-[#111111] font-bold">Gama Alta 1.1</strong> en Colombia con
                despacho express y garantía total.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="inline-flex items-center gap-2 bg-primary-container text-on-primary px-7 py-3.5 rounded-full text-sm font-bold hover:opacity-95 shadow-lg transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Ver Catálogo Completo</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenWholesale}
                className="inline-flex items-center gap-2 bg-surface-card text-[#111111] border border-black/10 px-6 py-3.5 rounded-full text-sm font-bold hover:bg-white shadow-sm transition-transform hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Store className="w-4 h-4" />
                <span>Comprar al Mayor</span>
              </button>

              <a
                href={buildWhatsAppUrl(
                  'Hola Asesor 1 de Store Champions, necesito ayuda para elegir mis tenis.',
                  WHATSAPP_VENTAS
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#111111] hover:text-primary-container text-sm font-bold px-3 py-2 transition-colors whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Hablar con Asesor 1</span>
              </a>
            </div>

            <div className="flex items-center gap-8 pt-3">
              <div className="flex flex-col">
                <span className="font-display text-2xl font-extrabold text-[#111111] tabular-nums">
                  12.5k+
                </span>
                <span className="text-xs text-[#525560] font-medium">Pares Entregados</span>
              </div>
              <div className="h-8 w-px bg-black/15" />
              <div className="flex flex-col">
                <span className="font-display text-2xl font-extrabold text-[#111111] tabular-nums">
                  48 Horas
                </span>
                <span className="text-xs text-[#525560] font-medium">Promedio Entrega</span>
              </div>
              <div className="h-8 w-px bg-black/15" />
              <div className="flex flex-col">
                <span className="font-display text-2xl font-extrabold text-[#111111] tabular-nums">
                  100%
                </span>
                <span className="text-xs text-[#525560] font-medium">Satisfacción</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2B. Mobile Hero Banner (split vertical showcase so sneakers stay 100% visible) */}
      <section className="md:hidden px-4 my-2">
        <div className="w-full rounded-2xl overflow-hidden shadow-lg border border-border-subtle bg-[#f6f5f2] text-[#111111] flex flex-col">
          <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#f6f5f2]">
            <ResilientImage
              src={HERO_MOBILE_IMAGE}
            loading="eager"
            fetchPriority="high"
              alt="Zapatillas exclusivas Store Champions Colombia"
              className="w-full h-full object-cover object-[50%_58%]"
              fallbackTitle="Store Champions Colombia"
            />
            <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#f6f5f2] via-[#f6f5f2]/70 to-transparent pointer-events-none" />
            <div className="absolute top-3 inset-x-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className="bg-badge-discount text-on-primary px-2.5 py-1 rounded-md shadow-sm">
                Nueva Colección
              </span>
              <span className="bg-white/90 backdrop-blur-md text-[#111111] border border-black/10 px-2.5 py-1 rounded-md shadow-xs">
                IG · TT · FB
              </span>
            </div>
          </div>

          <div className="px-4 pb-4 pt-1 -mt-2 relative z-10 flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-[22px] text-[#111111] uppercase font-black tracking-tight leading-[1.12] text-balance">
                Somos una tienda de campeones como tú
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] uppercase font-bold tracking-wider text-[#3f424b]">
                <Truck className="w-4 h-4 shrink-0 text-primary-container" />
                <span>Envíos directos a todo Colombia</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 pt-0.5">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="h-11 rounded-full bg-primary-container text-on-primary text-sm uppercase flex items-center justify-center gap-2 shadow-md active:scale-98 transition-transform font-bold tracking-wide"
              >
                <BookOpen className="w-4 h-4" />
                <span>Catálogo Completo</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={buildWhatsAppUrl('Hola Asesor 1 de Store Champions, quiero asesoría con mi pedido.', WHATSAPP_VENTAS)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 rounded-full bg-white text-[#111111] border border-black/10 text-[11px] uppercase flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-transform font-bold tracking-tight whitespace-nowrap"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Asesor 1</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenWholesale}
                  className="h-10 rounded-full bg-white text-[#111111] border border-black/10 text-[11px] uppercase flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-transform font-bold tracking-tight whitespace-nowrap"
                >
                  <Package className="w-3.5 h-3.5 text-primary-container" />
                  <span>Comprar al Mayor</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
