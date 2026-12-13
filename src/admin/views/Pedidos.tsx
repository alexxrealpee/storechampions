import React, { useEffect, useMemo, useState } from 'react';
import { Ban, ChevronDown, Download, RotateCcw, Trash2, ExternalLink, FileText, ImageIcon, Loader2, MessageCircle, PackageOpen, Printer, X } from 'lucide-react';
import { TipoDespacho, compartirImagen, descargar, despachoFotos, despachoTexto, enviarDespacho, imprimir, pedidoImagen, pedidoTexto, whatsappTexto } from '../pedidoCompartir';
import { formatCOP } from '../../utils/format';
import { ORDER_STEPS } from '../../account/AccountPanel';
import { AdminPedido, adminApi, refrescar, useDatos } from '../api';
import { Chips, EmptyState, PageHeader, SearchBox, Spinner, btnGhost, card, fechaCorta, useConfirm, useToast, waLink } from '../ui';
import { CANCELADO, COLOR_ESTADO, EtiquetaEstado, colorEstado, esCancelado, nombreEstado } from '../estados';

type Filtro = 'todos' | '0' | '1' | '2' | '3' | '4';

function StepControl({ value, onChange, disabled }: { value: number; onChange: (v: number) => void; disabled: boolean }) {
  return (
    <div role="radiogroup" aria-label="Estado del pedido" className="grid grid-cols-4 gap-1 rounded-xl bg-surface-container p-1">
      {ORDER_STEPS.map((s, i) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={value === i}
          disabled={disabled}
          onClick={() => onChange(i)}
          className={`h-9 rounded-lg px-1 text-[12px] font-bold transition cursor-pointer disabled:cursor-wait sm:text-[13px] ${
            value === i ? `${COLOR_ESTADO[i].etiqueta} shadow-sm ring-1 ring-inset` : i < value ? 'text-on-surface' : 'text-secondary hover:text-on-surface'
          }`}
        >
          {s}
        </button>
      ))}
    </div>
  );
}

/** Comprobante ampliado en la misma página (sin abrir otra pestaña) */
function VisorComprobante({ url, titulo, onClose }: { url: string; titulo: string; onClose: () => void }) {
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      className="fixed inset-0 z-[80] flex flex-col bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-white" onClick={(e) => e.stopPropagation()}>
        <p className="truncate text-sm font-semibold">{titulo}</p>
        <div className="flex items-center gap-1.5">
          <a href={url} target="_blank" rel="noopener noreferrer" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" title="Abrir en otra pestaña">
            <ExternalLink className="h-4 w-4" />
          </a>
          <a href={url} download className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20" title="Descargar">
            <Download className="h-4 w-4" />
          </a>
          <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer" aria-label="Cerrar">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div className={`min-h-0 flex-1 ${zoom ? 'overflow-auto' : 'grid place-items-center overflow-hidden'} p-3`}>
        <img
          src={url}
          alt={titulo}
          onClick={(e) => {
            e.stopPropagation();
            setZoom((z) => !z);
          }}
          className={
            zoom
              ? 'mx-auto max-w-none w-[180%] sm:w-auto sm:max-w-[200%] cursor-zoom-out rounded-lg'
              : 'max-h-[calc(100dvh-7rem)] max-w-full object-contain cursor-zoom-in rounded-lg shadow-2xl'
          }
        />
      </div>
      <p className="pb-3 text-center text-xs text-white/60">Toca la imagen para acercar · Esc o toca afuera para cerrar</p>
    </div>
  );
}

