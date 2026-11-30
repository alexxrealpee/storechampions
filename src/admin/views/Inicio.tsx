import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, PackageOpen, Upload } from 'lucide-react';
import { formatCOP } from '../../utils/format';
import { ORDER_STEPS } from '../../account/AccountPanel';
import { STATIC_PRODUCTS } from '../../data/remoteCatalog';
import { AdminPedido, Resumen, adminApi } from '../api';
import { EmptyState, Spinner, btnDark, btnGhost, btnPrimary, card, fechaCorta, useConfirm, useToast, waLink } from '../ui';

export function Inicio({ email, onGo }: { email: string; onGo: (v: 'pedidos' | 'productos') => void }) {
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [pedidos, setPedidos] = useState<AdminPedido[] | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const toast = useToast();
  const confirm = useConfirm();

  const load = () => {
    adminApi.resumen().then(setResumen).catch((e) => toast(e.message, 'error'));
    adminApi.pedidos().then((r) => setPedidos(r.pedidos)).catch((e) => toast(e.message, 'error'));
  };
  useEffect(load, []);

  const avanzar = async (p: AdminPedido) => {
    const next = (p.statusStep ?? 0) + 1;
    setBusyId(p.pedidoId);
    try {
      await adminApi.setEstado(p.pedidoId, next);
      setPedidos((list) => list?.map((x) => (x.pedidoId === p.pedidoId ? { ...x, statusStep: next } : x)) ?? null);
      toast(`Pedido ${p.id}: ${ORDER_STEPS[next]}`);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const importar = async () => {
    const ok = await confirm({
      title: `Importar ${STATIC_PRODUCTS.length} productos`,
      body: 'Se copian a la base de datos los productos que hoy están escritos en el código. Luego podrás editarlos uno por uno.',
      confirm: 'Importar',
    });
    if (!ok) return;
    try {
      const r = await adminApi.importar(STATIC_PRODUCTS);
      toast(`Importados ${r.creados} productos`);
      load();
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  if (!resumen || !pedidos) return <Spinner />;

  const porAtender = pedidos
    .filter((p) => (p.statusStep ?? 0) < 3)
    .sort((a, b) => (a.statusStep ?? 0) - (b.statusStep ?? 0) || +new Date(a.creadoEn) - +new Date(b.creadoEn));
  const hora = new Date().getHours();
  const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight lg:text-[28px]">{saludo}</h1>
        <p className="mt-0.5 text-sm text-secondary">{email}</p>
      </div>

      {/* Cifras: una sola franja, de izquierda a derecha por importancia */}
      <dl className={`${card} grid grid-cols-2 divide-border-subtle lg:grid-cols-4 lg:divide-x [&>div]:p-4 [&>div]:lg:p-5`}>
        <div className="border-b border-r border-border-subtle lg:border-0">
          <dt className="text-[13px] text-secondary">Ventas en 30 días</dt>
          <dd className="mt-1 font-display text-xl font-extrabold tabular-nums lg:text-2xl">{formatCOP(resumen.ultimos30.ventas).replace(' COP', '')}</dd>
        </div>
        <div className="border-b border-border-subtle lg:border-0">
          <dt className="text-[13px] text-secondary">Pedidos en 30 días</dt>
          <dd className="mt-1 font-display text-xl font-extrabold tabular-nums lg:text-2xl">{resumen.ultimos30.pedidos}</dd>
        </div>
        <div className="border-r border-border-subtle lg:border-0">
          <dt className="text-[13px] text-secondary">Clientes registrados</dt>
          <dd className="mt-1 font-display text-xl font-extrabold tabular-nums lg:text-2xl">{resumen.clientes}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-secondary">Productos visibles</dt>
          <dd className="mt-1 font-display text-xl font-extrabold tabular-nums lg:text-2xl">
            {resumen.productos.activos}
            <span className="text-sm font-semibold text-secondary"> de {resumen.productos.total}</span>
          </dd>
        </div>
      </dl>

      {resumen.productos.total === 0 && (
        <div className="flex flex-col gap-4 rounded-3xl bg-on-surface p-6 text-white sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="font-display text-lg font-bold">Tu catálogo aún no está en la base de datos</p>
            <p className="mt-1 text-sm text-white/70">
              La tienda está mostrando los {STATIC_PRODUCTS.length} productos del código. Impórtalos para poder editarlos desde aquí.
            </p>
          </div>
          <button onClick={importar} className={`${btnPrimary} shrink-0`}>
            <Upload className="h-4 w-4" /> Importar catálogo
          </button>
        </div>
      )}

      <section>
        <div className="mb-3 flex items-end justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">Por atender</h2>
            <p className="text-[13px] text-secondary">Los más antiguos primero. Avanza cada pedido cuando cambie de etapa.</p>
          </div>
          {pedidos.length > 0 && (
            <button onClick={() => onGo('pedidos')} className="hidden text-sm font-semibold text-primary-container hover:underline sm:block cursor-pointer">
              Ver todos los pedidos
            </button>
          )}
        </div>

        {porAtender.length === 0 ? (
          <EmptyState
            icon={pedidos.length ? CheckCircle2 : PackageOpen}
            title={pedidos.length ? 'Todo al día' : 'Todavía no hay pedidos'}
            body={
              pedidos.length
                ? 'Todos los pedidos ya van en camino.'
                : 'Cuando un cliente con cuenta haga un pedido, aparecerá aquí para que lo prepares.'
            }
          />
        ) : (
          <ul className={`${card} divide-y divide-border-subtle overflow-hidden`}>
            {porAtender.slice(0, 8).map((p) => {
              const step = p.statusStep ?? 0;
              const units = p.items.reduce((n, i) => n + i.quantity, 0);
              const wa = waLink(p.phone || p.cliente.telefono, `Hola ${p.customerName || p.cliente.nombre}, te escribimos de Store Champions por tu pedido ${p.id}.`);
              return (
                <li key={p.pedidoId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {p.customerName || p.cliente.nombre}
                      <span className="font-normal text-secondary"> en {p.city}</span>
                    </p>
                    <p className="truncate text-[13px] text-secondary">
                      {units} {units === 1 ? 'par' : 'pares'}, {formatCOP(p.total)}, {fechaCorta(p.creadoEn)}
                    </p>
                  </div>
                  <span className="w-fit rounded-full bg-surface-container px-2.5 py-1 text-xs font-bold">{ORDER_STEPS[step]}</span>
                  <div className="flex gap-2">
                    {wa && (
                      <a href={wa} target="_blank" rel="noreferrer" className={`${btnGhost} px-3`} aria-label="Escribir por WhatsApp">
                        <MessageCircle className="h-4 w-4 text-whatsapp-green" />
                      </a>
                    )}
                    <button onClick={() => avanzar(p)} disabled={busyId === p.pedidoId} className={`${btnDark} h-10 flex-1 sm:flex-none`}>
                      Pasar a {ORDER_STEPS[step + 1]}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
