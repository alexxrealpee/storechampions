import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  ShoppingBag,
  UserRound,
} from 'lucide-react';
import { COLOMBIAN_CITIES, PRODUCTS } from '../data/catalog';
import { OrderRecord } from '../types/store';
import { buildWhatsAppUrl, formatCOP } from '../utils/format';
import { ResilientImage } from '../components/ResilientImage';
import { useAccount } from './AccountContext';

export const ORDER_STEPS = ['Confirmado', 'Alistando', 'Despachado', 'En camino'];
const STEP_HINT = [
  'Recibimos tu pedido y lo estamos revisando.',
  'Estamos empacando tus pares en bodega.',
  'Tu pedido ya salió con guía nacional.',
  'El mensajero va en camino a tu dirección.',
];

// ---------- Estilos compartidos ----------
const field =
  'w-full h-11 px-3.5 rounded-xl bg-surface-container text-[15px] text-on-surface placeholder:text-on-surface-variant/60 border border-transparent focus:bg-surface-card focus:border-on-surface focus:outline-none transition-colors';
const lbl = 'block text-[13px] font-semibold text-on-surface mb-1.5';
const btnPrimary =
  'h-12 w-full rounded-full bg-primary-container text-on-primary font-bold text-[15px] flex items-center justify-center gap-2 hover:bg-primary active:scale-[.99] transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
const btnDark =
  'h-11 px-5 rounded-full bg-on-surface text-on-primary font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';

function Notice({ tone, text }: { tone: 'error' | 'ok'; text: string }) {
  if (!text) return null;
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`text-[13px] font-semibold rounded-xl px-3.5 py-2.5 flex items-center gap-2 ${
        tone === 'error' ? 'bg-primary-fixed/70 text-primary' : 'bg-emerald-50 text-badge-shipping'
      }`}
    >
      {tone === 'ok' && <Check className="w-4 h-4 shrink-0" />}
      {text}
    </p>
  );
}

