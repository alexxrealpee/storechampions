import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Check, Loader2, X } from 'lucide-react';

// ---------- Clases compartidas ----------
export const input =
  'w-full h-11 rounded-xl border border-border-subtle bg-white px-3.5 text-[15px] outline-none transition focus:border-on-surface focus:ring-4 focus:ring-on-surface/5 placeholder:text-secondary/60';
export const label = 'block text-[13px] font-semibold text-on-surface mb-1.5';
export const btnPrimary =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary-container px-5 text-sm font-bold text-white transition hover:bg-primary active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer';
export const btnDark =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-on-surface px-5 text-sm font-bold text-white transition hover:bg-inverse-surface active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer';
export const btnGhost =
  'inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border-subtle bg-white px-4 text-sm font-semibold text-on-surface transition hover:bg-surface-container-low disabled:opacity-50 cursor-pointer';
export const iconBtn =
  'grid h-10 w-10 place-items-center rounded-full text-secondary transition hover:bg-surface-container hover:text-on-surface cursor-pointer';
export const card = 'rounded-2xl bg-white border border-border-subtle';

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <div className={`grid place-items-center py-20 ${className}`}>
      <Loader2 className="h-6 w-6 animate-spin text-primary-container" />
    </div>
  );
}

// ---------- Interruptor ----------
export function Switch({
  checked,
  onChange,
  label: text,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={text}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
        checked ? 'bg-badge-shipping' : 'bg-surface-container-highest'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`}
      />
    </button>
  );
}

// ---------- Avisos (toast) ----------
type Toast = { id: number; text: string; tone: 'ok' | 'error' };
const ToastCtx = createContext<(text: string, tone?: 'ok' | 'error') => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const next = useRef(0);
  const push = useCallback((text: string, tone: 'ok' | 'error' = 'ok') => {
    const id = ++next.current;
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 6000 : 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:left-64"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold shadow-lg ${
              t.tone === 'error' ? 'bg-primary text-white' : 'bg-on-surface text-white'
            }`}
          >
            {t.tone === 'ok' ? <Check className="h-4 w-4 shrink-0" /> : <X className="h-4 w-4 shrink-0" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- Confirmación ----------
type ConfirmOpts = { title: string; body?: string; confirm: string; danger?: boolean };
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export const useConfirm = () => useContext(ConfirmCtx);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const ask = useCallback(
    (o: ConfirmOpts) => new Promise<boolean>((resolve) => setState({ ...o, resolve })),
    []
  );
  const close = (v: boolean) => {
    state?.resolve(v);
    setState(null);
  };
  useEffect(() => {
    if (!state) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {state && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center" onClick={() => close(false)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-title" className="font-display text-lg font-extrabold">{state.title}</h2>
            {state.body && <p className="mt-1.5 text-sm text-secondary">{state.body}</p>}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button className={btnGhost} onClick={() => close(false)}>Cancelar</button>
              <button
                autoFocus
                className={state.danger ? btnPrimary : btnDark}
                onClick={() => close(true)}
              >
                {state.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  );
}

// ---------- Encabezado de cada pantalla ----------
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight lg:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: React.ElementType;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-border-subtle bg-white px-6 py-14 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-surface-container">
        <Icon className="h-6 w-6 text-secondary" />
      </div>
      <p className="font-display text-lg font-bold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-secondary">{body}</p>
      {action && <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative flex-1 min-w-[200px]">
      <svg className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input type="search" className={`${input} pl-10`} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} aria-label={placeholder} />
    </div>
  );
}

export function Chips<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { key: T; label: string; count?: number }[];
}) {
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-none lg:mx-0 lg:px-0">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          onClick={() => onChange(o.key)}
          aria-pressed={value === o.key}
          className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition cursor-pointer ${
            value === o.key ? 'border-on-surface bg-on-surface text-white' : 'border-border-subtle bg-white text-on-surface hover:bg-surface-container-low'
          }`}
        >
          {o.label}
          {o.count !== undefined && (
            <span className={`tabular-nums ${value === o.key ? 'text-white/70' : 'text-secondary'}`}>{o.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export const waLink = (telefono: string, text = '') => {
  const d = telefono.replace(/\D/g, '');
  if (!d) return '';
  const num = d.length === 10 ? `57${d}` : d;
  return `https://wa.me/${num}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};

export const fechaCorta = (v?: string) => {
  if (!v) return '';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }) +
    ', ' + d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' });
};
