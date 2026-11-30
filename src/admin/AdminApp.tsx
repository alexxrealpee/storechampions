import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BrandKey, CategorySegment, Product } from '../types/store';
import { BRAND_CARDS, GAMA_ALTA_SHOWCASE } from '../data/catalog';
import { STATIC_PRODUCTS } from '../data/remoteCatalog';
import { formatCOP } from '../utils/format';
import { AdminProduct, Cliente, adminApi, subirImagenes } from './api';

// ---------- Opciones de los selectores ----------
const BRAND_OPTIONS: { key: BrandKey; name: string }[] = (() => {
  const map = new Map<BrandKey, string>();
  for (const b of BRAND_CARDS) map.set(b.key, b.name);
  for (const g of GAMA_ALTA_SHOWCASE) if (!map.has(g.key)) map.set(g.key, g.name);
  map.set('streetwear', 'Streetwear');
  return [...map].map(([key, name]) => ({ key, name }));
})();
const CATEGORY_OPTIONS: { key: CategorySegment; label: string }[] = [
  { key: 'hombre', label: 'Hombre' },
  { key: 'dama', label: 'Dama' },
  { key: 'unisex', label: 'Unisex' },
  { key: 'importados', label: 'Importados' },
  { key: 'gama-alta', label: 'Gama Alta' },
  { key: 'ofertas', label: 'Ofertas' },
];
const GENDERS: Product['gender'][] = ['Hombre', 'Dama', 'Unisex'];
const TIERS: Product['qualityTier'][] = ['Gama Alta 1.1', 'Importado Premium', 'Streetwear Champions'];
const AVAIL: NonNullable<Product['availabilityTag']>[] = ['ESENCIAL', 'ÚLTIMOS PARES', 'GAMA ALTA 1.1'];

// ---------- Borrador del formulario (listas como texto) ----------
interface Draft {
  id: string;
  isNew: boolean;
  name: string;
  sku: string;
  brand: string;
  brandKey: BrandKey;
  subtitle: string;
  gender: Product['gender'];
  qualityTier: Product['qualityTier'];
  categories: CategorySegment[];
  price: string;
  originalPrice: string;
  badge: string;
  freeShipping: boolean;
  isNewArrival: boolean;
  isFlashDeal: boolean;
  availabilityTag: string;
  images: string[]; // [principal, alterna, ...galería]
  sizes: string;
  defaultSize: string;
  colorway: string;
  styleTags: string;
  description: string;
  highlights: string;
  activo: boolean;
  orden: string;
  colors?: Product['colors'];
}

const emptyDraft = (): Draft => ({
  id: '',
  isNew: true,
  name: '',
  sku: '',
  brand: 'Nike',
  brandKey: 'nike',
  subtitle: '',
  gender: 'Unisex',
  qualityTier: 'Importado Premium',
  categories: ['unisex', 'importados'],
  price: '',
  originalPrice: '',
  badge: '',
  freeShipping: true,
  isNewArrival: false,
  isFlashDeal: false,
  availabilityTag: '',
  images: [],
  sizes: '38, 39, 40, 41, 42',
  defaultSize: '40',
  colorway: '',
  styleTags: '',
  description: '',
  highlights: '',
  activo: true,
  orden: '0',
});

const toDraft = (p: AdminProduct): Draft => ({
  id: p.id,
  isNew: false,
  name: p.name,
  sku: p.sku,
  brand: p.brand,
  brandKey: p.brandKey,
  subtitle: p.subtitle,
  gender: p.gender,
  qualityTier: p.qualityTier,
  categories: p.categories.filter((c) => c !== 'todos'),
  price: String(p.price ?? ''),
  originalPrice: p.originalPrice ? String(p.originalPrice) : '',
  badge: p.badge ?? '',
  freeShipping: !!p.freeShipping,
  isNewArrival: !!p.isNewArrival,
  isFlashDeal: !!p.isFlashDeal,
  availabilityTag: p.availabilityTag ?? '',
  images: [p.image, ...(p.altImage ? [p.altImage] : []), ...(p.gallery ?? [])].filter(Boolean),
  sizes: p.sizes.join(', '),
  defaultSize: p.defaultSize,
  colorway: (p.colorway ?? []).join(', '),
  styleTags: (p.styleTags ?? []).join(', '),
  description: p.description,
  highlights: p.highlights.join('\n'),
  activo: p.activo !== false,
  orden: String(p.orden ?? 0),
  colors: p.colors,
});

