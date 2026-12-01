import React, { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Home, Loader2, LogOut, Package, ShieldCheck, ShoppingBag, Store, Users } from 'lucide-react';
import { AdminProduct, adminApi } from './api';
import { HERO_DESKTOP_IMAGE } from '../data/catalog';
import { Draft, emptyDraft, toDraft } from './productDraft';
import { ConfirmProvider, ToastProvider, btnPrimary, input, label, useToast } from './ui';
import { Inicio } from './views/Inicio';
import { Pedidos } from './views/Pedidos';
import { Productos } from './views/Productos';
import { Clientes } from './views/Clientes';
import { Equipo } from './views/Equipo';
import { ProductEditor } from './views/ProductEditor';

type View = 'inicio' | 'pedidos' | 'productos' | 'clientes' | 'equipo';
const VIEWS: { key: View; label: string; icon: React.ElementType }[] = [
  { key: 'inicio', label: 'Inicio', icon: Home },
  { key: 'pedidos', label: 'Pedidos', icon: ShoppingBag },
  { key: 'productos', label: 'Productos', icon: Package },
  { key: 'clientes', label: 'Clientes', icon: Users },
  { key: 'equipo', label: 'Equipo', icon: ShieldCheck },
];
const viewFromHash = (): View => {
  const h = window.location.hash.replace('#/', '') as View;
  return VIEWS.some((v) => v.key === h) ? h : 'inicio';
};

export default function AdminApp() {
  const [status, setStatus] = useState<'checking' | 'out' | 'in'>('checking');
  const [email, setEmail] = useState('');
  const [dueno, setDueno] = useState(false);
  const cargarYo = () =>
    adminApi.me().then((r) => {
      setEmail(r.email);
      setDueno(!!r.dueno);
      setStatus('in');
    });

  useEffect(() => {
    document.title = 'Panel | Store Champions';
    cargarYo().catch(() => setStatus('out'));
  }, []);

  if (status === 'checking') {
    return (
      <div className="grid min-h-screen place-items-center bg-surface-bg">
        <Loader2 className="h-6 w-6 animate-spin text-primary-container" />
      </div>
    );
  }

  return (
    <ToastProvider>
      <ConfirmProvider>
        {status === 'out' ? (
          <Login onLogin={() => cargarYo().catch(() => setStatus('out'))} />
        ) : (
          <Shell
            email={email}
            dueno={dueno}
            onLogout={async () => {
              await adminApi.logout().catch(() => {});
              setStatus('out');
            }}
          />
        )}
      </ConfirmProvider>
    </ToastProvider>
  );
}