/** Vista previa de la imagen del pedido con compartir, descargar e imprimir */
function VisorImagenPedido({ p, blob, onClose }: { p: AdminPedido; blob: Blob; onClose: () => void }) {
  const toast = useToast();
  const url = useMemo(() => URL.createObjectURL(blob), [blob]);
  const archivo = `pedido-${p.id}.png`;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      URL.revokeObjectURL(url);
    };
  }, [onClose, url]);
  const compartir = async () => {
    const ok = await compartirImagen(blob, archivo, `Pedido ${p.id} - Store Champions`);
    if (!ok) {
      // En computador no se puede adjuntar una imagen a WhatsApp desde la página: se descarga y se abre WhatsApp
      descargar(blob, archivo);
      window.open('https://web.whatsapp.com/', '_blank', 'noopener');
      toast('La imagen se descargó: adjúntala en el chat de WhatsApp (clip ➜ Fotos)');
    }
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={`Imagen del pedido ${p.id}`} className="fixed inset-0 z-[80] flex flex-col bg-black/85 backdrop-blur-sm" onClick={onClose}>
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-white" onClick={(e) => e.stopPropagation()}>
        <p className="truncate text-sm font-semibold">Pedido {p.id} · listo para imprimir</p>
        <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer" aria-label="Cerrar">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-3 pb-3">
        <img src={url} alt={`Pedido ${p.id}`} className="mx-auto w-full max-w-md rounded-lg shadow-2xl" onClick={(e) => e.stopPropagation()} />
      </div>
      <div className="flex flex-wrap justify-center gap-2 border-t border-white/10 bg-black/40 px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={compartir} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#25D366] px-5 text-sm font-bold text-[#0b2e17] cursor-pointer">
          <MessageCircle className="h-4 w-4" /> Enviar por WhatsApp
        </button>
        <button type="button" onClick={() => descargar(blob, archivo)} className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-bold text-white hover:bg-white/20 cursor-pointer">
          <Download className="h-4 w-4" /> Descargar
        </button>
        <button
          type="button"
          onClick={() => !imprimir(blob, `Pedido ${p.id}`) && toast('Permite las ventanas emergentes para imprimir', 'error')}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-5 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
        >
          <Printer className="h-4 w-4" /> Imprimir
        </button>
      </div>
    </div>
  );
}

