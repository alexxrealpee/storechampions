import { ORDER_STEPS } from '../account/AccountPanel';

/** statusStep 4 = pedido cancelado (0–3 son los pasos normales del envío) */
export const CANCELADO = 4;
export const esCancelado = (step?: number) => step === CANCELADO;
export const nombreEstado = (step?: number) => (esCancelado(step) ? 'Cancelado' : ORDER_STEPS[step ?? 0] ?? ORDER_STEPS[0]);

/** Color de cada estado: punto, etiqueta y fondo de la fila */
export const COLOR_ESTADO: Record<number, { punto: string; etiqueta: string; fila: string }> = {
  0: { punto: 'bg-emerald-500', etiqueta: 'bg-emerald-100 text-emerald-800 ring-emerald-300', fila: 'bg-emerald-50 hover:bg-emerald-100/70' }, // nuevo
  1: { punto: 'bg-amber-500', etiqueta: 'bg-amber-100 text-amber-800 ring-amber-300', fila: 'hover:bg-surface-container-low/60' },
  2: { punto: 'bg-sky-500', etiqueta: 'bg-sky-100 text-sky-800 ring-sky-300', fila: 'hover:bg-surface-container-low/60' },
  3: { punto: 'bg-violet-500', etiqueta: 'bg-violet-100 text-violet-800 ring-violet-300', fila: 'hover:bg-surface-container-low/60' },
  4: { punto: 'bg-red-500', etiqueta: 'bg-red-100 text-red-700 ring-red-300', fila: 'bg-red-50/40 opacity-75 hover:opacity-100' },
};
export const colorEstado = (step?: number) => COLOR_ESTADO[step ?? 0] ?? COLOR_ESTADO[0];

export function EtiquetaEstado({ step, className = '' }: { step?: number; className?: string }) {
  const c = colorEstado(step);
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-bold ring-1 ring-inset ${c.etiqueta} ${className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${c.punto}`} aria-hidden="true" />
      {step === 0 || step === undefined ? 'Nuevo · Confirmado' : nombreEstado(step)}
    </span>
  );
}
