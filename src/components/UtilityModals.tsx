import React, { useState } from 'react';
import {
  CheckCircle2,
  Heart,
  HelpCircle,
  MessageCircle,
  Package,
  Ruler,
  Search,
  ShieldCheck,
  Store,
  TrendingUp,
  Truck,
  User,
  X,
} from 'lucide-react';
import {
  BRAND_CARDS,
  PRODUCTS,
  SIZE_GUIDE_APPAREL,
  SIZE_GUIDE_SHOES,
} from '../data/catalog';
import { ActiveModal, BrandKey, OrderRecord, Product } from '../types/store';
import { buildWhatsAppUrl, formatCOP } from '../utils/format';
import { BrandMarkSvg } from './BrandMarkSvg';
import { ResilientImage } from './ResilientImage';

interface UtilityModalsProps {
  modal: ActiveModal;
  orders: OrderRecord[];
  wishlistIds: string[];
  onClose: () => void;
  onToggleWishlist: (id: string) => void;
  onSelectProduct: (product: Product) => void;
  onSelectBrand: (brand: BrandKey) => void;
}

const TRACKING_STEPS = [
  'Pedido Confirmado',
  'Alistamiento en Bodega',
  'Despachado con Guía Nacional',
  'En Ruta de Entrega',
];

export const UtilityModals: React.FC<UtilityModalsProps> = ({
  modal,
  orders,
  wishlistIds,
  onClose,
  onToggleWishlist,
  onSelectProduct,
  onSelectBrand,
}) => {
  const [trackingQuery, setTrackingQuery] = useState(
    modal?.type === 'tracking' && modal.initialCode ? modal.initialCode : orders[0]?.id || 'SC-2026-1042'
  );
  const [wholesalePairs, setWholesalePairs] = useState(12);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifySaved, setNotifySaved] = useState(false);

  if (!modal || modal.type === 'product') return null;

  const foundOrder = orders.find(
    (o) => o.id.toLowerCase() === trackingQuery.trim().toLowerCase()
  );
  const wishlistProducts = PRODUCTS.filter((p) => wishlistIds.includes(p.id));

  const unitWholesale = 165000;
  const suggestedRetail = 285000;
  const estimatedProfit = wholesalePairs * (suggestedRetail - unitWholesale);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="bg-surface-card w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-2 font-display font-extrabold text-base uppercase text-on-surface">
            {modal.type === 'tracking' && (
              <>
                <Package className="w-5 h-5 text-primary-container" />
                <span>Rastreo de Pedido Nacional</span>
              </>
            )}
            {modal.type === 'size-guide' && (
              <>
                <Ruler className="w-5 h-5 text-primary-container" />
                <span>Guía Oficial de Tallas (COL / US / CM)</span>
              </>
            )}
            {modal.type === 'wholesale' && (
              <>
                <Store className="w-5 h-5 text-primary-container" />
                <span>Ventas al por Mayor &amp; Distribuidores</span>
              </>
            )}
            {modal.type === 'wishlist' && (
              <>
                <Heart className="w-5 h-5 text-primary-container" />
                <span>Tu Lista de Deseos ({wishlistProducts.length})</span>
              </>
            )}
            {modal.type === 'account' && (
              <>
                <User className="w-5 h-5 text-primary-container" />
                <span>Mi Cuenta &amp; Pedidos</span>
              </>
            )}
            {modal.type === 'faq' && (
              <>
                <HelpCircle className="w-5 h-5 text-primary-container" />
                <span>Preguntas Frecuentes (FAQ)</span>
              </>
            )}
            {modal.type === 'warranty' && (
              <>
                <ShieldCheck className="w-5 h-5 text-primary-container" />
                <span>Políticas de Garantía y Cambios</span>
              </>
            )}
            {modal.type === 'terms' && (
              <>
                <ShieldCheck className="w-5 h-5 text-primary-container" />
                <span>Términos, Privacidad y Protección</span>
              </>
            )}
            {modal.type === 'all-brands' && <span>Catálogo de Marcas Disponibles</span>}
            {modal.type === 'coming-soon' && (
              <span>Próximo Lanzamiento: {modal.brandName}</span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="w-9 h-9 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex flex-col gap-5">
          {/* TRACKING */}
          {modal.type === 'tracking' && (
            <>
              <div className="flex gap-2">
                <div className="flex-1 flex items-center bg-surface-container rounded-xl px-3.5 py-2.5">
                  <Search className="w-4 h-4 text-on-surface-variant mr-2" />
                  <input
                    type="text"
                    value={trackingQuery}
                    onChange={(e) => setTrackingQuery(e.target.value)}
                    placeholder="Ingresa tu código de guía (ej. SC-2026-1042)"
                    className="w-full bg-transparent text-sm font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
                <span>Guías recientes:</span>
                {orders.slice(0, 4).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setTrackingQuery(o.id)}
                    className={`px-2.5 py-1 rounded-lg font-mono font-bold cursor-pointer ${
                      trackingQuery === o.id
                        ? 'bg-badge-new text-on-primary'
                        : 'bg-surface-container hover:bg-surface-container-high text-on-surface'
                    }`}
                  >
                    {o.id}
                  </button>
                ))}
              </div>

              {foundOrder ? (
                <div className="rounded-2xl border border-border-subtle p-4 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border-subtle">
                    <div>
                      <span className="text-xs font-mono text-on-surface-variant">
                        {foundOrder.id} · {foundOrder.courier}
                      </span>
                      <h4 className="font-display font-bold text-base text-on-surface">
                        Destino: {foundOrder.city}
                      </h4>
                    </div>
                    <span className="text-xs font-bold text-badge-shipping">
                      Entrega: {foundOrder.estimatedDelivery}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    {TRACKING_STEPS.map((label, idx) => {
                      const done = idx <= foundOrder.statusStep;
                      return (
                        <div
                          key={label}
                          className={`p-3 rounded-xl border ${
                            done
                              ? 'bg-surface-container-low border-on-surface/20'
                              : 'bg-surface-bg border-border-subtle opacity-60'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-bold mb-1">
                            {done ? (
                              <CheckCircle2 className="w-4 h-4 text-badge-shipping shrink-0" />
                            ) : (
                              <Truck className="w-4 h-4 text-on-surface-variant shrink-0" />
                            )}
                            <span className="tabular-nums">0{idx + 1}</span>
                          </div>
                          <p className="text-xs font-semibold text-on-surface leading-snug">
                            {label}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="text-xs text-on-surface-variant flex justify-between pt-1">
                    <span>
                      {foundOrder.items.map((i) => `${i.quantity}x ${i.name}`).join(' · ')}
                    </span>
                    <span className="font-bold text-on-surface tabular-nums">
                      {formatCOP(foundOrder.total)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-6 rounded-2xl bg-surface-container-low text-center text-sm text-on-surface-variant">
                  No encontramos la guía <strong className="font-mono">{trackingQuery}</strong>.
                  Prueba con <strong className="font-mono">SC-2026-1042</strong> o verifica por
                  WhatsApp.
                </div>
              )}
            </>
          )}

          {/* SIZE GUIDE */}
          {modal.type === 'size-guide' && (
            <>
              <div>
                <h4 className="font-display font-bold text-sm uppercase text-on-surface mb-2">
                  Calzado Deportivo &amp; Gama Alta 1.1
                </h4>
                <div className="overflow-x-auto rounded-xl border border-border-subtle">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="bg-surface-container text-on-surface font-bold uppercase">
                      <tr>
                        <th className="px-3 py-2.5">Talla COL / EU</th>
                        <th className="px-3 py-2.5">US Dama</th>
                        <th className="px-3 py-2.5">US Hombre</th>
                        <th className="px-3 py-2.5">Centímetros (CM)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {SIZE_GUIDE_SHOES.map((row) => (
                        <tr key={row.col} className="hover:bg-surface-container-low">
                          <td className="px-3 py-2 font-extrabold text-on-surface">{row.col}</td>
                          <td className="px-3 py-2 text-on-surface-variant">{row.usWomen}</td>
                          <td className="px-3 py-2 text-on-surface-variant">{row.usMen}</td>
                          <td className="px-3 py-2 font-semibold">{row.cm} cm</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 className="font-display font-bold text-sm uppercase text-on-surface mb-2">
                  Ropa Streetwear Oversize
                </h4>
                <div className="overflow-x-auto rounded-xl border border-border-subtle">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead className="bg-surface-container text-on-surface font-bold uppercase">
                      <tr>
                        <th className="px-3 py-2.5">Talla</th>
                        <th className="px-3 py-2.5">Pecho</th>
                        <th className="px-3 py-2.5">Largo</th>
                        <th className="px-3 py-2.5">Estatura recomendada</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {SIZE_GUIDE_APPAREL.map((row) => (
                        <tr key={row.size} className="hover:bg-surface-container-low">
                          <td className="px-3 py-2 font-extrabold text-on-surface">{row.size}</td>
                          <td className="px-3 py-2">{row.chest}</td>
                          <td className="px-3 py-2">{row.length}</td>
                          <td className="px-3 py-2 text-on-surface-variant">{row.fit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* WHOLESALE */}
          {modal.type === 'wholesale' && (
            <div className="flex flex-col gap-4">
              <div className="bg-on-surface text-on-primary rounded-2xl p-5 flex flex-col gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-primary-fixed flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4" />
                  Programa Mayoristas &amp; Dropshipping Colombia
                </span>
                <h3 className="font-display text-xl font-extrabold">
                  Márgenes superiores al 40% desde 6 pares surtidos
                </h3>
                <p className="text-xs text-surface-container leading-relaxed">
                  Despachos diarios desde nuestras bodegas en Bogotá y Medellín. Catálogo con fotos
                  reales en estudio y guía directa a tus clientes o a tu tienda física.
                </p>
              </div>

              <div className="rounded-2xl border border-border-subtle p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase text-on-surface">
                    Simulador de Ganancia ({wholesalePairs} pares)
                  </label>
                  <span className="font-mono text-sm font-extrabold text-primary-container tabular-nums">
                    {wholesalePairs} pares
                  </span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={60}
                  step={6}
                  value={wholesalePairs}
                  onChange={(e) => setWholesalePairs(Number(e.target.value))}
                  className="w-full accent-primary-container cursor-pointer"
                />
                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="bg-surface-container-low p-3 rounded-xl">
                    <span className="text-[11px] text-on-surface-variant block">Inversión aprox.</span>
                    <span className="font-display font-extrabold text-sm tabular-nums">
                      {formatCOP(wholesalePairs * unitWholesale)}
                    </span>
                  </div>
                  <div className="bg-surface-container-low p-3 rounded-xl">
                    <span className="text-[11px] text-on-surface-variant block">Venta sugerida</span>
                    <span className="font-display font-extrabold text-sm tabular-nums">
                      {formatCOP(wholesalePairs * suggestedRetail)}
                    </span>
                  </div>
                  <div className="bg-badge-shipping/10 p-3 rounded-xl">
                    <span className="text-[11px] text-badge-shipping font-bold block">
                      Ganancia neta
                    </span>
                    <span className="font-display font-extrabold text-sm text-badge-shipping tabular-nums">
                      +{formatCOP(estimatedProfit)}
                    </span>
                  </div>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl(
                  `Hola! Quiero información de ventas al por mayor para un pedido inicial de ${wholesalePairs} pares en Colombia.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 rounded-full bg-primary-container text-on-primary font-bold text-sm flex items-center justify-center gap-2 hover:opacity-95"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Solicitar Catálogo Mayorista por WhatsApp</span>
              </a>
            </div>
          )}

          {/* WISHLIST */}
          {modal.type === 'wishlist' && (
            <>
              {wishlistProducts.length === 0 ? (
                <div className="py-10 text-center flex flex-col items-center gap-2">
                  <Heart className="w-10 h-10 text-on-surface-variant opacity-50" />
                  <p className="font-display font-bold text-base">No tienes favoritos guardados</p>
                  <p className="text-xs text-on-surface-variant">
                    Toca el corazón en cualquier referencia para guardarla aquí.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {wishlistProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-border-subtle"
                    >
                      <ResilientImage
                        src={p.image}
                        alt={p.name}
                        className="w-16 h-16 rounded-lg object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-display text-xs font-bold uppercase truncate">
                          {p.name}
                        </h4>
                        <p className="text-xs font-extrabold text-primary-container tabular-nums mt-0.5">
                          {formatCOP(p.price)}
                        </p>
                        <div className="flex items-center gap-3 mt-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectProduct(p);
                            }}
                            className="text-xs font-bold underline cursor-pointer"
                          >
                            Elegir talla
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleWishlist(p.id)}
                            className="text-xs text-on-surface-variant hover:text-badge-discount cursor-pointer"
                          >
                            Quitar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ACCOUNT */}
          {modal.type === 'account' && (
            <div className="flex flex-col gap-4">
              <div className="p-4 rounded-2xl bg-surface-container-low flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase text-primary-container">
                    Cliente Store Champions
                  </span>
                  <h4 className="font-display font-bold text-base">Historial de Pedidos Local</h4>
                </div>
                <span className="font-mono text-xs font-bold bg-surface-card px-3 py-1 rounded-lg border border-border-subtle tabular-nums">
                  {orders.length} órdenes
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="p-3.5 rounded-xl border border-border-subtle flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-on-surface">{order.id}</span>
                        <span className="text-on-surface-variant">· {order.city}</span>
                      </div>
                      <p className="text-xs text-on-surface-variant truncate mt-0.5">
                        {order.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-display font-extrabold text-sm block tabular-nums">
                        {formatCOP(order.total)}
                      </span>
                      <span className="text-[11px] font-bold text-badge-shipping">
                        {TRACKING_STEPS[order.statusStep]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FAQ */}
          {modal.type === 'faq' && (
            <div className="flex flex-col gap-3 text-sm">
              <div className="p-4 rounded-xl bg-surface-container-low">
                <h4 className="font-display font-bold mb-1">
                  ¿Qué incluye la calidad Gama Alta 1.1?
                </h4>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Materiales de alta gama (cuero natural o gamuza según silueta), costuras
                  reforzadas, horma fiel a la talla colombiana, caja original y accesorios
                  completos.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low">
                <h4 className="font-display font-bold mb-1">
                  ¿Cómo funciona el pago contraentrega en Colombia?
                </h4>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Pagas en efectivo al mensajero de Servientrega o Inter Rapidísimo al momento de
                  recibir tus tenis en la puerta de tu casa u oficina.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-surface-container-low">
                <h4 className="font-display font-bold mb-1">
                  ¿Cuánto tarda el envío nacional?
                </h4>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Bogotá y Medellín de 24 a 48 horas hábiles. Cali, Barranquilla, Cartagena y
                  ciudades principales de 2 a 3 días hábiles.
                </p>
              </div>
            </div>
          )}

          {/* WARRANTY */}
          {modal.type === 'warranty' && (
            <div className="flex flex-col gap-3 text-xs text-on-surface-variant leading-relaxed">
              <p>
                Todos los pedidos en <strong className="text-on-surface">Store Champions Colombia</strong>{' '}
                cuentan con <strong className="text-on-surface">30 días de garantía</strong> por
                defectos de fabricación en costuras o despegue de suela.
              </p>
              <p>
                <strong className="text-on-surface">Cambios de talla:</strong> Tienes hasta 8 días
                calendario después de recibir el producto para solicitar cambio de talla siempre que
                el calzado esté completamente limpio, sin uso en exteriores y con su caja original.
              </p>
            </div>
          )}

          {/* TERMS */}
          {modal.type === 'terms' && (
            <div className="flex flex-col gap-3 text-xs text-on-surface-variant leading-relaxed">
              <p>
                Store Champions Colombia S.A.S. cumple con la Ley 1480 de 2011 (Estatuto del
                Consumidor) y la Ley 1581 de 2012 de protección de datos personales en Colombia.
              </p>
              <p>
                Todas las transacciones electrónicas mediante PSE, PayU, ePayco, Efecty y Baloto
                operan bajo cifrado SSL y verificación bancaria directa.
              </p>
            </div>
          )}

          {/* ALL BRANDS */}
          {modal.type === 'all-brands' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {BRAND_CARDS.map((b) => (
                <button
                  key={b.key}
                  type="button"
                  onClick={() => {
                    onClose();
                    if (!b.comingSoon) onSelectBrand(b.key);
                  }}
                  className="p-4 rounded-xl border border-border-subtle hover:border-on-surface flex flex-col items-center gap-2 cursor-pointer"
                >
                  <BrandMarkSvg brandKey={b.key} className="text-on-surface" />
                  <span className="text-xs font-bold">{b.name}</span>
                  <span className="text-[10px] text-on-surface-variant uppercase">
                    {b.modelsLabel}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* COMING SOON */}
          {modal.type === 'coming-soon' && (
            <div className="flex flex-col gap-4 text-center py-4">
              <p className="text-sm text-on-surface-variant">
                El drop oficial de <strong className="text-on-surface">{modal.brandName}</strong>{' '}
                llega a nuestra bodega en Medellín la próxima semana. Déjanos tu WhatsApp o correo
                para avisarte primero.
              </p>
              {notifySaved ? (
                <div className="p-3 rounded-xl bg-badge-shipping/15 text-badge-shipping text-xs font-bold">
                  ¡Listo! Te avisaremos apenas llegue la colección {modal.brandName}.
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (notifyEmail.trim()) setNotifySaved(true);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    required
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    placeholder="Tu WhatsApp o correo..."
                    className="flex-1 px-4 py-2.5 rounded-full bg-surface-container text-sm focus:outline-2 focus:outline-on-surface"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-full bg-badge-new text-on-primary text-xs font-bold cursor-pointer"
                  >
                    Avisarme
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
