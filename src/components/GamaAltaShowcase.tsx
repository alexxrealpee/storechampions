import React from 'react';
import { ArrowRight, Award, Diamond } from 'lucide-react';
import { GAMA_ALTA_SHOWCASE } from '../data/catalog';
import { BrandKey } from '../types/store';

interface GamaAltaShowcaseProps {
  onExploreGamaAlta: () => void;
  onSelectShowcaseBrand: (brandKey: BrandKey, brandName: string) => void;
}

export const GamaAltaShowcase: React.FC<GamaAltaShowcaseProps> = ({
  onExploreGamaAlta,
  onSelectShowcaseBrand,
}) => {
  return (
    <>
      {/* Desktop Full-Width Dark Luxury Showcase */}
      <section className="hidden md:block w-full bg-on-surface text-on-primary py-12 mt-4">
        <div className="max-w-7xl mx-auto px-6 flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-primary-fixed text-xs tracking-widest uppercase font-bold flex items-center gap-1.5">
                <Award className="w-4 h-4" />
                <span>Lujo &amp; Máxima Fidelidad</span>
              </span>
              <h3 className="font-display text-2xl font-extrabold uppercase tracking-tight text-on-primary pt-1">
                Colección Gama Alta 1.1 Exclusiva
              </h3>
              <p className="text-sm text-surface-container mt-1 max-w-2xl">
                Materiales genuinos, costuras reforzadas, caja original y accesorios exactos para
                conocedores exigentes en Colombia.
              </p>
            </div>
            <button
              type="button"
              onClick={onExploreGamaAlta}
              className="inline-flex items-center gap-2 bg-surface-card text-on-surface px-6 py-2.5 rounded-full text-sm font-bold hover:bg-surface-container transition-colors shrink-0 whitespace-nowrap cursor-pointer"
            >
              <span>Explorar Todo Gama Alta</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3.5">
            {GAMA_ALTA_SHOWCASE.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => onSelectShowcaseBrand(item.key, item.name)}
                className="bg-surface-card/10 hover:bg-surface-card/20 backdrop-blur rounded-xl p-4 flex flex-col items-center justify-center text-center transition-all group cursor-pointer"
              >
                <span className="font-display text-sm font-extrabold tracking-wider text-on-primary group-hover:text-primary-fixed">
                  {item.name}
                </span>
                <span className="text-xs text-surface-variant mt-1 tabular-nums">{item.count}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Mobile Compact Luxury Card */}
      <section className="md:hidden mt-6 px-4">
        <div className="bg-on-background text-surface p-4 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <div className="flex flex-col">
              <div className="flex items-center gap-1 text-primary-fixed">
                <Diamond className="w-3.5 h-3.5" />
                <span className="text-[10px] uppercase font-black tracking-widest">
                  Colección Exclusiva
                </span>
              </div>
              <h3 className="font-display text-lg uppercase font-black tracking-tight text-surface">
                Gama Alta 1.1
              </h3>
            </div>
            <button
              type="button"
              onClick={onExploreGamaAlta}
              className="text-xs text-primary-fixed font-bold uppercase tracking-wide"
            >
              Explorar
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center pt-1">
            {GAMA_ALTA_SHOWCASE.slice(0, 4).map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => onSelectShowcaseBrand(item.key, item.name)}
                className="flex flex-col items-center gap-1 bg-inverse-surface p-2 rounded-xl"
              >
                <span className="text-[10px] text-surface font-bold uppercase truncate w-full">
                  {item.name}
                </span>
                <span className="text-[9px] text-surface-variant font-mono tabular-nums">
                  {item.mobileCount}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
