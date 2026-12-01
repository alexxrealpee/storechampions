import React from 'react';
import { Diamond, Sparkles, X } from 'lucide-react';
import { BRAND_CARDS } from '../data/catalog';
import { BrandKey, CategorySegment } from '../types/store';
import { BrandMarkSvg } from './BrandMarkSvg';

interface BrandsSectionProps {
  selectedBrand: BrandKey | null;
  onSelectBrand: (brand: BrandKey | null) => void;
  onComingSoonBrand: (brandName: string) => void;
  activeCategory: CategorySegment;
  onSelectCategory: (category: CategorySegment) => void;
  onOpenAllBrands: () => void;
}

const FILTER_TABS: { id: CategorySegment; label: string; mobileLabel: string; highlight?: 'gold' | 'red' }[] = [
  { id: 'todos', label: 'Todos los Modelos', mobileLabel: 'Todos' },
  { id: 'hombre', label: 'Hombre', mobileLabel: 'Hombre' },
  { id: 'dama', label: 'Dama', mobileLabel: 'Dama' },
  { id: 'unisex', label: 'Unisex', mobileLabel: 'Unisex' },
  { id: 'gama-alta', label: 'Gama Alta 1.1', mobileLabel: 'Gama Alta', highlight: 'gold' },
  { id: 'ofertas', label: 'Promociones Flash', mobileLabel: 'Ofertas', highlight: 'red' },
];

export const BrandsSection: React.FC<BrandsSectionProps> = ({
  selectedBrand,
  onSelectBrand,
  onComingSoonBrand,
  activeCategory,
  onSelectCategory,
  onOpenAllBrands,
}) => {
  const handleBrandClick = (brandKey: BrandKey, brandName: string, comingSoon?: boolean) => {
    if (comingSoon) {
      onComingSoonBrand(brandName);
      return;
    }
    onSelectBrand(selectedBrand === brandKey ? null : brandKey);
  };

  return (
    <section id="marcas" className="max-w-7xl mx-auto px-4 md:px-6 py-3 md:py-8 w-full flex flex-col gap-3 sm:gap-5 overflow-hidden">
      {/* UNIFIED: "Tus marcas favoritas" Grid (Mobile 2-col & Desktop 4-col) */}
      <div className="flex flex-col gap-3 sm:gap-6">
        <div className="flex sm:flex-col items-baseline sm:items-center justify-between sm:justify-center sm:text-center gap-1 pt-1 sm:pt-2">
          <h2 className="font-display text-lg sm:text-3xl text-on-surface tracking-tight font-bold text-balance">
            Tus marcas favoritas
          </h2>
          <p className="hidden sm:block text-xs sm:text-sm text-on-surface-variant">
            Explora los catálogos oficiales por fabricante y disponibilidad inmediata
          </p>
        </div>

        {/* En celular: una fila que se desliza; en computador: cuadrícula de 4 */}
        <div className="flex lg:grid lg:grid-cols-4 gap-2.5 sm:gap-5 overflow-x-auto lg:overflow-visible snap-x snap-mandatory scroll-px-4 md:scroll-px-6 scrollbar-none -mx-4 px-4 md:-mx-6 md:px-6 lg:mx-0 lg:px-0 pb-1">
          {BRAND_CARDS.map((brand) => {
            const isSelected = selectedBrand === brand.key;
            return (
              <button
                key={brand.key}
                type="button"
                onClick={() => handleBrandClick(brand.key, brand.name, brand.comingSoon)}
                className={`group shrink-0 w-[31%] min-w-[104px] sm:w-[23%] lg:w-auto snap-start rounded-2xl px-2 py-3 sm:p-7 flex flex-col items-center justify-center text-center gap-1.5 sm:gap-3 transition-all cursor-pointer border active:scale-[0.98] ${
                  isSelected
                    ? 'bg-neutral-100 border-[#111111] shadow-md ring-1 ring-[#111111]'
                    : 'bg-surface-card hover:bg-neutral-50 border-border-subtle hover:border-[#111111] hover:shadow-md'
                }`}
              >
                <div className="h-7 sm:h-12 w-full flex items-center justify-center text-[#111111]">
                  <BrandMarkSvg
                    brandKey={brand.key}
                    className="transition-transform group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="font-bold text-[11px] sm:text-sm tracking-tight text-[#111111] truncate max-w-full">
                    {brand.name}
                  </span>
                  <span className="hidden sm:block text-[10px] sm:text-[11px] font-semibold text-secondary uppercase tracking-wider tabular-nums">
                    {brand.modelsLabel}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Filter Rail (Desktop + Mobile) */}
      <div className="flex items-center md:justify-center gap-2 overflow-x-auto scrollbar-none pb-1 pt-1">
        {FILTER_TABS.map((tab) => {
          const isActive = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectCategory(tab.id)}
              className={`h-9 md:h-10 px-4 md:px-5 rounded-full text-xs md:text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer flex items-center gap-1.5 shadow-xs ${
                isActive
                  ? tab.highlight === 'red'
                    ? 'bg-badge-discount text-on-primary'
                    : 'bg-badge-new text-on-primary'
                  : tab.highlight === 'gold'
                    ? 'bg-surface-card hover:bg-surface-container text-primary-container'
                    : tab.highlight === 'red'
                      ? 'bg-surface-card hover:bg-surface-container text-badge-discount'
                      : 'bg-surface-card hover:bg-surface-container text-on-surface-variant'
              }`}
            >
              {tab.highlight === 'gold' && <Diamond className="w-3.5 h-3.5 shrink-0" />}
              {tab.highlight === 'red' && <Sparkles className="w-3.5 h-3.5 shrink-0" />}
              <span className="hidden md:inline">{tab.label}</span>
              <span className="md:hidden">{tab.mobileLabel}</span>
            </button>
          );
        })}

        {selectedBrand && (
          <button
            type="button"
            onClick={() => onSelectBrand(null)}
            className="h-9 md:h-10 px-4 rounded-full text-xs font-bold bg-primary-fixed text-primary hover:bg-primary-container hover:text-on-primary transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <span>Marca: {BRAND_CARDS.find((b) => b.key === selectedBrand)?.name || selectedBrand}</span>
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </section>
  );
};
