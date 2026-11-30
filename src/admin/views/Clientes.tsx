import React, { useEffect, useMemo, useState } from 'react';
import { MessageCircle, Users } from 'lucide-react';
import { formatCOP } from '../../utils/format';
import { Cliente, adminApi } from '../api';
import { EmptyState, PageHeader, SearchBox, Spinner, card, useToast, waLink } from '../ui';

const desde = (v: string) =>
  new Date(v).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });

function EstadoCuenta({ c }: { c: Cliente }) {
  if (c.cuenta === 'migrado')
    return <span className="ml-2 rounded-full bg-surface-container px-2 py-0.5 align-middle text-[11px] font-semibold text-secondary" title="Viene de WooCommerce. Entra con su contraseña de siempre.">De WooCommerce</span>;
  if (c.cuenta === 'sin_clave')
    return <span className="ml-2 rounded-full bg-primary-fixed px-2 py-0.5 align-middle text-[11px] font-semibold text-primary" title="Se migró sin contraseña. No puede iniciar sesión hasta que le ayudes.">Sin contraseña</span>;
  return null;
}

function Avatar({ c }: { c: Cliente }) {
  return (
    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-container font-display font-extrabold">
      {(c.nombre || c.email).charAt(0).toUpperCase()}
    </div>
  );
}

export function Clientes() {
  const [clientes, setClientes] = useState<Cliente[] | null>(null);
  const [q, setQ] = useState('');
  const toast = useToast();

  useEffect(() => {
    adminApi
      .clientes()
      .then((r) => setClientes(r.clientes.filter((c) => c.rol === 'cliente')))
      .catch((e) => toast(e.message, 'error'));
  }, []);

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return clientes ?? [];
    return (clientes ?? []).filter((c) => [c.nombre, c.email, c.telefono, c.ciudad].some((v) => v?.toLowerCase().includes(t)));
  }, [clientes, q]);

  if (!clientes) return <Spinner />;
  const compradores = clientes.filter((c) => c.pedidos > 0).length;

  return (
    <div>
      <PageHeader
        title="Clientes"
        subtitle={clientes.length ? `${clientes.length} registrados, ${compradores} ya compraron` : undefined}
      />
      {clientes.length === 0 ? (
        <EmptyState icon={Users} title="Todavía no hay clientes" body="Cuando alguien cree su cuenta en la tienda, aparecerá aquí con sus pedidos." />
      ) : (
        <>
          <div className="mb-4">
            <SearchBox value={q} onChange={setQ} placeholder="Buscar por nombre, correo, teléfono o ciudad" />
          </div>
          {lista.length === 0 ? (
            <p className={`${card} p-8 text-center text-sm text-secondary`}>Ningún cliente coincide con la búsqueda.</p>
          ) : (
            <>
              {/* Celular y tablet: tarjetas */}
              <ul className="flex flex-col gap-2.5 lg:hidden">
                {lista.map((c) => {
                  const wa = waLink(c.telefono);
                  return (
                    <li key={c.id} className={`${card} flex items-center gap-3 p-3.5`}>
                      <Avatar c={c} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{c.nombre || 'Sin nombre'}<EstadoCuenta c={c} /></p>
                        <p className="truncate text-[13px] text-secondary">{c.email}</p>
                        <p className="text-[13px] text-secondary">
                          {c.pedidos ? `${c.pedidos} ${c.pedidos === 1 ? 'pedido' : 'pedidos'}, ${formatCOP(c.total_comprado)}` : 'Sin pedidos'}
                        </p>
                      </div>
                      {wa && (
                        <a href={wa} target="_blank" rel="noreferrer" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-whatsapp-green/10" aria-label={`WhatsApp de ${c.nombre}`}>
                          <MessageCircle className="h-5 w-5 text-whatsapp-green" />
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>

              {/* PC: tabla */}
              <div className={`${card} hidden overflow-hidden lg:block`}>
                <table className="w-full text-sm">
                  <thead className="bg-surface-container-low text-left text-[13px] text-secondary">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Cliente</th>
                      <th className="px-4 py-3 font-semibold">Contacto</th>
                      <th className="px-4 py-3 font-semibold">Ciudad</th>
                      <th className="px-4 py-3 text-right font-semibold">Pedidos</th>
                      <th className="px-4 py-3 text-right font-semibold">Total comprado</th>
                      <th className="px-4 py-3 font-semibold">Registro</th>
                      <th className="w-14 px-4 py-3"><span className="sr-only">WhatsApp</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {lista.map((c) => {
                      const wa = waLink(c.telefono);
                      return (
                        <tr key={c.id} className="hover:bg-surface-container-low/50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <Avatar c={c} />
                              <span className="font-semibold">{c.nombre || 'Sin nombre'}<EstadoCuenta c={c} /></span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="block">{c.email}</span>
                            <span className="block text-[13px] text-secondary">{c.telefono || 'Sin teléfono'}</span>
                          </td>
                          <td className="px-4 py-3">{c.ciudad || <span className="text-secondary">Sin indicar</span>}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{c.pedidos}</td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">{c.total_comprado ? formatCOP(c.total_comprado) : <span className="font-normal text-secondary">—</span>}</td>
                          <td className="px-4 py-3 text-secondary">{desde(c.creado_en)}</td>
                          <td className="px-4 py-3">
                            {wa && (
                              <a href={wa} target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center rounded-full hover:bg-whatsapp-green/10" aria-label={`WhatsApp de ${c.nombre}`}>
                                <MessageCircle className="h-4 w-4 text-whatsapp-green" />
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