function PasswordInput(props: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete: string;
  minLength?: number;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={props.id}
        type={show ? 'text' : 'password'}
        required
        minLength={props.minLength}
        autoComplete={props.autoComplete}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className={`${field} pr-11`}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 grid place-items-center rounded-lg text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

function formatDate(value: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------- Seguimiento en 4 pasos ----------
export function OrderProgress({ step }: { step: number }) {
  return (
    <div>
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {ORDER_STEPS.map((_, i) => (
          <span
            key={i}
            className={`h-1.5 rounded-full ${i <= step ? 'bg-badge-shipping' : 'bg-surface-container-high'}`}
          />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-1 mt-1.5">
        {ORDER_STEPS.map((label, i) => (
          <span
            key={label}
            className={`text-[11px] leading-tight ${
              i === step ? 'font-bold text-on-surface' : i < step ? 'text-on-surface-variant' : 'text-on-surface-variant/50'
            }`}
          >
            {label}
          </span>
        ))}
      </div>
      <span className="sr-only">Estado: {ORDER_STEPS[step]}</span>
    </div>
  );
}

// ---------- Tarjeta de pedido ----------
function OrderCard({ order }: { order: OrderRecord }) {
  const [open, setOpen] = useState(false);
  const cancelado = order.statusStep === 4;
  const step = Math.min(Math.max(order.statusStep ?? 0, 0), 3);
  const units = order.items.reduce((n, i) => n + i.quantity, 0);
  const thumbs = order.items.slice(0, 3).map((i) => ({
    ...i,
    image: PRODUCTS.find((p) => p.id === i.productId)?.image,
  }));

  return (
    <article className="rounded-2xl border border-border-subtle bg-surface-card overflow-hidden">
      <div className="p-4 flex flex-col gap-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display font-bold text-[15px] text-on-surface">
              {units} {units === 1 ? 'par' : 'pares'} por {formatCOP(order.total)}
            </p>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Pedido <span className="font-mono font-semibold text-on-surface">{order.id}</span>
              {order.createdAt && ` del ${formatDate(order.createdAt)}`}
            </p>
          </div>
          <div className="flex -space-x-3 shrink-0">
            {thumbs.map((t, i) => (
              <div
                key={i}
                className="w-11 h-11 rounded-xl bg-surface-container ring-2 ring-surface-card overflow-hidden"
                title={t.name}
              >
                <ResilientImage src={t.image} alt="" fallbackTitle=" " className="w-full h-full object-cover" />
              </div>
            ))}
            {order.items.length > 3 && (
              <div className="w-11 h-11 rounded-xl bg-surface-container-high ring-2 ring-surface-card grid place-items-center text-xs font-bold">
                +{order.items.length - 3}
              </div>
            )}
          </div>
        </div>

        {cancelado ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-[13px] font-semibold text-red-700 ring-1 ring-inset ring-red-200">
            Pedido cancelado. Si tienes dudas, escríbenos por WhatsApp.
          </p>
        ) : (
          <>
            <OrderProgress step={step} />
            <p className="text-[13px] text-on-surface-variant -mt-1">{STEP_HINT[step]}</p>
          </>
        )}
      </div>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-4 py-3 border-t border-border-subtle text-[13px] font-semibold text-on-surface hover:bg-surface-container-low cursor-pointer"
      >
        {open ? 'Ocultar detalle' : 'Ver detalle del pedido'}
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 flex flex-col gap-4 text-[13px] bg-surface-container-low/60">
          <ul className="flex flex-col divide-y divide-border-subtle">
            {order.items.map((i, idx) => (
              <li key={idx} className="py-2.5 flex justify-between gap-3">
                <span className="text-on-surface">
                  {i.quantity}× {i.name}
                  <span className="block text-xs text-on-surface-variant">
                    Talla {i.size}
                    {i.color ? `, ${i.color}` : ''}
                  </span>
                </span>
                <span className="font-semibold tabular-nums shrink-0">{formatCOP(i.unitPrice * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
            <dt className="text-on-surface-variant">Envío a</dt>
            <dd className="text-on-surface">{order.address}, {order.city}</dd>
            <dt className="text-on-surface-variant">Pago</dt>
            <dd className="text-on-surface">{order.paymentMethod}</dd>
            {order.courier && (
              <>
                <dt className="text-on-surface-variant">Transportadora</dt>
                <dd className="text-on-surface">{order.courier}</dd>
              </>
            )}
            <dt className="text-on-surface-variant">Envío</dt>
            <dd className="text-on-surface">{order.shippingCost ? formatCOP(order.shippingCost) : 'Gratis'}</dd>
            {order.receiptUrl && (
              <>
                <dt className="text-on-surface-variant">Comprobante</dt>
                <dd>
                  <a href={order.receiptUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-on-surface underline">
                    Ver comprobante
                  </a>
                </dd>
              </>
            )}
            {order.paymentMethod === 'Separado' && (
              <>
                <dt className="text-on-surface-variant">Abono</dt>
                <dd className="text-on-surface">{formatCOP(order.deposit ?? 0)}</dd>
                <dt className="text-on-surface-variant">Saldo</dt>
                <dd className="text-on-surface">
                  {formatCOP(order.balance ?? 0)}
                  {order.reservedUntil
                    ? ` · paga antes del ${new Date(`${order.reservedUntil}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'long' })}`
                    : ''}
                </dd>
              </>
            )}
            {!!order.boldFee && (
              <>
                <dt className="text-on-surface-variant">Pago con Bold</dt>
                <dd className="text-on-surface">{formatCOP(order.boldFee)}</dd>
              </>
            )}
            {!!order.codFee && (
              <>
                <dt className="text-on-surface-variant">Contra entrega</dt>
                <dd className="text-on-surface">{formatCOP(order.codFee)}</dd>
              </>
            )}
          </dl>
          <a
            href={buildWhatsAppUrl(`Hola Store Champions, quiero saber de mi pedido ${order.id}.`)}
            target="_blank"
            rel="noreferrer"
            className="h-10 rounded-full border border-border-subtle bg-surface-card flex items-center justify-center gap-2 font-semibold hover:bg-surface-container"
          >
            <MessageCircle className="w-4 h-4 text-whatsapp-green" /> Preguntar por este pedido
          </a>
        </div>
      )}
    </article>
  );
}

function EmptyOrders({ onBrowse }: { onBrowse?: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle px-6 py-10 text-center flex flex-col items-center gap-3">
      <div className="w-14 h-14 rounded-2xl bg-surface-container grid place-items-center">
        <ShoppingBag className="w-6 h-6 text-on-surface-variant" />
      </div>
      <div>
        <p className="font-display font-bold text-base">Aún no tienes pedidos</p>
        <p className="text-[13px] text-on-surface-variant mt-1 max-w-xs">
          Cuando compres, aquí verás en qué va tu envío paso a paso.
        </p>
      </div>
      {onBrowse && (
        <button type="button" onClick={onBrowse} className={`${btnDark} mt-1`}>
          Ver catálogo
        </button>
      )}
    </div>
  );
}

// ---------------- Sin sesión ----------------
function AuthForms({ localOrders }: { localOrders: OrderRecord[] }) {
  const { login, register } = useAccount();
  const [mode, setMode] = useState<'login' | 'registro'>('login');
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') await login(email.trim(), password);
      else await register({ nombre, telefono, email: email.trim(), password, ciudad: '', direccion: '' });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-md w-full mx-auto">
      <div>
        <h3 className="font-display font-extrabold text-2xl tracking-tight">
          {mode === 'login' ? 'Hola de nuevo' : 'Crea tu cuenta'}
        </h3>
        <p className="text-sm text-on-surface-variant mt-1">
          {mode === 'login'
            ? 'Entra para ver tus pedidos y comprar sin volver a escribir tus datos.'
            : 'Guarda tu dirección una vez y sigue cada envío desde cualquier celular.'}
        </p>
      </div>

      <div role="tablist" className="grid grid-cols-2 p-1 rounded-full bg-surface-container text-sm font-bold">
        {(['login', 'registro'] as const).map((m) => (
          <button
            key={m}
            role="tab"
            aria-selected={mode === m}
            type="button"
            onClick={() => {
              setMode(m);
              setError('');
            }}
            className={`h-10 rounded-full cursor-pointer transition ${
              mode === m ? 'bg-surface-card shadow-sm text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {m === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4">
        {mode === 'registro' && (
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={lbl} htmlFor="acc-nombre">Nombre completo</label>
              <input id="acc-nombre" required autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} className={field} />
            </div>
            <div>
              <label className={lbl} htmlFor="acc-tel">WhatsApp</label>
              <input id="acc-tel" type="tel" inputMode="tel" autoComplete="tel" placeholder="310 555 1234" value={telefono} onChange={(e) => setTelefono(e.target.value)} className={field} />
            </div>
          </div>
        )}
        <div>
          <label className={lbl} htmlFor="acc-email">Correo</label>
          <input
            id="acc-email"
            type="email"
            inputMode="email"
            required
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="tucorreo@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value.replace(/\s/g, ''))}
            className={field}
          />
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label className={lbl} htmlFor="acc-pw">Contraseña</label>
            {mode === 'login' && (
              <a
                href={buildWhatsAppUrl('Hola Store Champions, olvidé la contraseña de mi cuenta.')}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-primary-container hover:underline"
              >
                ¿La olvidaste?
              </a>
            )}
          </div>
          <PasswordInput
            id="acc-pw"
            value={password}
            onChange={setPassword}
            minLength={mode === 'registro' ? 8 : undefined}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
          {mode === 'registro' && (
            <p className={`text-xs mt-1.5 ${password.length >= 8 ? 'text-badge-shipping font-semibold' : 'text-on-surface-variant'}`}>
              {password.length >= 8 ? '✓ ' : ''}Mínimo 8 caracteres
            </p>
          )}
        </div>
        <Notice tone="error" text={error} />
        <button className={btnPrimary} disabled={busy}>
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {mode === 'login' ? 'Entrar' : 'Crear mi cuenta'}
        </button>
      </form>

      {localOrders.length > 0 && (
        <section className="flex flex-col gap-3 pt-2 border-t border-border-subtle">
          <h4 className="font-display font-bold text-sm pt-4">Pedidos hechos en este celular o computador</h4>
          {localOrders.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </section>
      )}
    </div>
  );
}

// ---------------- Con sesión ----------------
type Tab = 'pedidos' | 'datos' | 'seguridad';

function ProfileData() {
  const { user, updateProfile } = useAccount();
  const initial = useMemo(
    () => ({ nombre: user?.nombre ?? '', telefono: user?.telefono ?? '', ciudad: user?.ciudad ?? '', direccion: user?.direccion ?? '' }),
    [user]
  );
  const [perfil, setPerfil] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  useEffect(() => setPerfil(initial), [initial]);

  const dirty = JSON.stringify(perfil) !== JSON.stringify(initial);
  const set = (k: keyof typeof perfil) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setMsg('');
    setPerfil((p) => ({ ...p, [k]: e.target.value }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await updateProfile(perfil);
      setMsg('Datos guardados. Los usaremos en tu próximo pedido.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <p className="text-[13px] text-on-surface-variant flex items-center gap-2">
        <MapPin className="w-4 h-4 shrink-0" /> Con estos datos llenamos el formulario de envío por ti.
      </p>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={lbl} htmlFor="pf-nombre">Nombre completo</label>
          <input id="pf-nombre" required autoComplete="name" value={perfil.nombre} onChange={set('nombre')} className={field} />
        </div>
        <div>
          <label className={lbl} htmlFor="pf-tel">WhatsApp</label>
          <input id="pf-tel" type="tel" inputMode="tel" autoComplete="tel" value={perfil.telefono} onChange={set('telefono')} className={field} />
        </div>
        <div>
          <label className={lbl} htmlFor="pf-ciudad">Ciudad</label>
          <select id="pf-ciudad" value={perfil.ciudad} onChange={set('ciudad')} className={field}>
            <option value="">Elige tu ciudad</option>
            {COLOMBIAN_CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={lbl} htmlFor="pf-dir">Dirección</label>
          <input id="pf-dir" autoComplete="street-address" placeholder="Cra 15 #82-40, apto 302" value={perfil.direccion} onChange={set('direccion')} className={field} />
        </div>
      </div>
      <Notice tone="error" text={error} />
      <Notice tone="ok" text={msg} />
      <div className="flex justify-end">
        <button className={`${btnDark} w-full sm:w-auto`} disabled={saving || !dirty}>
          {saving && <Loader2 className="w-4 h-4 animate-spin" />} Guardar datos
        </button>
      </div>
    </form>
  );
}

function Security() {
  const { user, changePassword } = useAccount();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  if (user?.dueno) {
    return (
      <div className="flex flex-col gap-4">
        <a href="/admin" className={`${btnPrimary}`}>
          <ShieldCheck className="w-4 h-4" /> Abrir panel de administración
        </a>
        <p className="text-[13px] text-on-surface-variant">
          La contraseña del dueño de la tienda se cambia en Hostinger, en la variable ADMIN_PASSWORD.
        </p>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setError('');
    try {
      await changePassword(actual, nueva);
      setActual('');
      setNueva('');
      setMsg('Contraseña cambiada. Se cerró la sesión en tus otros dispositivos.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 max-w-md">
      {user?.rol === 'admin' && (
        <a href="/admin" className={`${btnPrimary}`}>
          <ShieldCheck className="w-4 h-4" /> Abrir panel de administración
        </a>
      )}
      <div>
        <label className={lbl} htmlFor="pw-actual">Contraseña actual</label>
        <PasswordInput id="pw-actual" value={actual} onChange={setActual} autoComplete="current-password" />
      </div>
      <div>
        <label className={lbl} htmlFor="pw-nueva">Nueva contraseña</label>
        <PasswordInput id="pw-nueva" value={nueva} onChange={setNueva} minLength={8} autoComplete="new-password" />
        <p className="text-xs text-on-surface-variant mt-1.5">Mínimo 8 caracteres.</p>
      </div>
      <Notice tone="error" text={error} />
      <Notice tone="ok" text={msg} />
      <button className={`${btnDark} w-full sm:w-auto sm:self-start`} disabled={busy || !actual || nueva.length < 8}>
        {busy && <Loader2 className="w-4 h-4 animate-spin" />} Cambiar contraseña
      </button>
    </form>
  );
}

function Profile({ onBrowse }: { onBrowse?: () => void }) {
  const { user, orders, logout } = useAccount();
  const [tab, setTab] = useState<Tab>('pedidos');
  if (!user) return null;

  const since = user.creado_en
    ? new Date(user.creado_en).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })
    : '';
  const tabs: { key: Tab; label: string; icon: React.ElementType }[] = [
    { key: 'pedidos', label: 'Pedidos', icon: Package },
    { key: 'datos', label: 'Mis datos', icon: UserRound },
    { key: 'seguridad', label: user.rol === 'admin' ? 'Admin' : 'Seguridad', icon: user.rol === 'admin' ? ShieldCheck : KeyRound },
  ];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-2xl bg-primary-container text-on-primary grid place-items-center font-display font-extrabold text-2xl shrink-0">
          {(user.nombre || user.email).charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-display font-extrabold text-xl tracking-tight truncate">{user.nombre || 'Mi cuenta'}</h3>
          <p className="text-[13px] text-on-surface-variant truncate">
            {user.email}
            {since && <span className="hidden sm:inline">, cliente desde {since}</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="h-10 px-3 sm:px-4 rounded-full border border-border-subtle text-sm font-semibold flex items-center gap-2 hover:bg-surface-container cursor-pointer shrink-0"
          aria-label="Cerrar sesión"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Salir</span>
        </button>
      </header>

      <nav role="tablist" className="grid grid-cols-3 p-1 rounded-2xl bg-surface-container sticky -top-5 sm:-top-6 z-10">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            type="button"
            onClick={() => setTab(key)}
            className={`h-10 rounded-xl text-[13px] sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              tab === key ? 'bg-surface-card shadow-sm text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
            {key === 'pedidos' && orders.length > 0 && (
              <span className="tabular-nums text-[11px] bg-on-surface text-on-primary rounded-full px-1.5 min-w-5 h-5 grid place-items-center">
                {orders.length}
              </span>
            )}
          </button>
        ))}
      </nav>

      <div role="tabpanel">
        {tab === 'pedidos' &&
          (orders.length ? (
            <div className="flex flex-col gap-3">
              {orders.map((o) => (
                <OrderCard key={o.id} order={o} />
              ))}
            </div>
          ) : (
            <EmptyOrders onBrowse={onBrowse} />
          ))}
        {tab === 'datos' && <ProfileData />}
        {tab === 'seguridad' && <Security />}
      </div>
    </div>
  );
}

export function AccountPanel({ localOrders, onBrowse }: { localOrders: OrderRecord[]; onBrowse?: () => void }) {
  const { user, loading } = useAccount();
  if (loading) {
    return (
      <div className="grid place-items-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-primary-container" />
      </div>
    );
  }
  return user ? <Profile onBrowse={onBrowse} /> : <AuthForms localOrders={localOrders} />;
}