// ---------- Inicio de sesión ----------
function Login({ onLogin }: { onLogin: (email: string) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const r = await adminApi.login(email.trim(), password);
      onLogin(r.email);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-primary-container lg:block">
        <img src={HERO_DESKTOP_IMAGE} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-multiply" />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <p className="max-w-sm font-display text-4xl font-extrabold leading-[1.05] tracking-tight">
            Tu tienda, tus pedidos y tus clientes en un solo lugar.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-center bg-surface-bg px-5 py-10">
        <form onSubmit={submit} className="w-full max-w-sm">
          <img src="/store-champions-logo.png" alt="Store Champions" className="mb-10 h-12 object-contain" />
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Panel de administración</h1>
          <p className="mb-8 mt-1 text-sm text-secondary">Entra con el correo de administrador.</p>
          <label className={label} htmlFor="email">Correo</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            required
            className={`${input} mb-4`}
            value={email}
            onChange={(e) => setEmail(e.target.value.replace(/\s/g, ''))}
          />
          <label className={label} htmlFor="pw">Contraseña</label>
          <div className="relative mb-5">
            <input
              id="pw"
              type={showPw ? 'text' : 'password'}
              autoComplete="current-password"
              required
              className={`${input} pr-11`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-secondary hover:bg-surface-container cursor-pointer"
              aria-label={showPw ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {error && <p role="alert" className="mb-4 rounded-xl bg-primary-fixed/60 px-3.5 py-2.5 text-sm font-semibold text-primary">{error}</p>}
          <button className={`${btnPrimary} h-12 w-full text-[15px]`} disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Entrar
          </button>
          <a href="/" className="mt-6 block text-center text-sm font-semibold text-secondary hover:text-on-surface">Volver a la tienda</a>
        </form>
      </div>
    </div>
  );
}

// ---------- Estructura del panel ----------
function Shell({ email, dueno, onLogout }: { email: string; dueno: boolean; onLogout: () => void }) {
  const [view, setViewState] = useState<View>(viewFromHash);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [pendientes, setPendientes] = useState(0);
  const toast = useToast();

  const setView = (v: View) => {
    setViewState(v);
    window.history.replaceState(null, '', `#/${v}`);
    window.scrollTo({ top: 0 });
  };

  const reloadProducts = useCallback(() => {
    setLoadingProducts(true);
    adminApi
      .list()
      .then((r) => setProducts(r.productos))
      .catch((e) => toast(e.message, 'error'))
      .finally(() => setLoadingProducts(false));
  }, [toast]);

  useEffect(() => {
    reloadProducts();
    adminApi
      .pedidos()
      .then((r) => setPendientes(r.pedidos.filter((p) => (p.statusStep ?? 0) < 3).length))
      .catch(() => {});
  }, [reloadProducts, view]);

  if (editing) {
    return (
      <ProductEditor
        draft={editing}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          reloadProducts();
        }}
      />
    );
  }

  const badge = (v: View) => (v === 'pedidos' && pendientes > 0 ? pendientes : 0);

  return (
    <div className="min-h-screen bg-surface-bg">
      {/* Menú lateral (PC) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border-subtle bg-white lg:flex">
        <div className="flex h-20 items-center px-6">
          <img src="/store-champions-logo.png" alt="Store Champions" className="h-9 object-contain" />
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Secciones del panel">
          {VIEWS.map(({ key, label: text, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setView(key)}
              aria-current={view === key ? 'page' : undefined}
              className={`flex h-11 items-center gap-3 rounded-xl px-3.5 text-[15px] font-semibold transition cursor-pointer ${
                view === key ? 'bg-on-surface text-white' : 'text-secondary hover:bg-surface-container-low hover:text-on-surface'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="flex-1 text-left">{text}</span>
              {badge(key) > 0 && (
                <span className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums ${view === key ? 'bg-white text-on-surface' : 'bg-primary-container text-white'}`}>
                  {badge(key)}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="border-t border-border-subtle p-3">
          <a href="/" target="_blank" rel="noreferrer" className="flex h-11 items-center gap-3 rounded-xl px-3.5 text-[15px] font-semibold text-secondary hover:bg-surface-container-low hover:text-on-surface">
            <Store className="h-5 w-5" /> Ver tienda
          </a>
          <div className="mt-2 flex items-center gap-2 rounded-xl px-3.5 py-2">
            <span className="min-w-0 flex-1 truncate text-[13px] text-secondary" title={email}>{email}</span>
            <button onClick={onLogout} className="grid h-9 w-9 place-items-center rounded-full text-secondary hover:bg-surface-container hover:text-on-surface cursor-pointer" aria-label="Cerrar sesión" title="Cerrar sesión">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Barra superior (celular) */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border-subtle bg-white/95 px-4 backdrop-blur lg:hidden">
        <img src="/store-champions-logo.png" alt="Store Champions" className="h-7 object-contain" />
        <span className="flex-1" />
        <a href="/" className="grid h-10 w-10 place-items-center rounded-full text-secondary hover:bg-surface-container" aria-label="Ver tienda">
          <Store className="h-5 w-5" />
        </a>
        <button onClick={onLogout} className="grid h-10 w-10 place-items-center rounded-full text-secondary hover:bg-surface-container cursor-pointer" aria-label="Cerrar sesión">
          <LogOut className="h-5 w-5" />
        </button>
      </header>

      <main className="px-4 pb-28 pt-6 lg:pb-12 lg:pl-[calc(16rem+2rem)] lg:pr-8 lg:pt-10">
        <div className="mx-auto max-w-6xl">
          {view === 'inicio' && <Inicio email={email} onGo={setView} />}
          {view === 'pedidos' && <Pedidos />}
          {view === 'productos' && (
            <Productos
              products={products}
              loading={loadingProducts}
              reload={reloadProducts}
              onEdit={(p) => setEditing(toDraft(p))}
              onNew={() => setEditing(emptyDraft())}
            />
          )}
          {view === 'clientes' && <Clientes />}
          {view === 'equipo' && <Equipo email={email} dueno={dueno} />}
        </div>
      </main>

      {/* Barra inferior (celular) */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border-subtle bg-white lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Secciones del panel"
      >
        {VIEWS.map(({ key, label: text, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setView(key)}
            aria-current={view === key ? 'page' : undefined}
            className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${view === key ? 'text-on-surface' : 'text-secondary'}`}
          >
            <span className={`grid h-8 w-12 place-items-center rounded-full transition ${view === key ? 'bg-surface-container-high' : ''}`}>
              <Icon className="h-5 w-5" />
            </span>
            {text}
            {badge(key) > 0 && (
              <span className="absolute right-[calc(50%-24px)] top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary-container px-1 text-[10px] font-bold text-white tabular-nums">
                {badge(key)}
              </span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
}
