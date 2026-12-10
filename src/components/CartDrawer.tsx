import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  Landmark,
  Upload,
  MessageCircle,
  Minus,
  Package,
  PackageCheck,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { BANK_ACCOUNTS, COLOMBIAN_DEPARTMENTS } from '../data/catalog';
import { CartItem, OrderRecord, PaymentMethod } from '../types/store';
import { WHATSAPP_MAYORISTA, WHATSAPP_VENTAS, buildWhatsAppUrl, formatCOP, generateOrderCode, priceFor, variantFor } from '../utils/format';
import { ResilientImage } from './ResilientImage';
import { useAccount } from '../account/AccountContext';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (productId: string, size: string, color: string | undefined, delta: number) => void;
  onRemoveItem: (productId: string, size: string, color: string | undefined) => void;
  onClearCart: () => void;
  onOrderCreated: (order: OrderRecord) => void;
  onTrackOrder: (orderId: string) => void;
  /** Abre el carrito (al volver de pagar con Bold) */
  onRequestOpen?: () => void;
}

/** El envío es gratis en todos los productos, a toda Colombia */
/** Costo adicional por cada producto (par) cuando el cliente paga al recibir (contra entrega) */
const COD_FEE = 20000;
const BOLD_PENDING_KEY = 'sc_bold_pendiente';
const DATOS_ENVIO_KEY = 'sc_datos_envio';
const METODOS_VALIDOS: PaymentMethod[] = ['Transferencia', 'Contraentrega', 'Bold', 'Separado'];
type DatosEnvio = Partial<{
  customerName: string;
  documentId: string;
  phone: string;
  department: string;
  cityName: string;
  address: string;
  paymentMethod: string;
}>;
function leerDatosEnvio(): DatosEnvio {
  try {
    const d = JSON.parse(localStorage.getItem(DATOS_ENVIO_KEY) || '{}');
    return d && typeof d === 'object' ? d : {};
  } catch {
    return {};
  }
}
function guardarDatosEnvio(d: DatosEnvio) {
  try {
    localStorage.setItem(DATOS_ENVIO_KEY, JSON.stringify(d));
  } catch {
    /* modo incógnito o sin espacio: no pasa nada */
  }
}
/** Costo adicional por pagar con Bold: 11 % del total (productos + envío). El servidor cobra lo mismo. */
const BOLD_FEE_RATE = 0.11;
/** Separar producto: abono fijo y plazo para pagar el resto. Si no paga en el plazo, pierde el abono. */
const SEPARADO_ABONO = 50000;
const SEPARADO_MESES = 1;
const fechaLarga = (d: Date) => d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
  onTrackOrder,
  onRequestOpen,
}) => {
  const { user, saveOrder } = useAccount();
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  // Los datos de envío se recuerdan en este navegador para la próxima compra (aunque no tenga cuenta)
  const guardados = leerDatosEnvio();
  const [customerName, setCustomerName] = useState(guardados.customerName ?? '');
  const [documentId, setDocumentId] = useState(guardados.documentId ?? '');
  const [phone, setPhone] = useState(guardados.phone ?? '');
  const [department, setDepartment] = useState(guardados.department ?? '');
  const [cityName, setCityName] = useState(guardados.cityName ?? '');
  const [address, setAddress] = useState(guardados.address ?? '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    METODOS_VALIDOS.includes(guardados.paymentMethod as PaymentMethod)
      ? (guardados.paymentMethod as PaymentMethod)
      : 'Contraentrega'
  );
  useEffect(() => {
    const t = setTimeout(
      () => guardarDatosEnvio({ customerName, documentId, phone, department, cityName, address, paymentMethod }),
      300
    );
    return () => clearTimeout(t);
  }, [customerName, documentId, phone, department, cityName, address, paymentMethod]);
  const hayDatosGuardados = !!(customerName || documentId || phone || department || cityName || address);
  const borrarDatosEnvio = () => {
    setCustomerName('');
    setDocumentId('');
    setPhone('');
    setDepartment('');
    setCityName('');
    setAddress('');
    try {
      localStorage.removeItem(DATOS_ENVIO_KEY);
    } catch {
      /* sin almacenamiento */
    }
  };
  const [formError, setFormError] = useState('');
  // Transferencia: el cliente paga y sube la foto del comprobante antes de confirmar
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptPreview, setReceiptPreview] = useState('');
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const [accountId, setAccountId] = useState(BANK_ACCOUNTS[0].id);
  const account = BANK_ACCOUNTS.find((a) => a.id === accountId) ?? BANK_ACCOUNTS[0];
  const isSeparado = paymentMethod === 'Separado';
  // Transferencia y Separado se pagan igual: a una de las cuentas, subiendo el comprobante
  const isTransfer = paymentMethod === 'Transferencia' || isSeparado;
  const [aceptaSeparado, setAceptaSeparado] = useState(false);
  const separadoHasta = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() + SEPARADO_MESES);
    return d;
  })();

  const uploadReceipt = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Sube el comprobante como foto o captura de pantalla.');
      return;
    }
    setFormError('');
    setReceiptBusy(true);
    setReceiptPreview(URL.createObjectURL(file));
    try {
      const fd = new FormData();
      fd.append('comprobante', file);
      const r = await fetch('/api/comprobante', { method: 'POST', body: fd });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.url) throw new Error(data.error || 'No se pudo subir el comprobante.');
      setReceiptUrl(data.url);
    } catch (e) {
      setReceiptUrl('');
      setReceiptPreview('');
      setFormError((e as Error).message);
    } finally {
      setReceiptBusy(false);
    }
  };

  // ---------- Pago con Bold ----------
  const isBold = paymentMethod === 'Bold';
  const [boldBusy, setBoldBusy] = useState('');

  const loadBold = () =>
    new Promise<void>((resolve, reject) => {
      const w = window as Window & { BoldCheckout?: unknown };
      if (w.BoldCheckout) return resolve();
      const src = 'https://checkout.bold.co/library/boldPaymentButton.js';
      let el = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
      if (!el) {
        el = document.createElement('script');
        el.src = src;
        document.head.appendChild(el);
      }
      window.addEventListener('boldCheckoutLoaded', () => resolve(), { once: true });
      window.addEventListener('boldCheckoutLoadFailed', () => reject(new Error('No se pudo cargar Bold')), { once: true });
      el.addEventListener('error', () => reject(new Error('No se pudo cargar Bold')), { once: true });
      setTimeout(() => (w.BoldCheckout ? resolve() : reject(new Error('Bold tardó demasiado en cargar'))), 15000);
    });

  const payWithBold = async (order: OrderRecord) => {
    setBoldBusy('Preparando el pago…');
    try {
      const r = await fetch('/api/bold/firma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id, items: order.items }),
      });
      const firma = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(firma.error || 'No se pudo preparar el pago con Bold.');
      // El total que se cobra es el que calculó el servidor con los precios guardados
      const pedido: OrderRecord = { ...order, total: firma.amount, boldFee: firma.boldFee, paymentStatus: 'PENDIENTE' };
      await saveOrder(pedido).catch(() => {});
      localStorage.setItem(BOLD_PENDING_KEY, JSON.stringify(pedido));
      setBoldBusy('Abriendo Bold…');
      await loadBold();
      const BoldCheckout = (window as unknown as { BoldCheckout: new (cfg: Record<string, unknown>) => { open: () => void } })
        .BoldCheckout;
      const checkout = new BoldCheckout({
        orderId: firma.orderId,
        currency: firma.currency,
        amount: String(firma.amount),
        apiKey: firma.apiKey,
        integritySignature: firma.integritySignature,
        redirectionUrl: `${window.location.origin}/`,
        description: `Pedido ${order.id} - Store Champions`,
      });
      checkout.open();
      setBoldBusy('');
    } catch (e) {
      setBoldBusy('');
      setFormError((e as Error).message);
    }
  };

  // Al volver de Bold: ?bold-order-id=…&bold-tx-status=… → se consulta el estado real del pago
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const boldId = params.get('bold-order-id');
    if (!boldId) return;
    window.history.replaceState(null, '', window.location.pathname + window.location.hash);
    let pedido: OrderRecord | null = null;
    try {
      pedido = JSON.parse(localStorage.getItem(BOLD_PENDING_KEY) || 'null');
    } catch {
      pedido = null;
    }
    if (!pedido || pedido.id !== boldId) return;
    const order = pedido;
    onRequestOpen?.();
    setStep('checkout');
    setBoldBusy('Verificando tu pago con Bold…');
    let alive = true;
    (async () => {
      let estado = params.get('bold-tx-status')?.toUpperCase() || '';
      for (let intento = 0; intento < 8 && alive; intento++) {
        try {
          const r = await fetch(`/api/bold/estado/${encodeURIComponent(boldId)}`);
          if (r.ok) estado = (await r.json()).estado || estado;
        } catch {
          /* se reintenta */
        }
        if (['APPROVED', 'REJECTED', 'FAILED', 'VOIDED'].includes(estado)) break;
        await new Promise((ok) => setTimeout(ok, 2500));
      }
      if (!alive) return;
      setBoldBusy('');
      if (estado === 'APPROVED' || estado === 'PENDING' || estado === 'PROCESSING') {
        const final = { ...order, paymentStatus: estado };
        localStorage.removeItem(BOLD_PENDING_KEY);
        onOrderCreated(final);
        onClearCart();
        setConfirmedOrder(final);
        setStep('confirmed');
      } else {
        setFormError(
          estado === 'NO_TRANSACTION_FOUND' || !estado
            ? 'No se completó el pago con Bold. Puedes intentarlo de nuevo o elegir otro método.'
            : 'Bold rechazó el pago. Intenta con otro medio de pago o elige transferencia.'
        );
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const copyAccount = (id: string, numero: string) => {
    navigator.clipboard?.writeText(numero).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(''), 2000);
    });
  };
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  // Si el cliente inició sesión, llena el formulario con sus datos guardados
  useEffect(() => {
    if (!user) return;
    if (user.nombre && user.rol !== 'admin') setCustomerName((v) => v || user.nombre);
    if (user.telefono) setPhone((v) => v || user.telefono);
    if (user.ciudad) {
      // Se guarda como "Ipiales, Nariño"
      const parts = user.ciudad.split(',').map((x) => x.trim());
      const dep = parts.length > 1 ? parts[parts.length - 1] : '';
      if (COLOMBIAN_DEPARTMENTS.includes(dep)) {
        setDepartment((v) => v || dep);
        setCityName((v) => v || parts.slice(0, -1).join(', '));
      } else if (COLOMBIAN_DEPARTMENTS.includes(user.ciudad)) {
        setDepartment((v) => v || user.ciudad!);
      } else setCityName((v) => v || user.ciudad!);
    }
    if (user.direccion) setAddress((v) => v || user.direccion);
  }, [user]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + priceFor(item.product, item.size, item.color) * item.quantity, 0);
  const shippingCost = 0;
  // El recargo de contra entrega se suma solo en el paso de pago, cuando el cliente ya eligió el método
  // Contra entrega: $20.000 por cada producto (2 pares = $40.000)
  const unidades = items.reduce((n, i) => n + i.quantity, 0);
  const codFeeTotal = COD_FEE * unidades;
  const codFee = step === 'checkout' && paymentMethod === 'Contraentrega' && subtotal > 0 ? codFeeTotal : 0;
  const boldFeeTotal = Math.round((subtotal + shippingCost) * BOLD_FEE_RATE);
  const boldFee = step === 'checkout' && paymentMethod === 'Bold' && subtotal > 0 ? boldFeeTotal : 0;
  const total = subtotal + shippingCost + codFee + boldFee;
  const abono = Math.min(SEPARADO_ABONO, total);

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    onClose();
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const doc = documentId.replace(/[^\dA-Za-z]/g, '');
    if (!customerName.trim() || !doc || !phone.trim() || !department || !cityName.trim() || !address.trim()) {
      setFormError('Por favor completa nombre, documento, WhatsApp, departamento, ciudad y dirección de entrega.');
      return;
    }
    if (isSeparado && !aceptaSeparado) {
      setFormError('Para separar debes aceptar las condiciones: si no pagas el saldo en un mes, pierdes el abono.');
      return;
    }
    if (isTransfer && !receiptUrl) {
      setFormError(receiptBusy ? 'Espera a que termine de subir el comprobante.' : 'Sube el comprobante de la transferencia para confirmar el pedido.');
      return;
    }
    if (doc.length < 5) {
      setFormError('Revisa el número de documento: parece incompleto.');
      return;
    }
    setFormError('');
    const ciudad = cityName.trim().replace(/\s+/g, ' ');
    const city = ciudad.toLowerCase() === department.toLowerCase() ? ciudad : `${ciudad}, ${department}`;
    const principal = /^(bogot[aá]|medell[ií]n)/i.test(ciudad) || department === 'Bogotá D.C.';

    const newOrder: OrderRecord = {
      id: generateOrderCode(),
      createdAt: 'Hoy · Recién confirmado',
      customerName: customerName.trim().replace(/\s+/g, ' '),
      document: doc,
      phone: phone.trim(),
      city,
      department,
      address: address.trim(),
      paymentMethod,
      courier: '', // la tienda elige la transportadora al despachar
      items: items.map((i) => ({
        productId: i.product.id,
        name: i.product.name,
        size: i.size,
        color: i.color,
        quantity: i.quantity,
        unitPrice: priceFor(i.product, i.size, i.color),
        image: variantFor(i.product, i.size, i.color)?.image || i.product.image,
        brand: i.product.brand,
        sku: i.product.sku,
      })),
      subtotal,
      shippingCost,
      codFee: paymentMethod === 'Contraentrega' ? codFeeTotal : 0,
      boldFee: paymentMethod === 'Bold' ? boldFeeTotal : 0,
      receiptUrl: isTransfer ? receiptUrl : undefined,
      paidTo: isTransfer ? `${account.banco} ${account.numero}` : undefined,
      deposit: isSeparado ? abono : undefined,
      balance: isSeparado ? total - abono : undefined,
      reservedUntil: isSeparado ? separadoHasta.toISOString().slice(0, 10) : undefined,
      total,
      statusStep: 0,
      estimatedDelivery: principal
          ? '24 horas hábiles'
          : '24 – 48 horas hábiles',
    };

    if (isBold) {
      void payWithBold(newOrder);
      return;
    }

    onOrderCreated(newOrder);
    saveOrder(newOrder).catch(() => {});
    onClearCart();
    setReceiptUrl('');
    setReceiptPreview('');
    setConfirmedOrder(newOrder);
    setStep('confirmed');
  };

  const whatsappSummary = confirmedOrder
    ? `Hola Store Champions! Acabo de generar mi pedido ${confirmedOrder.id} para ${confirmedOrder.city} (${confirmedOrder.paymentMethod}) por ${formatCOP(
        confirmedOrder.total
      )}. Productos: ${confirmedOrder.items
        .map((i) => `${i.quantity}x ${i.name} Talla ${i.size}`)
        .join(', ')}.${
        confirmedOrder.paymentMethod === 'Separado'
          ? ` Separado: abono ${formatCOP(confirmedOrder.deposit ?? 0)}, saldo ${formatCOP(confirmedOrder.balance ?? 0)} hasta el ${confirmedOrder.reservedUntil}.`
          : ''
      }${confirmedOrder.receiptUrl ? ` Comprobante de pago: ${confirmedOrder.receiptUrl}` : ''}`
    : `Hola Store Champions! Quiero comprar al detal: ${items
        .map((i) => `${i.quantity}x ${i.product.name} Talla ${i.size}`)
        .join(', ')} (Total ${formatCOP(total)}).`;
  const mayoristaSummary = `Hola Store Champions! Quiero ser mayorista. Me interesa: ${items
    .map((i) => `${i.quantity}x ${i.product.name} Talla ${i.size}`)
    .join(', ')}. ¿Me envías los precios al por mayor y las cantidades mínimas?`;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      onClick={handleClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-surface-card h-full shadow-2xl flex flex-col justify-between"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="Volver al carrito"
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <ShoppingBag className="w-5 h-5 text-primary-container" />
            <h2 className="font-display text-base font-extrabold uppercase text-on-surface">
              {step === 'cart'
                ? 'Tu Carrito'
                : step === 'checkout'
                  ? 'Finalizar Pedido'
                  : 'Pedido Confirmado'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar carrito"
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center text-on-surface cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="flex flex-col gap-4 py-2">
              <div className="bg-surface-container-low rounded-2xl p-5 text-center flex flex-col items-center gap-2">
                <div className="w-12 h-12 rounded-full bg-badge-shipping/15 text-badge-shipping flex items-center justify-center">
                  <PackageCheck className="w-7 h-7" />
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-badge-shipping">
                  Orden Registrada
                </span>
                <h3 className="font-display text-xl font-extrabold text-on-surface">
                  Guía #{confirmedOrder.id}
                </h3>
                {confirmedOrder.paymentMethod === 'Separado' ? (
                  <p className="text-xs text-on-surface-variant">
                    Productos separados. Los enviamos a {confirmedOrder.city} cuando pagues el saldo.
                  </p>
                ) : (
                  <p className="text-xs text-on-surface-variant">
                    Entrega estimada en {confirmedOrder.city}:{' '}
                    <strong className="text-on-surface">{confirmedOrder.estimatedDelivery}</strong>
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-border-subtle p-4 flex flex-col gap-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Cliente</span>
                  <span className="font-bold text-on-surface">{confirmedOrder.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Dirección</span>
                  <span className="font-semibold text-on-surface text-right max-w-[60%]">
                    {confirmedOrder.address}, {confirmedOrder.city}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Método de pago</span>
                  <span className="font-bold text-on-surface text-right">
                    {confirmedOrder.paymentMethod}
                    {confirmedOrder.paidTo ? ` · ${confirmedOrder.paidTo}` : ''}
                  </span>
                </div>
                {confirmedOrder.courier && (
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Transportadora</span>
                    <span className="font-bold text-on-surface">{confirmedOrder.courier}</span>
                  </div>
                )}
                {confirmedOrder.paymentMethod === 'Bold' && (
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Pago con Bold</span>
                    <span
                      className={`font-bold ${confirmedOrder.paymentStatus === 'APPROVED' ? 'text-badge-shipping' : 'text-on-surface'}`}
                    >
                      {confirmedOrder.paymentStatus === 'APPROVED' ? 'Aprobado' : 'En verificación'}
                    </span>
                  </div>
                )}
                {confirmedOrder.receiptUrl && (
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Comprobante</span>
                    <a href={confirmedOrder.receiptUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-badge-shipping underline">
                      Recibido · ver
                    </a>
                  </div>
                )}
                {confirmedOrder.paymentMethod === 'Separado' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">Abono pagado</span>
                      <span className="font-bold text-on-surface tabular-nums">{formatCOP(confirmedOrder.deposit ?? 0)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">Saldo pendiente</span>
                      <span className="font-bold text-on-surface tabular-nums">{formatCOP(confirmedOrder.balance ?? 0)}</span>
                    </div>
                    {confirmedOrder.reservedUntil && (
                      <div className="flex justify-between">
                        <span className="text-on-surface-variant">Separado hasta</span>
                        <span className="font-bold text-on-surface">
                          {fechaLarga(new Date(`${confirmedOrder.reservedUntil}T12:00:00`))}
                        </span>
                      </div>
                    )}
                  </>
                )}
                {!!confirmedOrder.boldFee && (
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Pago con Bold (11%)</span>
                    <span className="font-bold text-on-surface tabular-nums">{formatCOP(confirmedOrder.boldFee)}</span>
                  </div>
                )}
                {!!confirmedOrder.codFee && (
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">Pago contra entrega</span>
                    <span className="font-bold text-on-surface tabular-nums">{formatCOP(confirmedOrder.codFee)}</span>
                  </div>
                )}
                <div className="border-t border-border-subtle pt-2 mt-1 flex justify-between text-sm font-extrabold">
                  <span>
                    {confirmedOrder.paymentStatus === 'APPROVED'
                      ? 'Total pagado'
                      : confirmedOrder.paymentMethod === 'Separado'
                        ? 'Valor total'
                        : 'Total a pagar'}
                  </span>
                  <span className="tabular-nums text-primary-container">
                    {formatCOP(confirmedOrder.total)}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = confirmedOrder.id;
                    handleClose();
                    onTrackOrder(id);
                  }}
                  className="w-full py-3 rounded-full bg-badge-new text-on-primary font-bold text-sm cursor-pointer hover:opacity-90"
                >
                  Rastrear mi Pedido ({confirmedOrder.id})
                </button>
                <a
                  href={buildWhatsAppUrl(whatsappSummary, WHATSAPP_VENTAS)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface font-bold text-sm flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4 text-badge-shipping" />
                  <span>Enviar comprobante por WhatsApp</span>
                </a>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3 py-12">
              <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="font-display text-lg font-bold text-on-surface">
                Tu carrito está vacío
              </h3>
              <p className="text-sm text-on-surface-variant max-w-xs">
                Agrega tus sneakers favoritos o prendas oversize. Envío gratis a toda Colombia en todos los productos.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-2 px-6 py-2.5 rounded-full bg-badge-new text-on-primary text-sm font-bold cursor-pointer"
              >
                Explorar Catálogo
              </button>
            </div>
          ) : step === 'cart' ? (
            <div className="flex flex-col gap-4">
              {/* Envío gratis en todos los productos */}
              <div className="bg-surface-container-low rounded-xl p-3.5 flex items-center gap-2 text-xs font-bold text-badge-shipping">
                <Truck className="w-4 h-4 shrink-0" />
                <span>Envío gratis a toda Colombia en todos los productos</span>
              </div>

              {/* Cart Items */}
              <div className="flex flex-col gap-3">
                {items.map((item) => (
                  <div
                    key={`${item.product.id}-${item.size}-${item.color || ''}`}
                    className="flex gap-3 p-3 rounded-2xl border border-border-subtle bg-surface-card"
                  >
                    <ResilientImage
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-20 h-20 rounded-xl object-cover shrink-0 bg-surface-container"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-display text-xs font-bold text-on-surface uppercase truncate">
                            {item.product.name}
                          </h4>
                          <p className="text-[11px] text-on-surface-variant mt-0.5">
                            Talla {item.size}
                            {item.color ? ` · ${item.color}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id, item.size, item.color)}
                          aria-label={`Eliminar ${item.product.name}`}
                          className="text-on-surface-variant hover:text-badge-discount p-1 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center gap-1.5 bg-surface-container rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(item.product.id, item.size, item.color, -1)
                            }
                            aria-label="Disminuir cantidad"
                            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-surface-card cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(item.product.id, item.size, item.color, 1)
                            }
                            aria-label="Aumentar cantidad"
                            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-surface-card cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="font-display text-sm font-extrabold text-on-surface tabular-nums">
                          {formatCOP(priceFor(item.product, item.size, item.color) * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleConfirmOrder} className="flex flex-col gap-4">
              {formError && (
                <div className="p-3 rounded-xl bg-primary-fixed text-primary text-xs font-semibold">
                  {formError}
                </div>
              )}

              {hayDatosGuardados && (
                <p className="flex items-center justify-between gap-2 rounded-lg bg-surface-container-low px-3 py-2 text-[11px] text-on-surface-variant">
                  <span>Tus datos quedan guardados en este dispositivo para tu próxima compra.</span>
                  <button
                    type="button"
                    onClick={borrarDatosEnvio}
                    className="shrink-0 font-bold text-primary-container hover:underline cursor-pointer"
                  >
                    Borrar
                  </button>
                </p>
              )}

              <div>
                <label htmlFor="co-nombre" className="block text-xs font-bold text-on-surface mb-1">
                  Nombre y apellidos
                </label>
                <input
                  id="co-nombre"
                  type="text"
                  required
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ej. Laura Gómez Pérez"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm text-on-surface focus:outline-2 focus:outline-on-surface"
                />
              </div>

              <div>
                <label htmlFor="co-documento" className="block text-xs font-bold text-on-surface mb-1">
                  Cédula o número de documento
                </label>
                <input
                  id="co-documento"
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={20}
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                  placeholder="Ej. 1085123456"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm text-on-surface focus:outline-2 focus:outline-on-surface"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">
                  Celular / WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej. +57 310 555 1234"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm text-on-surface focus:outline-2 focus:outline-on-surface"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="co-depto" className="block text-xs font-bold text-on-surface mb-1">
                    Departamento
                  </label>
                  <select
                    id="co-depto"
                    required
                    value={department}
                    onChange={(e) => {
                      setDepartment(e.target.value);
                      if (e.target.value === 'Bogotá D.C.' && !cityName.trim()) setCityName('Bogotá');
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl bg-surface-container text-sm focus:outline-2 focus:outline-on-surface ${
                      department ? 'text-on-surface' : 'text-on-surface-variant'
                    }`}
                  >
                    <option value="" disabled>
                      Selecciona tu departamento
                    </option>
                    {COLOMBIAN_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="co-ciudad" className="block text-xs font-bold text-on-surface mb-1">
                    Ciudad o municipio
                  </label>
                  <input
                    id="co-ciudad"
                    type="text"
                    required
                    autoComplete="address-level2"
                    value={cityName}
                    onChange={(e) => setCityName(e.target.value)}
                    placeholder="Ej. Ipiales"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm text-on-surface focus:outline-2 focus:outline-on-surface"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-on-surface mb-1">
                  Dirección exacta (Barrio / Apto)
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Ej. Cra 15 #82-40 Apto 302, Antiguo Country"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm text-on-surface focus:outline-2 focus:outline-on-surface"
                />
              </div>

              <div>
                <span className="block text-xs font-bold text-on-surface mb-2">
                  Método de Pago
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['Transferencia', 'Contraentrega', 'Bold', 'Separado'] as PaymentMethod[]).map(
                    (method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`${method === 'Transferencia' || method === 'Separado' ? 'col-span-2 ' : ''}p-2.5 rounded-xl text-xs font-bold border text-left flex items-center gap-2 cursor-pointer transition-colors ${
                          paymentMethod === method
                            ? 'bg-badge-new text-on-primary border-badge-new'
                            : 'bg-surface-container-low text-on-surface border-border-subtle hover:bg-surface-container'
                        }`}
                      >
                        {method === 'Transferencia' ? (
                          <Landmark className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <CreditCard className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="min-w-0 flex flex-col leading-tight">
                          <span className="truncate">{method === 'Separado' ? 'Separar producto' : method}</span>
                          {method === 'Transferencia' && (
                            <span className={`text-[10px] font-semibold ${paymentMethod === method ? 'opacity-80' : 'text-on-surface-variant'}`}>
                              Bancolombia, Davivienda, Nequi o Daviplata · sin recargo
                            </span>
                          )}
                          {method === 'Separado' && (
                            <span className={`text-[10px] font-semibold ${paymentMethod === method ? 'opacity-80' : 'text-on-surface-variant'}`}>
                              Abona {formatCOP(SEPARADO_ABONO).replace(' COP', '')} · 1 mes para pagar
                            </span>
                          )}
                          {method === 'Bold' && (
                            <span className={`text-[10px] font-semibold ${paymentMethod === method ? 'opacity-80' : 'text-on-surface-variant'}`}>
                              Tarjeta, PSE, Nequi y más · +11%
                            </span>
                          )}
                          {method === 'Contraentrega' && (
                            <span className={`text-[10px] font-semibold ${paymentMethod === method ? 'opacity-80' : 'text-on-surface-variant'}`}>
                              Pagas al recibir · +{formatCOP(COD_FEE)} por producto
                            </span>
                          )}
                        </span>
                      </button>
                    )
                  )}
                </div>

                {isSeparado && (
                  <div className="mt-3 rounded-2xl border border-primary-container/40 bg-primary-container/5 p-4 flex flex-col gap-2 text-xs">
                    <p className="font-bold text-on-surface">Separa tus productos por 1 mes</p>
                    <dl className="grid grid-cols-[1fr_auto] gap-y-1">
                      <dt className="text-on-surface-variant">Abono hoy</dt>
                      <dd className="font-bold tabular-nums text-on-surface">{formatCOP(abono)}</dd>
                      <dt className="text-on-surface-variant">Saldo pendiente</dt>
                      <dd className="font-bold tabular-nums text-on-surface">{formatCOP(total - abono)}</dd>
                      <dt className="text-on-surface-variant">Paga el saldo antes del</dt>
                      <dd className="font-bold text-on-surface">{fechaLarga(separadoHasta)}</dd>
                    </dl>
                    <p className="text-on-surface-variant leading-relaxed">
                      Si no completas el pago dentro del mes, <strong className="text-primary-container">pierdes el abono</strong> y
                      los productos vuelven a la venta. Te enviamos el pedido cuando pagues el saldo.
                    </p>
                    <label className="flex items-start gap-2 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={aceptaSeparado}
                        onChange={(e) => setAceptaSeparado(e.target.checked)}
                        className="mt-0.5 w-4 h-4 shrink-0 accent-[#111111]"
                      />
                      <span className="font-semibold text-on-surface">
                        Acepto: si no pago el saldo en un mes, pierdo el abono de {formatCOP(abono)}.
                      </span>
                    </label>
                  </div>
                )}

                {isTransfer && (
                  <div className="mt-3 rounded-2xl border border-border-subtle bg-surface-card p-4 flex flex-col gap-3">
                    <fieldset>
                      <legend className="text-xs font-bold text-on-surface">
                        1. Transfiere {formatCOP(isSeparado ? abono : total)} {isSeparado ? '(abono) ' : ''}a una de estas cuentas
                      </legend>
                      <div className="mt-2 flex flex-col gap-1.5">
                        {BANK_ACCOUNTS.map((a) => {
                          const sel = a.id === accountId;
                          return (
                            <label
                              key={a.id}
                              className={`flex items-center gap-3 rounded-xl border p-2.5 cursor-pointer transition-colors ${
                                sel ? 'border-on-surface bg-surface-container-low' : 'border-border-subtle hover:border-on-surface/40'
                              }`}
                            >
                              <input
                                type="radio"
                                name="cuenta"
                                value={a.id}
                                checked={sel}
                                onChange={() => setAccountId(a.id)}
                                className="accent-[#111111] w-4 h-4 shrink-0"
                              />
                              <span className="min-w-0 flex-1 leading-tight">
                                <span className="block text-xs font-bold text-on-surface">{a.banco}</span>
                                <span className="block font-display text-sm font-extrabold tabular-nums text-on-surface break-all">
                                  {a.numero}
                                </span>
                                <span className="block text-[11px] text-on-surface-variant">
                                  {a.detalle}
                                  {a.titular ? ` · ${a.titular}` : ''}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  setAccountId(a.id);
                                  copyAccount(a.id, a.numero);
                                }}
                                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-1 text-[11px] font-bold text-on-surface hover:bg-surface-container-high cursor-pointer"
                                aria-label={`Copiar ${a.banco} ${a.numero}`}
                              >
                                <Copy className="w-3 h-3" />
                                {copied === a.id ? 'Copiado' : 'Copiar'}
                              </button>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>

                    <div>
                      <p className="text-xs font-bold text-on-surface mb-2">2. Sube el comprobante de pago</p>
                      <label
                        className={`flex items-center gap-3 rounded-xl border-2 border-dashed p-3 cursor-pointer transition-colors ${
                          receiptUrl ? 'border-badge-shipping bg-badge-shipping/5' : 'border-border-subtle hover:border-on-surface/40'
                        }`}
                      >
                        {receiptPreview ? (
                          <img src={receiptPreview} alt="Comprobante" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                        ) : (
                          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-surface-container">
                            <Upload className="w-5 h-5 text-on-surface-variant" />
                          </span>
                        )}
                        <span className="min-w-0 text-xs leading-snug">
                          <span className="block font-bold text-on-surface">
                            {receiptBusy ? 'Subiendo comprobante…' : receiptUrl ? 'Comprobante recibido' : 'Toca para subir la foto o captura'}
                          </span>
                          <span className="text-on-surface-variant">
                            {receiptUrl ? 'Toca para cambiarlo' : 'JPG, PNG o captura de pantalla'}
                          </span>
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          disabled={receiptBusy}
                          onChange={(e) => uploadReceipt(e.target.files?.[0])}
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 && step !== 'confirmed' && (
          <div className="p-5 border-t border-border-subtle bg-surface-container-low flex flex-col gap-3">
            <div className="flex flex-col gap-1 text-xs">
              <div className="flex justify-between text-on-surface-variant">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold text-on-surface">
                  {formatCOP(subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-on-surface-variant">
                <span>Envío Nacional</span>
                <span className="tabular-nums font-bold text-badge-shipping">
                  {shippingCost === 0 ? 'GRATIS' : formatCOP(shippingCost)}
                </span>
              </div>
              {boldFee > 0 && (
                <div className="flex justify-between text-on-surface-variant">
                  <span>Pago con Bold (11%)</span>
                  <span className="tabular-nums font-semibold text-on-surface">{formatCOP(boldFee)}</span>
                </div>
              )}
              {codFee > 0 && (
                <div className="flex justify-between text-on-surface-variant">
                  <span>
                    Pago contra entrega{unidades > 1 ? ` (${unidades} × ${formatCOP(COD_FEE).replace(' COP', '')})` : ''}
                  </span>
                  <span className="tabular-nums font-semibold text-on-surface">{formatCOP(codFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-on-surface pt-1.5 border-t border-border-subtle mt-1">
                <span>Total</span>
                <span className="tabular-nums">{formatCOP(total)}</span>
              </div>
              {isSeparado && step === 'checkout' && (
                <div className="flex justify-between text-sm font-bold text-primary-container">
                  <span>Pagas hoy (abono)</span>
                  <span className="tabular-nums">{formatCOP(abono)}</span>
                </div>
              )}
            </div>

            {step === 'cart' ? (
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full py-3 rounded-full bg-[#111111] text-white font-bold text-sm flex items-center justify-center gap-2 hover:bg-black transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Finalizar Compra ({formatCOP(total)})</span>
                </button>
                {/* Dos líneas de WhatsApp: compra (321 729 9890) y por mayor (324 397 8705) */}
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={buildWhatsAppUrl(whatsappSummary, WHATSAPP_VENTAS)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-11 py-2.5 px-3 rounded-full bg-primary-container hover:opacity-90 text-on-primary font-bold text-xs flex items-center justify-center gap-1.5 text-center leading-tight transition-opacity"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>Comprar por WhatsApp</span>
                  </a>
                  <a
                    href={buildWhatsAppUrl(mayoristaSummary, WHATSAPP_MAYORISTA)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-11 py-2.5 px-3 rounded-full border-2 border-primary-container bg-surface-card hover:bg-primary-container/10 text-primary-container font-bold text-xs flex items-center justify-center gap-1.5 text-center leading-tight transition-colors"
                  >
                    <Package className="w-4 h-4 shrink-0" />
                    <span>Comprar al por mayor</span>
                  </a>
                </div>
              </div>
            ) : (
              <button
                type="submit"
                form="checkout-form"
                disabled={!!boldBusy}
                className="w-full py-3 rounded-full bg-badge-new text-on-primary font-bold text-sm hover:opacity-90 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                {boldBusy ||
                  (receiptBusy
                    ? 'Subiendo comprobante…'
                    : isBold
                      ? `Pagar con Bold · ${formatCOP(total)}`
                      : isSeparado
                        ? `Separar · abono ${formatCOP(abono)}`
                        : `Confirmar Pedido · ${formatCOP(total)}`)}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