const splitList = (s: string) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

const fromDraft = (d: Draft): AdminProduct => {
  const [image = '', altImage, ...gallery] = d.images;
  return {
    id: d.id,
    sku: d.sku,
    name: d.name,
    brand: d.brand,
    brandKey: d.brandKey,
    subtitle: d.subtitle,
    gender: d.gender,
    qualityTier: d.qualityTier,
    categories: ['todos', ...d.categories],
    price: Number(d.price.replace(/\D/g, '')),
    originalPrice: d.originalPrice ? Number(d.originalPrice.replace(/\D/g, '')) : undefined,
    badge: d.badge || undefined,
    freeShipping: d.freeShipping,
    isNewArrival: d.isNewArrival,
    isFlashDeal: d.isFlashDeal,
    availabilityTag: (d.availabilityTag || undefined) as Product['availabilityTag'],
    image,
    altImage,
    gallery,
    sizes: splitList(d.sizes),
    defaultSize: d.defaultSize.trim(),
    colorway: splitList(d.colorway),
    styleTags: splitList(d.styleTags),
    description: d.description,
    highlights: d.highlights
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean),
    colors: d.colors,
    activo: d.activo,
    orden: Number(d.orden) || 0,
  };
};

// ---------- Estilos reutilizables ----------
const input =
  'w-full rounded-lg border border-border-subtle bg-white px-3 py-2 text-sm outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20';
const label = 'block text-xs font-semibold uppercase tracking-wide text-secondary mb-1';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-primary-container px-4 py-2 text-sm font-bold text-white hover:bg-primary disabled:opacity-50';
const btnGhost =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-border-subtle bg-white px-3 py-2 text-sm font-semibold hover:bg-surface-container-low disabled:opacity-50';

// =====================================================================
export default function AdminApp() {
  const [status, setStatus] = useState<'checking' | 'out' | 'in'>('checking');
  const [email, setEmail] = useState('');

  useEffect(() => {
    document.title = 'Panel · Store Champions';
    adminApi
      .me()
      .then((r) => {
        setEmail(r.email);
        setStatus('in');
      })
      .catch(() => setStatus('out'));
  }, []);

  if (status === 'checking') {
    return (
      <div className="min-h-screen grid place-items-center bg-surface-bg">
        <Loader2 className="w-6 h-6 animate-spin text-primary-container" />
      </div>
    );
  }
  if (status === 'out') {
    return (
      <Login
        onLogin={(e) => {
          setEmail(e);
          setStatus('in');
        }}
      />
    );
  }
  return (
    <Dashboard
      email={email}
      onLogout={async () => {
        await adminApi.logout().catch(() => {});
        setStatus('out');
      }}
    />
  );
}

// ---------- Login ----------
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
      const r = await adminApi.login(email, password);
      onLogin(r.email);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center bg-surface-bg px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <img src="/store-champions-logo.png" alt="Store Champions" className="h-12 mx-auto mb-6 object-contain" />
        <h1 className="text-xl font-black text-center mb-6">Panel de administración</h1>
        <label className={label} htmlFor="email">Correo</label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          required
          className={`${input} mb-4`}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <label className={label} htmlFor="pw">Contraseña</label>
        <div className="relative mb-4">
          <input
            id="pw"
            type={showPw ? 'text' : 'password'}
            autoComplete="current-password"
            required
            className={`${input} pr-10`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-secondary"
            aria-label={showPw ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          >
            {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-primary">{error}</p>}
        <button className={`${btnPrimary} w-full`} disabled={busy}>
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} Entrar
        </button>
      </form>
    </div>
  );
}

