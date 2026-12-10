import React, { useState } from 'react';

export type SizeLine = 'dama' | 'caballero';

type Row = { co: string; us: string; eur: string; cm: string };

const TABLAS: Record<SizeLine, Row[]> = {
  dama: [
    { co: '35', us: '5 / 5.5', eur: '36', cm: '22.5' },
    { co: '36', us: '6', eur: '37', cm: '23.5' },
    { co: '37', us: '6.5 / 7', eur: '38', cm: '24' },
    { co: '38', us: '7.5 / 8', eur: '39', cm: '25' },
  ],
  caballero: [
    { co: '37', us: '7', eur: '40', cm: '25' },
    { co: '38', us: '8', eur: '41', cm: '26' },
    { co: '39 / 40', us: '8.5 / 9', eur: '42', cm: '26.5' },
    { co: '41', us: '9.5', eur: '43', cm: '27' },
    { co: '42', us: '10', eur: '44', cm: '28' },
  ],
};

const LABEL: Record<SizeLine, string> = { dama: 'Tallas dama', caballero: 'Tallas caballero' };

/** Las tallas de los productos están en EUR: se resalta la fila cuyo EUR coincide con la talla elegida */
const matches = (row: Row, size?: string) => !!size && row.eur.split('/').some((v) => v.trim() === size.trim());

/** Línea que conviene mostrar primero según el producto y la talla elegida. */
export function defaultLine(gender?: string, size?: string): SizeLine {
  if (gender === 'Dama') return 'dama';
  if (gender === 'Hombre') return 'caballero';
  return Number(size) > 0 && Number(size) <= 39 ? 'dama' : 'caballero';
}

/** ¿Las tallas del producto son de calzado (números)? La ropa (S, M, L…) no usa esta tabla. */
export const isShoeSizes = (sizes: string[]) => sizes.some((s) => /^\d/.test(s));

export const SizeGuide: React.FC<{ initial?: SizeLine; selectedSize?: string }> = ({
  initial = 'caballero',
  selectedSize,
}) => {
  const [line, setLine] = useState<SizeLine>(initial);
  const rows = TABLAS[line];

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label="Tipo de talla" className="grid grid-cols-2 gap-2">
        {(Object.keys(TABLAS) as SizeLine[]).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={line === k}
            onClick={() => setLine(k)}
            className={`h-10 rounded-xl text-xs font-bold uppercase tracking-wide border transition-colors cursor-pointer ${
              line === k
                ? 'bg-on-surface text-surface-card border-on-surface'
                : 'bg-surface-card text-on-surface border-border-subtle hover:border-on-surface/40'
            }`}
          >
            {LABEL[k]}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-border-subtle">
        <table className="w-full text-center text-xs tabular-nums">
          <caption className="sr-only">{LABEL[line]}: equivalencias de talla</caption>
          <thead className="bg-surface-container text-on-surface-variant font-bold">
            <tr>
              <th scope="col" className="py-2.5 text-on-surface">EUR</th>
              <th scope="col" className="py-2.5">CO</th>
              <th scope="col" className="py-2.5">US</th>
              <th scope="col" className="py-2.5">CM</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const sel = matches(r, selectedSize);
              return (
                <tr
                  key={r.co}
                  aria-current={sel ? 'true' : undefined}
                  className={
                    sel
                      ? 'bg-badge-new text-on-primary font-bold'
                      : i % 2
                        ? 'bg-surface-container-low'
                        : 'bg-surface-card'
                  }
                >
                  <th scope="row" className="py-2.5 font-extrabold">{r.eur}</th>
                  <td className="py-2.5">{r.co}</td>
                  <td className="py-2.5">{r.us}</td>
                  <td className="py-2.5 font-semibold">{r.cm}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] leading-relaxed text-on-surface-variant">
        Las tallas de la tienda están en EUR. Mide tu pie desde el talón hasta el dedo más largo y busca ese valor en la columna CM. Si quedas entre dos
        tallas, elige la mayor.
      </p>
    </div>
  );
};
