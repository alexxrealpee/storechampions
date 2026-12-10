import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, PackagePlus, Plus, Trash2, Upload } from 'lucide-react';
import { formatCOP } from '../../utils/format';
import { STATIC_PRODUCTS } from '../../data/remoteCatalog';
import { AdminProduct, adminApi } from '../api';
import { Chips, EmptyState, PageHeader, SearchBox, Spinner, Switch, btnGhost, btnPrimary, card, useConfirm, useToast } from '../ui';

type Filtro = 'todos' | 'ofertas' | 'visibles' | 'ocultos' | 'agotados';
const TANDA = 24;

export function Productos({
  products,
  loading,
  reload,
  onEdit,
  onNew,
}: {
  products: AdminProduct[];
  loading: boolean;
  reload: () => void;
  onEdit: (p: AdminProduct) => void;
  onNew: () => void;
}) {
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [busy, setBusy] = useState<string | null>(null);
  const toast = useToast();
  const confirm = useConfirm();

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return products.filter((p) => {
      const activo = p.activo !== false;
      if (filtro === 'visibles' && !activo) return false;
      if (filtro === 'ocultos' && activo) return false;
      if (filtro === 'agotados' && p.inStock !== false) return false;
      if (filtro === 'ofertas' && !p.isFlashDeal) return false;
      return !t || [p.name, p.brand, p.sku, p.id].some((v) => v?.toLowerCase().includes(t));
    });
  }, [products, q, filtro]);

  // Se dibujan por tandas de 24 (con 1.800+ productos el celular se pondría lento)
  const [mostrar, setMostrar] = useState(TANDA);
  const finRef = useRef<HTMLDivElement>(null);
  useEffect(() => setMostrar(TANDA), [q, filtro]);
  const quedan = lista.length - mostrar;
  useEffect(() => {
    const el = finRef.current;
    if (!el || quedan <= 0 || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setMostrar((m) => m + TANDA), {
      rootMargin: '600px 0px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, [quedan, mostrar]);

  const toggle = async (p: AdminProduct) => {
    const activo = !(p.activo !== false);
    setBusy(p.id);
    try {
      await adminApi.update(p.id, { ...p, activo });
      toast(activo ? `"${p.name}" ya se ve en la tienda` : `"${p.name}" quedó oculto`);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  // Ofertas: los productos marcados salen en "Ofertas activas" de la portada y en la página de Ofertas
  const toggleOferta = async (p: AdminProduct) => {
    const isFlashDeal = !p.isFlashDeal;
    setBusy(`oferta-${p.id}`);
    try {
      await adminApi.update(p.id, { ...p, isFlashDeal });
      toast(isFlashDeal ? `"${p.name}" ahora sale en Ofertas` : `"${p.name}" ya no sale en Ofertas`);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  // Eliminar un producto (con ventana de confirmación). Ocultarlo es la opción reversible.
  const eliminar = async (p: AdminProduct) => {
    const ok = await confirm({
      title: `¿Eliminar "${p.name}"?`,
      body: 'Se borra de la tienda y del panel para siempre; esto no se puede deshacer. Si solo quieres que no se vea, mejor apaga el interruptor para ocultarlo.',
      confirm: 'Eliminar producto',
      danger: true,
    });
    if (!ok) return;
    setBusy(`borrar-${p.id}`);
    try {
      await adminApi.remove(p.id);
      toast(`"${p.name}" se eliminó`);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(null);
    }
  };

  const importar = async () => {
    const ok = await confirm({
      title: `Importar ${STATIC_PRODUCTS.length} productos`,
      body: 'Los que ya existan no se modifican.',
      confirm: 'Importar',
    });
    if (!ok) return;
    try {
      const r = await adminApi.importar(STATIC_PRODUCTS);
      toast(`Importados ${r.creados}. Ya existían ${r.omitidos}.`);
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  if (loading && !products.length) return <Spinner />;

  const visibles = products.filter((p) => p.activo !== false).length;
  const agotados = products.filter((p) => p.inStock === false).length;
  const enOfertas = products.filter((p) => p.isFlashDeal).length;

  return (
    <div>
      <PageHeader
        title="Productos"
        subtitle={products.length ? `${visibles} visibles de ${products.length}` : undefined}
        actions={
          <div className="hidden lg:block">
            <button onClick={onNew} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Nuevo producto
            </button>
          </div>
        }
      />

      {products.length === 0 ? (
        <EmptyState
          icon={PackagePlus}
          title="Aún no hay productos en la base de datos"
          body="Mientras esté vacía, la tienda muestra el catálogo escrito en el código."
          action={
            <>
              <button onClick={importar} className={btnGhost}>
                <Upload className="h-4 w-4" /> Importar los {STATIC_PRODUCTS.length} actuales
              </button>
              <button onClick={onNew} className={btnPrimary}>Crear el primero</button>
            </>
          }
        />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3">
            <SearchBox value={q} onChange={setQ} placeholder="Buscar por nombre, marca o SKU" />
            <Chips
              value={filtro}
              onChange={setFiltro}
              options={[
                { key: 'todos', label: 'Todos', count: products.length },
                { key: 'ofertas', label: 'En ofertas', count: enOfertas },
                { key: 'visibles', label: 'Visibles', count: visibles },
                { key: 'ocultos', label: 'Ocultos', count: products.length - visibles },
                { key: 'agotados', label: 'Agotados', count: agotados },
              ]}
            />
            {filtro === 'ofertas' && (
              <p className="rounded-xl bg-primary-container/5 border border-primary-container/20 px-3.5 py-2.5 text-[13px] leading-snug">
                <Flame className="mr-1 inline h-4 w-4 -translate-y-px text-primary-container" />
                Estos productos salen en <strong>Ofertas activas</strong>: los primeros 8 (con stock) en la portada y todos en
                la página de Ofertas. Toca <strong>Oferta</strong> en cualquier producto para agregarlo o quitarlo.
              </p>
            )}
          </div>

          {lista.length === 0 ? (
            <p className={`${card} p-8 text-center text-sm text-secondary`}>Ningún producto coincide con la búsqueda.</p>
          ) : (
            <>
              {/* Celular: lista compacta (se ven más productos por pantalla). Desde tablet: tarjetas */}
              <ul className="flex flex-col gap-2 sm:grid sm:grid-cols-3 sm:gap-3 xl:grid-cols-4">
                {lista.slice(0, mostrar).map((p) => {
                  const activo = p.activo !== false;
                  const agotado = p.inStock === false;
                  return (
                    <li
                      key={p.id}
                      className={`${card} group relative flex items-center gap-3 overflow-hidden p-2 pr-3 transition hover:border-on-surface/30 sm:flex-col sm:items-stretch sm:gap-0 sm:p-0`}
                    >
                      {/* Botón eliminar sobre la foto (esquina inferior derecha) */}
                      <div className="pointer-events-none absolute z-10 left-2 top-1/2 h-16 w-16 -translate-y-1/2 sm:left-0 sm:top-0 sm:aspect-square sm:h-auto sm:w-full sm:translate-y-0">
                        <button
                          type="button"
                          onClick={() => eliminar(p)}
                          disabled={busy === `borrar-${p.id}`}
                          title="Eliminar producto"
                          aria-label={`Eliminar ${p.name}`}
                          className="pointer-events-auto absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-white/95 text-secondary shadow-md ring-1 ring-black/10 transition-colors hover:bg-primary-container hover:text-white disabled:opacity-50 cursor-pointer sm:bottom-2 sm:right-2 sm:h-9 sm:w-9"
                        >
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onEdit(p)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer sm:block sm:flex-none"
                        aria-label={`Editar ${p.name}`}
                      >
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-surface-container sm:aspect-square sm:h-auto sm:w-full sm:rounded-none">
                          <img
                            src={p.image}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className={`h-full w-full object-cover transition ${activo ? '' : 'opacity-40 grayscale'}`}
                          />
                          {!activo && (
                            <span className="absolute left-2 top-2 hidden rounded-full bg-on-surface px-2 py-0.5 text-[11px] font-bold text-white sm:block">Oculto</span>
                          )}
                          {p.discountPercent ? (
                            <span className="absolute right-2 top-2 hidden rounded-full bg-primary-container px-2 py-0.5 text-[11px] font-bold text-white sm:block">-{p.discountPercent}%</span>
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1 sm:p-3 sm:pb-1">
                          <p className="truncate text-[12px] text-secondary sm:text-[13px]">
                            {p.brand}
                            {!activo && <span className="font-semibold text-on-surface sm:hidden"> · Oculto</span>}
                            {agotado && <span className="font-semibold text-primary"> · Agotado</span>}
                          </p>
                          <p className="line-clamp-2 text-[13px] font-semibold leading-tight sm:min-h-[2.5em] sm:text-sm">{p.name}</p>
                          <p className="mt-0.5 font-display text-[13px] font-extrabold tabular-nums sm:hidden">
                            {formatCOP(p.price).replace(' COP', '')}
                            {p.discountPercent ? <span className="ml-1.5 text-primary-container">-{p.discountPercent}%</span> : null}
                          </p>
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center justify-between gap-2 sm:mt-auto sm:p-3 sm:pt-1">
                        <span className="hidden font-display font-extrabold tabular-nums sm:inline">{formatCOP(p.price).replace(' COP', '')}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleOferta(p)}
                            disabled={busy === `oferta-${p.id}`}
                            aria-pressed={!!p.isFlashDeal}
                            title={p.isFlashDeal ? 'Quitar de Ofertas activas' : 'Mostrar en Ofertas activas'}
                            className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[12px] font-bold transition-colors disabled:opacity-50 cursor-pointer ${
                              p.isFlashDeal
                                ? 'bg-primary-container text-white'
                                : 'border border-black/15 text-secondary hover:border-primary-container hover:text-primary-container'
                            }`}
                          >
                            <Flame className="h-3.5 w-3.5" />
                            Oferta
                          </button>
                          <Switch checked={activo} disabled={busy === p.id} onChange={() => toggle(p)} label={activo ? 'Ocultar de la tienda' : 'Mostrar en la tienda'} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {quedan > 0 && (
                <div ref={finRef} className="flex justify-center py-6">
                  <button type="button" onClick={() => setMostrar((m) => m + TANDA)} className={btnGhost}>
                    Ver más ({quedan.toLocaleString('es-CO')} restantes)
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Botón flotante en celular */}
      <button
        onClick={onNew}
        className="fixed bottom-20 right-4 z-30 grid h-14 w-14 place-items-center rounded-2xl bg-primary-container text-white shadow-lg shadow-primary-container/30 lg:hidden cursor-pointer"
        aria-label="Nuevo producto"
      >
        <Plus className="h-6 w-6" />
      </button>
    </div>
  );
}