// ---------- Panel ----------
function Dashboard({ email, onLogout }: { email: string; onLogout: () => void }) {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Draft | null>(null);
  const [view, setView] = useState<'productos' | 'clientes'>('productos');

  const reload = async () => {
    setLoading(true);
    setError('');
    try {
      const r = await adminApi.list();
      setProducts(r.productos);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    reload();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.name, p.brand, p.sku].some((v) => v?.toLowerCase().includes(q))
    );
  }, [products, query]);

  const importCatalog = async () => {
    if (!confirm(`¿Importar los ${STATIC_PRODUCTS.length} productos que hoy están escritos en el código? Los que ya existan no se modifican.`)) return;
    try {
      const r = await adminApi.importar(STATIC_PRODUCTS);
      setNotice(`Importados: ${r.creados}. Ya existían: ${r.omitidos}.${r.errores.length ? ` Con error: ${r.errores.length}` : ''}`);
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const toggleActive = async (p: AdminProduct) => {
    try {
      await adminApi.update(p.id, { ...p, activo: !(p.activo !== false) });
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const remove = async (p: AdminProduct) => {
    if (!confirm(`¿Eliminar "${p.name}"? Esta acción no se puede deshacer.`)) return;
    try {
      await adminApi.remove(p.id);
      setNotice(`"${p.name}" eliminado.`);
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (editing) {
    return (
      <Editor
        draft={editing}
        onCancel={() => setEditing(null)}
        onSaved={(msg) => {
          setEditing(null);
          setNotice(msg);
          reload();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-surface-bg">
      <header className="sticky top-0 z-10 border-b border-border-subtle bg-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <img src="/store-champions-logo.png" alt="" className="h-8 object-contain" />
          <span className="font-black">Panel</span>
          <span className="ml-auto hidden text-sm text-secondary sm:inline">{email}</span>
          <a href="/" className={btnGhost}>Ver tienda</a>
          <button onClick={onLogout} className={btnGhost} aria-label="Cerrar sesión">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <nav className="mx-auto flex max-w-6xl gap-1 px-4 pt-4">
        {(['productos', 'clientes'] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`rounded-full px-4 py-1.5 text-sm font-bold capitalize ${view === v ? 'bg-on-surface text-white' : 'text-secondary hover:bg-surface-container'}`}
          >
            {v}
          </button>
        ))}
      </nav>

      {view === 'clientes' ? (
        <ClientesView />
      ) : (
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-black">Productos</h1>
          <span className="text-sm text-secondary">{products.length} en total</span>
          <div className="ml-auto flex gap-2">
            <button onClick={() => setEditing(emptyDraft())} className={btnPrimary}>
              <Plus className="w-4 h-4" /> Nuevo producto
            </button>
          </div>
        </div>

        {notice && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
            <span className="flex-1">{notice}</span>
            <button onClick={() => setNotice('')} aria-label="Cerrar"><X className="w-4 h-4" /></button>
          </div>
        )}
        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-primary">
            <span className="flex-1">{error}</span>
            <button onClick={() => setError('')} aria-label="Cerrar"><X className="w-4 h-4" /></button>
          </div>
        )}

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
          <input
            className={`${input} pl-9`}
            placeholder="Buscar por nombre, marca o SKU"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="grid place-items-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-primary-container" />
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-border-subtle bg-white p-10 text-center">
            <p className="mb-2 text-lg font-bold">Aún no hay productos en la base de datos</p>
            <p className="mb-6 text-sm text-secondary">
              Mientras esté vacía, la tienda sigue mostrando el catálogo escrito en el código.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <button onClick={importCatalog} className={btnGhost}>
                <Upload className="w-4 h-4" /> Importar catálogo actual ({STATIC_PRODUCTS.length})
              </button>
              <button onClick={() => setEditing(emptyDraft())} className={btnPrimary}>
                <Plus className="w-4 h-4" /> Crear el primero
              </button>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-border-subtle overflow-hidden rounded-2xl bg-white shadow-sm">
            {filtered.map((p) => {
              const active = p.activo !== false;
              return (
                <li key={p.id} className={`flex items-center gap-3 p-3 ${active ? '' : 'opacity-50'}`}>
                  <img
                    src={p.image}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-16 w-16 shrink-0 rounded-lg bg-surface-container object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{p.name}</p>
                    <p className="truncate text-xs text-secondary">
                      {p.brand} · {p.sku} {active ? '' : '· Oculto'}
                    </p>
                    <p className="text-sm font-semibold">{formatCOP(p.price)}</p>
                  </div>
                  <button
                    onClick={() => toggleActive(p)}
                    className={btnGhost}
                    title={active ? 'Ocultar de la tienda' : 'Mostrar en la tienda'}
                    aria-label={active ? 'Ocultar de la tienda' : 'Mostrar en la tienda'}
                  >
                    {active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button onClick={() => setEditing(toDraft(p))} className={btnGhost} aria-label="Editar">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => remove(p)} className={`${btnGhost} text-primary`} aria-label="Eliminar">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              );
            })}
            {filtered.length === 0 && (
              <li className="p-6 text-center text-sm text-secondary">Ningún producto coincide con la búsqueda.</li>
            )}
          </ul>
        )}
      </main>
      )}
    </div>
  );
}

// ---------- Clientes ----------
function ClientesView() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    adminApi
      .clientes()
      .then((r) => setClientes(r.clientes))
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clientes;
    return clientes.filter((c) =>
      [c.nombre, c.email, c.telefono, c.ciudad].some((v) => v?.toLowerCase().includes(q))
    );
  }, [clientes, query]);

  const soloClientes = clientes.filter((c) => c.rol === 'cliente').length;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-black">Clientes</h1>
        <span className="text-sm text-secondary">{soloClientes} registrados</span>
      </div>
      {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-primary">{error}</p>}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
        <input
          className={`${input} pl-9`}
          placeholder="Buscar por nombre, correo, teléfono o ciudad"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      {loading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary-container" />
        </div>
      ) : filtered.length === 0 ? (
        <p className="rounded-2xl bg-white p-10 text-center text-sm text-secondary">
          {clientes.length ? 'Ningún cliente coincide con la búsqueda.' : 'Todavía no hay clientes registrados.'}
        </p>
      ) : (
        <ul className="divide-y divide-border-subtle overflow-hidden rounded-2xl bg-white shadow-sm">
          {filtered.map((c) => {
            const wa = c.telefono.replace(/\D/g, '');
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-container font-black">
                  {(c.nombre || c.email).charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">
                    {c.nombre || '—'}
                    {c.rol === 'admin' && (
                      <span className="ml-2 rounded bg-on-surface px-1.5 py-0.5 text-[10px] font-bold text-white align-middle">ADMIN</span>
                    )}
                  </p>
                  <p className="truncate text-xs text-secondary">
                    {c.email}
                    {c.telefono && ` · ${c.telefono}`}
                    {c.ciudad && ` · ${c.ciudad}`}
                  </p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold">{c.pedidos} {c.pedidos === 1 ? "pedido" : "pedidos"}</p>
                  <p className="text-xs text-secondary">{formatCOP(c.total_comprado)}</p>
                </div>
                {wa && (
                  <a
                    href={`https://wa.me/${wa.length === 10 ? '57' + wa : wa}`}
                    target="_blank"
                    rel="noreferrer"
                    className={btnGhost}
                  >
                    WhatsApp
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

// ---------- Editor ----------
function Editor({
  draft: initial,
  onCancel,
  onSaved,
}: {
  draft: Draft;
  onCancel: () => void;
  onSaved: (msg: string) => void;
}) {
  const [d, setD] = useState<Draft>(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [urlInput, setUrlInput] = useState('');

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD((prev) => ({ ...prev, [key]: value }));

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setError('');
    try {
      const urls = await subirImagenes(files);
      setD((prev) => ({ ...prev, images: [...prev.images, ...urls] }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const moveImage = (idx: number, to: number) =>
    setD((prev) => {
      const imgs = [...prev.images];
      const [it] = imgs.splice(idx, 1);
      imgs.splice(to, 0, it);
      return { ...prev, images: imgs };
    });

  const toggleCategory = (c: CategorySegment) =>
    set('categories', d.categories.includes(c) ? d.categories.filter((x) => x !== c) : [...d.categories, c]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.images.length) {
      setError('Sube al menos una imagen');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const product = fromDraft(d);
      if (d.isNew) await adminApi.create(product);
      else await adminApi.update(d.id, product);
      onSaved(d.isNew ? `"${d.name}" creado.` : `"${d.name}" actualizado.`);
    } catch (err) {
      setError((err as Error).message);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const price = Number(d.price.replace(/\D/g, '')) || 0;
  const original = Number(d.originalPrice.replace(/\D/g, '')) || 0;
  const discount = original > price && price > 0 ? Math.round((1 - price / original) * 100) : 0;

  return (
    <div className="min-h-screen bg-surface-bg">
      <form onSubmit={save}>
        <header className="sticky top-0 z-10 border-b border-border-subtle bg-white">
          <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
            <button type="button" onClick={onCancel} className={btnGhost} aria-label="Volver">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h1 className="truncate font-black">{d.isNew ? 'Nuevo producto' : d.name}</h1>
            <button className={`${btnPrimary} ml-auto`} disabled={saving || uploading}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} Guardar
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-primary">{error}</p>}

          {/* Imágenes */}
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="mb-1 font-bold">Imágenes</h2>
            <p className="mb-4 text-xs text-secondary">
              Se guardan en img.linnk.pro. La primera es la principal y la segunda se muestra al pasar el mouse.
            </p>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
              {d.images.map((url, i) => (
                <div key={url + i} className="group relative aspect-square overflow-hidden rounded-xl bg-surface-container">
                  <img src={url} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                  <span className="absolute left-1 top-1 rounded bg-black/70 px-1.5 text-[10px] font-bold text-white">
                    {i === 0 ? 'PRINCIPAL' : i === 1 ? 'ALTERNA' : i + 1}
                  </span>
                  <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                    {i > 0 && (
                      <button type="button" onClick={() => moveImage(i, 0)} className="rounded bg-white/90 px-1.5 text-[10px] font-bold">
                        Principal
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => set('images', d.images.filter((_, j) => j !== i))}
                      className="ml-auto rounded bg-white/90 p-1 text-primary"
                      aria-label="Quitar imagen"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border-subtle text-xs font-semibold text-secondary hover:border-primary-container hover:text-primary-container">
                {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <ImagePlus className="w-6 h-6" />}
                {uploading ? 'Subiendo…' : 'Subir fotos'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  multiple
                  className="hidden"
                  disabled={uploading}
                  onChange={(e) => {
                    onFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            <div className="mt-3 flex gap-2">
              <input
                className={input}
                placeholder="…o pega la URL de una imagen"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
              />
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  const u = urlInput.trim();
                  if (/^https?:\/\//i.test(u)) {
                    set('images', [...d.images, u]);
                    setUrlInput('');
                  }
                }}
              >
                Agregar
              </button>
            </div>
          </section>

          {/* Datos básicos */}
          <section className="grid gap-4 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2">
            <h2 className="font-bold sm:col-span-2">Datos del producto</h2>
            <div className="sm:col-span-2">
              <label className={label}>Nombre *</label>
              <input className={input} required value={d.name} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Subtítulo</label>
              <input
                className={input}
                placeholder="Ej. Línea Hombre · Edición 1.1"
                value={d.subtitle}
                onChange={(e) => set('subtitle', e.target.value)}
              />
            </div>
            <div>
              <label className={label}>Marca (texto)</label>
              <input className={input} value={d.brand} onChange={(e) => set('brand', e.target.value)} />
            </div>
            <div>
              <label className={label}>Marca (filtro)</label>
              <select
                className={input}
                value={d.brandKey}
                onChange={(e) => {
                  const key = e.target.value as BrandKey;
                  const name = BRAND_OPTIONS.find((b) => b.key === key)?.name;
                  setD((prev) => ({ ...prev, brandKey: key, brand: prev.brand && !prev.isNew ? prev.brand : name ?? prev.brand }));
                }}
              >
                {BRAND_OPTIONS.map((b) => (
                  <option key={b.key} value={b.key}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>SKU</label>
              <input className={input} placeholder="Se genera si lo dejas vacío" value={d.sku} onChange={(e) => set('sku', e.target.value)} />
            </div>
            <div>
              <label className={label}>Orden (menor = primero)</label>
              <input className={input} type="number" value={d.orden} onChange={(e) => set('orden', e.target.value)} />
            </div>
            <div>
              <label className={label}>Género</label>
              <select className={input} value={d.gender} onChange={(e) => set('gender', e.target.value as Product['gender'])}>
                {GENDERS.map((g) => <option key={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className={label}>Línea</label>
              <select className={input} value={d.qualityTier} onChange={(e) => set('qualityTier', e.target.value as Product['qualityTier'])}>
                {TIERS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Categorías</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((c) => {
                  const on = d.categories.includes(c.key);
                  return (
                    <button
                      type="button"
                      key={c.key}
                      onClick={() => toggleCategory(c.key)}
                      className={`rounded-full border px-3 py-1 text-sm font-semibold ${on ? 'border-primary-container bg-primary-container text-white' : 'border-border-subtle bg-white'}`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Precio */}
          <section className="grid gap-4 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2">
            <h2 className="font-bold sm:col-span-2">Precio y etiquetas</h2>
            <div>
              <label className={label}>Precio (COP) *</label>
              <input className={input} inputMode="numeric" required value={d.price} onChange={(e) => set('price', e.target.value)} />
              {price > 0 && <p className="mt-1 text-xs text-secondary">{formatCOP(price)}</p>}
            </div>
            <div>
              <label className={label}>Precio antes (opcional)</label>
              <input className={input} inputMode="numeric" value={d.originalPrice} onChange={(e) => set('originalPrice', e.target.value)} />
              {discount > 0 && <p className="mt-1 text-xs font-semibold text-badge-shipping">-{discount}% de descuento</p>}
            </div>
            <div>
              <label className={label}>Insignia</label>
              <input className={input} placeholder="Ej. NUEVO, -20%, GAMA ALTA 1.1" value={d.badge} onChange={(e) => set('badge', e.target.value)} />
            </div>
            <div>
              <label className={label}>Disponibilidad</label>
              <select className={input} value={d.availabilityTag} onChange={(e) => set('availabilityTag', e.target.value)}>
                <option value="">—</option>
                {AVAIL.map((a) => <option key={a}>{a}</option>)}
              </select>
            </div>
            <div className="flex flex-wrap gap-4 sm:col-span-2">
              {([
                ['activo', 'Visible en la tienda'],
                ['freeShipping', 'Envío gratis'],
                ['isNewArrival', 'Nuevo ingreso'],
                ['isFlashDeal', 'Oferta flash'],
              ] as const).map(([key, text]) => (
                <label key={key} className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--color-primary-container)]"
                    checked={d[key]}
                    onChange={(e) => set(key, e.target.checked)}
                  />
                  {text}
                </label>
              ))}
            </div>
          </section>

          {/* Tallas y detalle */}
          <section className="grid gap-4 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2">
            <h2 className="font-bold sm:col-span-2">Tallas y descripción</h2>
            <div>
              <label className={label}>Tallas (separadas por coma)</label>
              <input className={input} value={d.sizes} onChange={(e) => set('sizes', e.target.value)} />
            </div>
            <div>
              <label className={label}>Talla por defecto</label>
              <input className={input} value={d.defaultSize} onChange={(e) => set('defaultSize', e.target.value)} />
            </div>
            <div>
              <label className={label}>Colores (separados por coma)</label>
              <input className={input} placeholder="Blanco, Negro" value={d.colorway} onChange={(e) => set('colorway', e.target.value)} />
            </div>
            <div>
              <label className={label}>Etiquetas de estilo</label>
              <input className={input} placeholder="Retro, Drop limitado" value={d.styleTags} onChange={(e) => set('styleTags', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Descripción</label>
              <textarea className={`${input} min-h-28`} value={d.description} onChange={(e) => set('description', e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className={label}>Puntos destacados (uno por línea)</label>
              <textarea className={`${input} min-h-24`} value={d.highlights} onChange={(e) => set('highlights', e.target.value)} />
            </div>
          </section>
        </main>
      </form>
    </div>
  );
}
