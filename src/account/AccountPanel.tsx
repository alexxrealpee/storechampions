import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, LogOut, Settings, ShieldCheck } from 'lucide-react';
import { COLOMBIAN_CITIES } from '../data/catalog';
import { OrderRecord } from '../types/store';
import { formatCOP } from '../utils/format';
import { useAccount } from './AccountContext';

const TRACKING_STEPS = [
  'Pedido Confirmado',
  'Alistamiento en Bodega',
  'Despachado con Guía Nacional',
  'En Ruta de Entrega',
];

const field =
  'w-full px-3.5 py-2.5 rounded-xl bg-surface-container text-sm text-on-surface focus:outline-2 focus:outline-on-surface';
const lbl = 'block text-xs font-bold text-on-surface mb-1';
const btnDark =
  'w-full py-3 rounded-full bg-badge-new text-on-primary font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer disabled:opacity-60';
const btnRed =
  'w-full py-3 rounded-full bg-primary-container text-on-primary font-bold text-sm flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer disabled:opacity-60';

function ErrorBox({ text }: { text: string }) {
  if (!text) return null;
  return <p className="text-xs font-semibold text-primary bg-primary-fixed/60 rounded-xl px-3 py-2">{text}</p>;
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
        className={`${field} pr-10`}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant cursor-pointer"
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

function OrdersList({ orders, empty }: { orders: OrderRecord[]; empty: string }) {
  if (!orders.length) {
    return <p className="text-xs text-on-surface-variant text-center py-4">{empty}</p>;
  }
  return (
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
            <span className="font-display font-extrabold text-sm block tabular-nums">{formatCOP(order.total)}</span>
            <span className="text-[11px] font-bold text-badge-shipping">{TRACKING_STEPS[order.statusStep] ?? ''}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------- Sin sesión: entrar / crear cuenta ----------------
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
      if (mode === 'login') await login(email, password);
      else await register({ nombre, telefono, email, password, ciudad: '', direccion: '' });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 p-1 rounded-full bg-surface-container text-sm font-bold">
        {(['login', 'registro'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError('');
            }}
            className={`py-2 rounded-full cursor-pointer ${mode === m ? 'bg-surface-card shadow-sm text-on-surface' : 'text-on-surface-variant'}`}
          >
            {m === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3">
        {mode === 'registro' && (
          <>
            <div>
              <label className={lbl} htmlFor="acc-nombre">Nombre completo</label>
              <input id="acc-nombre" required autoComplete="name" value={nombre} onChange={(e) => setNombre(e.target.value)} className={field} />
            </div>
            <div>
              <label className={lbl} htmlFor="acc-tel">Celular / WhatsApp</label>
              <input id="acc-tel" type="tel" autoComplete="tel" placeholder="Ej. +57 310 555 1234" value={telefono} onChange={(e) => setTelefono(e.target.value)} className={field} />
            </div>
          </>
        )}
        <div>
          <label className={lbl} htmlFor="acc-email">Correo</label>
          <input id="acc-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </div>
        <div>
          <label className={lbl} htmlFor="acc-pw">Contraseña</label>
          <PasswordInput
            id="acc-pw"
            value={password}
            onChange={setPassword}
            minLength={mode === 'registro' ? 8 : undefined}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
          {mode === 'registro' && <p className="text-[11px] text-on-surface-variant mt-1">Mínimo 8 caracteres.</p>}
        </div>
        <ErrorBox text={error} />
        <button className={btnRed} disabled={busy}>
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          {mode === 'login' ? 'Entrar' : 'Crear mi cuenta'}
        </button>
        <p className="text-[11px] text-on-surface-variant text-center">
          Con tu cuenta guardas tus datos de envío y ves todos tus pedidos desde cualquier dispositivo.
        </p>
      </form>

      {localOrders.length > 0 && (
        <div className="flex flex-col gap-2">
          <h4 className="font-display font-bold text-sm">Pedidos hechos en este dispositivo</h4>
          <OrdersList orders={localOrders} empty="" />
        </div>
      )}
    </div>
  );
}

// ---------------- Con sesión: perfil y pedidos ----------------
function Profile() {
  const { user, orders, logout, updateProfile, changePassword } = useAccount();
  const [perfil, setPerfil] = useState({ nombre: '', telefono: '', ciudad: '', direccion: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [pwActual, setPwActual] = useState('');
  const [pwNueva, setPwNueva] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');

  useEffect(() => {
    if (user) setPerfil({ nombre: user.nombre, telefono: user.telefono, ciudad: user.ciudad, direccion: user.direccion });
  }, [user]);

  if (!user) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    setError('');
    try {
      await updateProfile(perfil);
      setMsg('Datos guardados');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const savePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    setPwError('');
    try {
      await changePassword(pwActual, pwNueva);
      setPwActual('');
      setPwNueva('');
      setPwMsg('Contraseña actualizada');
    } catch (err) {
      setPwError((err as Error).message);
    }
  };

  const set = (k: keyof typeof perfil) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setPerfil((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="flex flex-col gap-5">
      <div className="p-4 rounded-2xl bg-surface-container-low flex items-center gap-3">
        <div className="w-11 h-11 rounded-full bg-primary-container text-on-primary grid place-items-center font-display font-black text-lg shrink-0">
          {(user.nombre || user.email).charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <span className="text-xs font-bold uppercase text-primary-container">
            {user.rol === 'admin' ? 'Administrador' : 'Cliente Store Champions'}
          </span>
          <h4 className="font-display font-bold text-base truncate">{user.nombre || 'Mi cuenta'}</h4>
          <p className="text-xs text-on-surface-variant truncate">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-9 h-9 rounded-full bg-surface-card border border-border-subtle grid place-items-center cursor-pointer hover:bg-surface-container"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {user.rol === 'admin' && (
        <a href="/admin" className={btnDark}>
          <ShieldCheck className="w-4 h-4" /> Ir al panel de administración
        </a>
      )}

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h4 className="font-display font-bold text-sm">Mis pedidos</h4>
          <span className="font-mono text-xs font-bold bg-surface-card px-3 py-1 rounded-lg border border-border-subtle tabular-nums">
            {orders.length} órdenes
          </span>
        </div>
        <OrdersList orders={orders} empty="Aún no tienes pedidos con esta cuenta." />
      </section>

      <form onSubmit={save} className="flex flex-col gap-3">
        <h4 className="font-display font-bold text-sm">Datos de envío</h4>
        <p className="text-[11px] text-on-surface-variant -mt-2">Se llenan solos cuando haces un pedido.</p>
        <div>
          <label className={lbl} htmlFor="pf-nombre">Nombre completo</label>
          <input id="pf-nombre" required value={perfil.nombre} onChange={set('nombre')} className={field} />
        </div>
        <div>
          <label className={lbl} htmlFor="pf-tel">Celular / WhatsApp</label>
          <input id="pf-tel" type="tel" value={perfil.telefono} onChange={set('telefono')} className={field} />
        </div>
        <div>
          <label className={lbl} htmlFor="pf-ciudad">Ciudad</label>
          <select id="pf-ciudad" value={perfil.ciudad} onChange={set('ciudad')} className={field}>
            <option value="">Selecciona…</option>
            {COLOMBIAN_CITIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={lbl} htmlFor="pf-dir">Dirección (Barrio / Apto)</label>
          <input id="pf-dir" value={perfil.direccion} onChange={set('direccion')} className={field} />
        </div>
        <ErrorBox text={error} />
        {msg && <p className="text-xs font-semibold text-badge-shipping">{msg}</p>}
        <button className={btnDark} disabled={saving}>
          {saving && <Loader2 className="w-4 h-4 animate-spin" />} Guardar datos
        </button>
      </form>

      {user.rol !== 'admin' && (
        <div className="border-t border-border-subtle pt-4">
          <button
            type="button"
            onClick={() => setShowPw((s) => !s)}
            className="flex items-center gap-2 text-xs font-bold text-on-surface-variant cursor-pointer"
          >
            <Settings className="w-4 h-4" /> Cambiar contraseña
          </button>
          {showPw && (
            <form onSubmit={savePw} className="flex flex-col gap-3 mt-3">
              <div>
                <label className={lbl} htmlFor="pw-actual">Contraseña actual</label>
                <PasswordInput id="pw-actual" value={pwActual} onChange={setPwActual} autoComplete="current-password" />
              </div>
              <div>
                <label className={lbl} htmlFor="pw-nueva">Nueva contraseña</label>
                <PasswordInput id="pw-nueva" value={pwNueva} onChange={setPwNueva} minLength={8} autoComplete="new-password" />
              </div>
              <ErrorBox text={pwError} />
              {pwMsg && <p className="text-xs font-semibold text-badge-shipping">{pwMsg}</p>}
              <button className={btnDark}>Actualizar contraseña</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

export function AccountPanel({ localOrders }: { localOrders: OrderRecord[] }) {
  const { user, loading } = useAccount();
  if (loading) {
    return (
      <div className="grid place-items-center py-10">
        <Loader2 className="w-6 h-6 animate-spin text-primary-container" />
      </div>
    );
  }
  return user ? <Profile /> : <AuthForms localOrders={localOrders} />;
}