function PedidoRow({
  p,
  onEstado,
  productos,
}: {
  p: AdminPedido;
  onEstado: (p: AdminPedido, step: number) => Promise<void>;
  productos: Map<string, { image: string; brand: string; sku?: string; name: string }>;
}) {
  const [open, setOpen] = useState(false);
  const [verComprobante, setVerComprobante] = useState(false);
  const [imagen, setImagen] = useState<Blob | null>(null);
  const [creandoImagen, setCreandoImagen] = useState(false);
  const toastFila = useToast();
  const [despachando, setDespachando] = useState<TipoDespacho | null>(null);
  const despachar = async (tipo: TipoDespacho) => {
    setDespachando(tipo);
    try {
      const fotos = await despachoFotos(p, productos);
      const r = await enviarDespacho(fotos, despachoTexto(p, tipo));
      if (r === 'manual')
        toastFila(
          `Texto copiado y ${fotos.length === 1 ? 'foto descargada' : `${fotos.length} fotos descargadas`}: en WhatsApp Web adjunta las fotos y pega el texto (Ctrl+V)`
        );
    } catch (e) {
      toastFila((e as Error).message, 'error');
    } finally {
      setDespachando(null);
    }
  };
  const crearImagen = async () => {
    setCreandoImagen(true);
    try {
      setImagen(await pedidoImagen(p, productos));
    } catch (e) {
      toastFila((e as Error).message, 'error');
    } finally {
      setCreandoImagen(false);
    }
  };
  const [busy, setBusy] = useState(false);
  const step = p.statusStep ?? 0;
  const confirm = useConfirm();
  const cancelar = async () => {
    const ok = await confirm({
      title: `¿Cancelar el pedido ${p.id}?`,
      body: 'El cliente lo verá como cancelado en su cuenta y deja de contar en las ventas. Puedes reactivarlo después si fue un error.',
      confirm: 'Cancelar pedido',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    await onEstado(p, CANCELADO);
    setBusy(false);
  };
  const reactivar = async () => {
    setBusy(true);
    await onEstado(p, 0);
    setBusy(false);
  };
  const eliminar = async () => {
    const ok = await confirm({
      title: `¿Eliminar el pedido ${p.id}?`,
      body: `Se borra para siempre del panel y de la cuenta del cliente (${p.customerName || p.cliente.nombre}). Esto no se puede deshacer.`,
      confirm: 'Eliminar pedido',
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await adminApi.eliminarPedido(p.pedidoId);
      toastFila(`Pedido ${p.id} eliminado`);
    } catch (e) {
      toastFila((e as Error).message, 'error');
      setBusy(false);
    }
  };
  const units = p.items.reduce((n, i) => n + i.quantity, 0);
  const nombre = p.customerName || p.cliente.nombre;
  const wa = waLink(p.phone || p.cliente.telefono, `Hola ${nombre}, te escribimos de Store Champions por tu pedido ${p.id}.`);

  return (
    <li className="flex flex-col">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex w-full items-center gap-3 p-4 text-left cursor-pointer ${colorEstado(step).fila} ${step === 0 ? 'border-l-4 border-emerald-500 pl-3' : ''}`}
      >
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${colorEstado(step).punto}`} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className={`truncate font-semibold ${esCancelado(step) ? 'line-through decoration-red-400' : ''}`}>{nombre}</p>
          <p className="truncate text-[13px] text-secondary">
            <span className="font-mono">{p.id}</span>, {fechaCorta(p.creadoEn)}
          </p>
        </div>
        <div className="hidden text-right sm:block">
          <p className="font-semibold tabular-nums">{formatCOP(p.total)}</p>
          <p className="text-[13px] text-secondary">{units} {units === 1 ? 'par' : 'pares'}</p>
        </div>
        <EtiquetaEstado step={step} className="shrink-0" />
        <ChevronDown className={`h-4 w-4 shrink-0 text-secondary transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="grid gap-5 border-t border-border-subtle bg-surface-container-low/50 p-4 lg:grid-cols-[1fr_340px]">
          <div className="flex flex-col gap-4">
            <ul className="divide-y divide-border-subtle rounded-xl bg-white">
              {p.items.map((i, idx) => {
                // Pedidos antiguos no guardaban la foto: se toma del catálogo actual
                const prod = productos.get(i.productId);
                const foto = i.image || prod?.image;
                const marca = i.brand || prod?.brand;
                const sku = i.sku || prod?.sku;
                return (
                  <li key={idx} className="flex items-center gap-3 px-3.5 py-3 text-sm">
                    {foto ? (
                      <img
                        src={foto}
                        alt={i.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-16 w-16 shrink-0 rounded-lg border border-black/10 object-cover sm:h-20 sm:w-20"
                      />
                    ) : (
                      <span className="grid h-16 w-16 shrink-0 place-items-center rounded-lg bg-surface-container text-secondary sm:h-20 sm:w-20">
                        <PackageOpen className="h-5 w-5" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      {marca && <p className="text-[11px] font-semibold uppercase tracking-wide text-secondary">{marca}</p>}
                      <p className="font-semibold leading-snug">{i.name}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5 text-[12px]">
                        <span className="rounded-md bg-on-surface px-2 py-0.5 font-bold text-white">Talla {i.size}</span>
                        {i.color && <span className="rounded-md bg-surface-container px-2 py-0.5 font-semibold">{i.color}</span>}
                        <span className="rounded-md bg-surface-container px-2 py-0.5 font-semibold">Cantidad: {i.quantity}</span>
                      </div>
                      <p className="mt-1 text-[12px] text-secondary">
                        {formatCOP(i.unitPrice)} c/u{sku ? ` · ${sku}` : ''}
                      </p>
                    </div>
                    <span className="shrink-0 self-start font-semibold tabular-nums">{formatCOP(i.unitPrice * i.quantity)}</span>
                  </li>
                );
              })}
              <li className="flex justify-between px-3.5 py-2.5 text-sm">
                <span className="text-secondary">Envío</span>
                <span className="tabular-nums">{p.shippingCost ? formatCOP(p.shippingCost) : 'Gratis'}</span>
              </li>
              {p.paymentMethod === 'Separado' && (
                <>
                  <li className="flex justify-between px-3.5 py-2.5 text-sm">
                    <span className="text-secondary">Abono pagado</span>
                    <span className="tabular-nums">{formatCOP(p.deposit ?? 0)}</span>
                  </li>
                  <li className="flex justify-between px-3.5 py-2.5 text-sm font-semibold">
                    <span>
                      Saldo pendiente
                      {p.reservedUntil ? (
                        <span className={`ml-1 font-normal ${new Date(`${p.reservedUntil}T23:59:59`) < new Date() ? 'text-red-700' : 'text-secondary'}`}>
                          · hasta el {new Date(`${p.reservedUntil}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' })}
                          {new Date(`${p.reservedUntil}T23:59:59`) < new Date() ? ' (vencido)' : ''}
                        </span>
                      ) : null}
                    </span>
                    <span className="tabular-nums">{formatCOP(p.balance ?? 0)}</span>
                  </li>
                </>
              )}
              {!!p.boldFee && (
                <li className="flex justify-between px-3.5 py-2.5 text-sm">
                  <span className="text-secondary">Pago con Bold</span>
                  <span className="tabular-nums">{formatCOP(p.boldFee)}</span>
                </li>
              )}
              {!!p.codFee && (
                <li className="flex justify-between px-3.5 py-2.5 text-sm">
                  <span className="text-secondary">Pago contra entrega</span>
                  <span className="tabular-nums">{formatCOP(p.codFee)}</span>
                </li>
              )}
              <li className="flex justify-between px-3.5 py-2.5 font-bold">
                <span>Total</span>
                <span className="tabular-nums">{formatCOP(p.total)}</span>
              </li>
            </ul>
          </div>
          <div className="flex flex-col gap-4">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              <dt className="text-secondary">Entregar a</dt>
              <dd className="font-semibold">{nombre}</dd>
              {p.document && (
                <>
                  <dt className="text-secondary">Documento</dt>
                  <dd className="tabular-nums">{p.document}</dd>
                </>
              )}
              <dt className="text-secondary">Dirección</dt>
              <dd>{p.address}, {p.city}</dd>
              <dt className="text-secondary">Teléfono</dt>
              <dd>{p.phone || p.cliente.telefono || 'Sin teléfono'}</dd>
              <dt className="text-secondary">Correo</dt>
              <dd className="break-all">{p.cliente.email || 'Compró sin cuenta'}</dd>
              <dt className="text-secondary">Pago</dt>
              <dd>
                {p.paymentMethod}
                {p.paidTo ? ` · ${p.paidTo}` : ''}
              </dd>
              {p.paymentMethod === 'Bold' && (
                <>
                  <dt className="text-secondary">Pago Bold</dt>
                  <dd className="flex flex-wrap items-center gap-2">
                    <span className={p.paymentStatus === 'APPROVED' ? 'font-semibold text-emerald-700' : 'font-semibold'}>
                      {BOLD_ESTADOS[p.paymentStatus ?? ''] ?? 'Sin confirmar'}
                    </span>
                    {p.paymentStatus !== 'APPROVED' && <VerificarBold codigo={p.id} />}
                  </dd>
                </>
              )}
              {p.receiptUrl && (
                <>
                  <dt className="text-secondary">Comprobante</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={() => setVerComprobante(true)}
                      className="group/comp flex flex-col items-start gap-1.5 text-left cursor-zoom-in"
                    >
                      <img
                        src={p.receiptUrl}
                        alt="Comprobante de pago"
                        loading="lazy"
                        className="h-40 w-32 rounded-lg border border-black/10 object-cover object-top shadow-sm transition group-hover/comp:shadow-md"
                      />
                      <span className="text-[13px] font-semibold underline">Ampliar comprobante</span>
                    </button>
                    {verComprobante && (
                      <VisorComprobante
                        url={p.receiptUrl}
                        titulo={`Comprobante · ${p.id} · ${nombre}`}
                        onClose={() => setVerComprobante(false)}
                      />
                    )}
                  </dd>
                </>
              )}
              {p.courier && (
                <>
                  <dt className="text-secondary">Envío por</dt>
                  <dd>{p.courier}</dd>
                </>
              )}
            </dl>
            <div>
              <p className="mb-1.5 text-[13px] font-semibold">Estado (el cliente lo ve en su cuenta)</p>
              {esCancelado(step) ? (
                <div className="flex flex-col gap-2 rounded-xl bg-red-50 p-3 ring-1 ring-inset ring-red-200">
                  <p className="flex items-center gap-1.5 text-[13px] font-bold text-red-700">
                    <Ban className="h-4 w-4" /> Pedido cancelado: no cuenta en las ventas
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" disabled={busy} onClick={reactivar} className={`${btnGhost} justify-center`}>
                      <RotateCcw className="h-4 w-4" /> Reactivar
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={eliminar}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" /> Eliminar pedido
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <StepControl
                    value={step}
                    disabled={busy}
                    onChange={async (v) => {
                      if (v === step) return;
                      setBusy(true);
                      await onEstado(p, v);
                      setBusy(false);
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={cancelar}
                    className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-bold text-red-600 hover:text-red-700 disabled:opacity-50 cursor-pointer"
                  >
                    <Ban className="h-4 w-4" /> Cancelar pedido
                  </button>
                </>
              )}
            </div>
            <div>
              <p className="mb-1.5 text-[13px] font-semibold">Enviar detalles por WhatsApp</p>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => whatsappTexto(pedidoTexto(p, productos))} className={`${btnGhost} justify-center`}>
                  <FileText className="h-4 w-4" /> Solo texto
                </button>
                <button type="button" onClick={crearImagen} disabled={creandoImagen} className={`${btnGhost} justify-center`}>
                  {creandoImagen ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                  Imagen para imprimir
                </button>
              </div>
            </div>
            {imagen && <VisorImagenPedido p={p} blob={imagen} onClose={() => setImagen(null)} />}
            <div>
              <p className="mb-1.5 text-[13px] font-semibold">Enviar a despacho (fotos con talla + datos)</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['pagamos', 'Pagamos envío', '❌'],
                    ['contraentrega', 'Contraentrega envío', '💵'],
                  ] as const
                ).map(([tipo, txt, ico]) => {
                  const sugerido = (tipo === 'contraentrega') === (p.paymentMethod === 'Contraentrega');
                  return (
                    <button
                      key={tipo}
                      type="button"
                      onClick={() => despachar(tipo)}
                      disabled={!!despachando}
                      className={`${btnGhost} justify-center ${sugerido ? 'border-whatsapp-green/60 bg-whatsapp-green/5' : ''}`}
                      title={sugerido ? 'Sugerido según el método de pago' : undefined}
                    >
                      {despachando === tipo ? <Loader2 className="h-4 w-4 animate-spin" /> : <span aria-hidden>{ico}</span>}
                      {txt}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[11px] text-secondary">
                En celular se abre “Compartir” con las fotos y el texto juntos. En computador se copia el texto y se descargan las fotos.
              </p>
            </div>
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className={btnGhost}>
                <MessageCircle className="h-4 w-4 text-whatsapp-green" /> Escribir al cliente
              </a>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

const BOLD_ESTADOS: Record<string, string> = {
  APPROVED: 'Aprobado',
  PENDING: 'Pendiente (PSE)',
  PROCESSING: 'Procesando',
  PENDIENTE: 'Sin confirmar',
  NO_TRANSACTION_FOUND: 'No pagó',
  REJECTED: 'Rechazado',
  FAILED: 'Falló',
  VOIDED: 'Anulado',
};

/** Consulta a Bold el estado real del pago y actualiza el pedido */
function VerificarBold({ codigo }: { codigo: string }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const verificar = async () => {
    setBusy(true);
    try {
      const r = await fetch(`/api/bold/estado/${encodeURIComponent(codigo)}`);
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'No se pudo consultar Bold');
      toast(`Bold: ${BOLD_ESTADOS[d.estado] ?? d.estado}`);
      refrescar('pedidos', 'resumen');
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" onClick={verificar} disabled={busy} className="rounded-full border border-black/15 px-2.5 py-0.5 text-xs font-semibold hover:bg-black/5 disabled:opacity-50 cursor-pointer">
      {busy ? 'Consultando…' : 'Verificar en Bold'}
    </button>
  );
}

export function Pedidos() {
  const { data: pedidos, error } = useDatos('pedidos');
  // Catálogo del panel (ya guardado en memoria): fotos de los productos en pedidos antiguos
  const { data: listaProductos } = useDatos('productos');
  const productos = useMemo(
    () => new Map((listaProductos ?? []).map((x) => [x.id, { image: x.image, brand: x.brand, sku: x.sku, name: x.name }])),
    [listaProductos]
  );
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [q, setQ] = useState('');
  const toast = useToast();

  useEffect(() => {
    if (error) toast(error, 'error');
  }, [error, toast]);

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (pedidos ?? []).filter((p) => {
      if (filtro !== 'todos' && String(p.statusStep ?? 0) !== filtro) return false;
      if (!t) return true;
      return [p.id, p.customerName, p.cliente.nombre, p.cliente.email, p.city, p.phone, p.document].some((v) => v?.toLowerCase().includes(t));
    }).sort((a, b) => +new Date(b.creadoEn) - +new Date(a.creadoEn)); // el más nuevo arriba
  }, [pedidos, filtro, q]);

  const onEstado = async (p: AdminPedido, step: number) => {
    try {
      await adminApi.setEstado(p.pedidoId, step);
      toast(`Pedido ${p.id}: ${nombreEstado(step)}`);
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  if (!pedidos) return <Spinner />;
  const count = (s: number) => pedidos.filter((p) => (p.statusStep ?? 0) === s).length;

  return (
    <div>
      <PageHeader title="Pedidos" subtitle={`${pedidos.length} en total`} />
      {pedidos.length === 0 ? (
        <EmptyState
          icon={PackageOpen}
          title="Todavía no hay pedidos"
          body="Aquí verás cada pedido de la tienda, con o sin cuenta del cliente, con su dirección y su estado de envío."
        />
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3">
            <SearchBox value={q} onChange={setQ} placeholder="Buscar por cliente, código o ciudad" />
            <Chips
              value={filtro}
              onChange={setFiltro}
              options={[
                { key: 'todos', label: 'Todos', count: pedidos.length },
                ...ORDER_STEPS.map((s, i) => ({ key: String(i) as Filtro, label: i === 0 ? 'Nuevos' : s, count: count(i) })),
                { key: '4' as Filtro, label: 'Cancelados', count: count(CANCELADO) },
              ]}
            />
          </div>
          {lista.length === 0 ? (
            <p className={`${card} p-8 text-center text-sm text-secondary`}>Ningún pedido coincide con la búsqueda.</p>
          ) : (
            <ul className={`${card} divide-y divide-border-subtle overflow-hidden`}>
              {lista.map((p) => (
                <PedidoRow key={p.pedidoId} p={p} onEstado={onEstado} productos={productos} />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
