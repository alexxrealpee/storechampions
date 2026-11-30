import React, { useMemo, useState } from 'react';
import { PackagePlus, Plus, Upload } from 'lucide-react';
import { formatCOP } from '../../utils/format';
import { STATIC_PRODUCTS } from '../../data/remoteCatalog';
import { AdminProduct, adminApi } from '../api';
import { Chips, EmptyState, PageHeader, SearchBox, Spinner, Switch, btnGhost, btnPrimary, card, useConfirm, useToast } from '../ui';

type Filtro = 'todos' | 'visibles' | 'ocultos';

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
      return !t || [p.name, p.brand, p.sku].some((v) => v?.toLowerCase().includes(t));
    });
  }, [products, q, filtro]);

  const toggle = async (p: AdminProduct) => {
    const activo = !(p.activo !== false);
    setBusy(p.id);
    try {
      await adminApi.update(p.id, { ...p, activo });
      toast(activo ? `"${p.name}" ya se ve en la tienda` : `"${p.name}" quedó oculto`);
      reload();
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
      reload();
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  if (loading && !products.length) return <Spinner />;

  const visibles = products.filter((p) => p.activo !== false).length;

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
                { key: 'visibles', label: 'Visibles', count: visibles },
                { key: 'ocultos', label: 'Ocultos', count: products.length - visibles },
              ]}
            />
          </div>

          {lista.length === 0 ? (
            <p className={`${card} p-8 text-center text-sm text-secondary`}>Ningún producto coincide con la búsqueda.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {lista.map((p) => {
                const activo = p.activo !== false;
                return (
                  <li key={p.id} className={`${card} group flex flex-col overflow-hidden transition hover:border-on-surface/30`}>
                    <button type="button" onClick={() => onEdit(p)} className="relative block text-left cursor-pointer" aria-label={`Editar ${p.name}`}>
                      <div className="aspect-square bg-surface-container">
                        <img
                          src={p.image}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className={`h-full w-full object-cover transition ${activo ? '' : 'opacity-40 grayscale'}`}
                        />
                      </div>
                      {!activo && (
                        <span className="absolute left-2 top-2 rounded-full bg-on-surface px-2 py-0.5 text-[11px] font-bold text-white">Oculto</span>
                      )}
                      {p.discountPercent ? (
                        <span className="absolute right-2 top-2 rounded-full bg-primary-container px-2 py-0.5 text-[11px] font-bold text-white">-{p.discountPercent}%</span>
                      ) : null}
                      <div className="p-3 pb-1">
                        <p className="truncate text-[13px] text-secondary">{p.brand}</p>
                        <p className="line-clamp-2 min-h-[2.5em] text-sm font-semibold leading-tight">{p.name}</p>
                      </div>
                    </button>
                    <div className="mt-auto flex items-center justify-between gap-2 p-3 pt-1">
                      <span className="font-display font-extrabold tabular-nums">{formatCOP(p.price).replace(' COP', '')}</span>
                      <Switch checked={activo} disabled={busy === p.id} onChange={() => toggle(p)} label={activo ? 'Ocultar de la tienda' : 'Mostrar en la tienda'} />
                    </div>
                  </li>
                );
              })}
            </ul>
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
