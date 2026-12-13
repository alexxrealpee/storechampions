import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, MessageCircleHeart, X } from 'lucide-react';
import { resenasActuales } from '../data/catalog';

/** Capturas de reseñas de clientes (se suben en el panel). Si no hay, la sección no se muestra. */
export function ReviewsSection() {
  const [fotos] = useState(resenasActuales);
  const [abierta, setAbierta] = useState<number | null>(null);
  const tira = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (abierta === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAbierta(null);
      if (e.key === 'ArrowRight') setAbierta((i) => (i === null ? i : (i + 1) % fotos.length));
      if (e.key === 'ArrowLeft') setAbierta((i) => (i === null ? i : (i - 1 + fotos.length) % fotos.length));
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [abierta, fotos.length]);

  if (!fotos.length) return null;
  const mover = (dir: number) => tira.current?.scrollBy({ left: dir * tira.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <section id="resenas" className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-8 w-full flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-lg sm:text-2xl text-on-surface uppercase tracking-tight font-extrabold flex items-center gap-2">
            <MessageCircleHeart className="w-5 h-5 sm:w-6 sm:h-6 text-primary-container" />
            Lo que dicen nuestros clientes
          </h3>
          <p className="text-[13px] sm:text-sm text-on-surface-variant mt-0.5">
            Mensajes reales de clientes que ya recibieron sus pares. Toca una para verla completa.
          </p>
        </div>
        <div className="hidden md:flex gap-2 shrink-0">
          <button type="button" onClick={() => mover(-1)} aria-label="Ver reseñas anteriores" className="w-10 h-10 rounded-full border border-border-subtle bg-white grid place-items-center hover:bg-surface-container cursor-pointer">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button type="button" onClick={() => mover(1)} aria-label="Ver más reseñas" className="w-10 h-10 rounded-full border border-border-subtle bg-white grid place-items-center hover:bg-surface-container cursor-pointer">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div ref={tira} className="flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory scroll-px-4 scrollbar-none -mx-4 px-4 md:mx-0 md:px-0 pb-1">
        {fotos.map((url, i) => (
          <button
            key={url + i}
            type="button"
            onClick={() => setAbierta(i)}
            className="snap-start shrink-0 h-80 sm:h-96 rounded-2xl overflow-hidden border border-border-subtle bg-surface-container shadow-sm hover:shadow-md transition-shadow cursor-zoom-in"
            aria-label={`Ver reseña ${i + 1} de ${fotos.length}`}
          >
            <img src={url} alt={`Reseña de cliente ${i + 1}`} loading="lazy" decoding="async" className="h-full w-auto max-w-[78vw] sm:max-w-none object-contain" />
          </button>
        ))}
      </div>

      {abierta !== null && (
        <div role="dialog" aria-modal="true" aria-label="Reseña de cliente" className="fixed inset-0 z-[80] bg-black/85 flex items-center justify-center p-4" onClick={() => setAbierta(null)}>
          <img
            src={fotos[abierta]}
            alt={`Reseña de cliente ${abierta + 1}`}
            className="max-h-[calc(100dvh-6rem)] max-w-full rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
          <button type="button" aria-label="Cerrar" onClick={() => setAbierta(null)} className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/15 text-white grid place-items-center hover:bg-white/25 cursor-pointer">
            <X className="w-6 h-6" />
          </button>
          {fotos.length > 1 && (
            <>
              <button type="button" aria-label="Reseña anterior" onClick={(e) => { e.stopPropagation(); setAbierta((abierta - 1 + fotos.length) % fotos.length); }} className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 text-white grid place-items-center hover:bg-white/25 cursor-pointer">
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button type="button" aria-label="Reseña siguiente" onClick={(e) => { e.stopPropagation(); setAbierta((abierta + 1) % fotos.length); }} className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 text-white grid place-items-center hover:bg-white/25 cursor-pointer">
                <ChevronRight className="w-6 h-6" />
              </button>
              <p className="absolute bottom-4 inset-x-0 text-center text-sm font-semibold text-white/80 tabular-nums">{abierta + 1} / {fotos.length}</p>
            </>
          )}
        </div>
      )}
    </section>
  );
}
