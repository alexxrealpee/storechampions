import React, { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, ImagePlus, Link2, Loader2, Plus, Star, Trash2, X } from 'lucide-react';
import { BrandKey, CategorySegment, Product, ProductVariant } from '../../types/store';
import { formatCOP, sortSizes } from '../../utils/format';
import { ProductCard } from '../../components/ProductCard';
import { adminApi, subirImagenes } from '../api';
import { AVAIL, BRAND_OPTIONS, CATEGORY_OPTIONS, Draft, GENDERS, TALLAS_LINEA, TALLAS_POR_GENERO, TIERS, fromDraft, splitList } from '../productDraft';
import { Switch, btnGhost, btnPrimary, card, input, label, useConfirm, useToast } from '../ui';

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className={`${card} p-5`}>
      <h2 className="font-display text-base font-bold">{title}</h2>
      {hint && <p className="mt-0.5 text-[13px] text-secondary">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function ProductEditor({
  draft: initial,
  onClose,
  onSaved,
}: {
  draft: Draft;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [d, setD] = useState<Draft>(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [urlInput, setUrlInput] = useState('');
  const [showUrl, setShowUrl] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();

  const dirty = JSON.stringify(d) !== JSON.stringify(initial);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setD((prev) => ({ ...prev, [key]: value }));

  // ---------- Tallas con un clic ----------
  // Cambia la lista de tallas y deja una talla seleccionada válida (la del medio si la anterior ya no está)
  const setSizes = (list: string[]) =>
    setD((prev) => {
      const ordered = sortSizes([...new Set(list)]);
      const def = ordered.includes(prev.defaultSize) ? prev.defaultSize : ordered[Math.floor((ordered.length - 1) / 2)] ?? '';
      return { ...prev, sizes: ordered.join(', '), defaultSize: def };
    });
  const toggleSize = (sz: string) => {
    const cur = splitList(d.sizes);
    setSizes(cur.includes(sz) ? cur.filter((x) => x !== sz) : [...cur, sz]);
  };
  // Al escoger "Para": en productos nuevos (o si las tallas son las de una línea) se ponen las tallas de esa línea
  const setGender = (g: Product['gender']) => {
    const cur = sortSizes(splitList(d.sizes)).join(',');
    const esPreset = Object.values(TALLAS_LINEA).some((l) => l.join(',') === cur) || cur === '38,39,40,41,42';
    set('gender', g);
    if (d.isNew || esPreset) setSizes(TALLAS_POR_GENERO[g] ?? TALLAS_LINEA.unisex);
  };

  const onFiles = async (files: FileList | File[] | null) => {
    const list = Array.from(files ?? []).filter((f) => f.type.startsWith('image/'));
    if (!list.length) return;
    setUploading(list.length);
    try {
      const { urls, peso } = await subirImagenes(list, { nombre: [d.brand, d.name].filter(Boolean).join(' '), desde: d.images.length });
      setD((prev) => ({ ...prev, images: [...prev.images, ...urls] }));
      const kb = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);
      const ahorro = peso && peso.antes > peso.despues ? `, de ${kb(peso.antes)} a ${kb(peso.despues)}` : '';
      toast((urls.length === 1 ? 'Foto subida y optimizada' : `${urls.length} fotos subidas y optimizadas`) + ahorro);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setUploading(0);
    }
  };

  const move = (from: number, to: number) =>
    setD((prev) => {
      if (to < 0 || to >= prev.images.length) return prev;
      const imgs = [...prev.images];
      const [it] = imgs.splice(from, 1);
      imgs.splice(to, 0, it);
      return { ...prev, images: imgs };
    });

  const toggleCategory = (c: CategorySegment) =>
    set('categories', d.categories.includes(c) ? d.categories.filter((x) => x !== c) : [...d.categories, c]);

  const back = async () => {
    if (dirty && !(await confirm({ title: '¿Salir sin guardar?', body: 'Perderás los cambios de este producto.', confirm: 'Salir sin guardar', danger: true }))) return;
    onClose();
  };

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!d.name.trim()) return toast('Escribe el nombre del producto', 'error');
    if (d.variants.length) {
      if (d.variants.some((v) => !(v.price > 0))) return toast('Cada talla necesita un precio', 'error');
      if (d.variants.some((v) => !v.size?.trim())) return toast('Cada variante necesita su talla', 'error');
    } else if (!(Number(d.price.replace(/\D/g, '')) > 0)) return toast('Escribe el precio', 'error');
    if (!d.images.length) return toast('Sube al menos una foto', 'error');
    setSaving(true);
    try {
      const product = fromDraft(d);
      if (d.isNew) await adminApi.create(product);
      else await adminApi.update(d.id, product);
      toast(d.isNew ? 'Producto creado' : 'Cambios guardados');
      onSaved();
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    const ok = await confirm({
      title: `Eliminar "${d.name}"`,
      body: 'Desaparece de la tienda y no se puede deshacer. Si solo quieres sacarlo un tiempo, mejor ocúltalo.',
      confirm: 'Eliminar',
      danger: true,
    });
    if (!ok) return;
    try {
      await adminApi.remove(d.id);
      toast('Producto eliminado');
      onSaved();
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  const price = Number(d.price.replace(/\D/g, '')) || 0;
  const original = Number(d.originalPrice.replace(/\D/g, '')) || 0;
  const discount = original > price && price > 0 ? Math.round((1 - price / original) * 100) : 0;
  const sizes = sortSizes(splitList(d.sizes));

  const vMin = d.variants.length ? d.variants.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  const preview: Product = {
    ...fromDraft(d),
    name: d.name || 'Nombre del producto',
    price: vMin ? vMin.price : price,
    originalPrice: vMin ? vMin.originalPrice : discount ? original : undefined,
    discountPercent: vMin ? (vMin.originalPrice ? Math.round((1 - vMin.price / vMin.originalPrice) * 100) : undefined) : discount || undefined,
    inStock: d.variants.length ? d.variants.some((v) => v.available) : true,
    sizes: d.variants.length ? [...new Set(d.variants.map((v) => v.size || ''))] : sizes.length ? sizes : ['40'],
    defaultSize: sizes.includes(d.defaultSize) ? d.defaultSize : sizes[0] ?? '40',
  };

  return (
    <form onSubmit={save} className="min-h-screen bg-surface-bg pb-28 lg:pb-10">
      <header className="sticky top-0 z-20 border-b border-border-subtle bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
          <button type="button" onClick={back} className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-container cursor-pointer" aria-label="Volver a productos">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-lg font-extrabold">{d.isNew ? 'Nuevo producto' : d.name || 'Editar producto'}</h1>
            {dirty && <p className="text-xs text-secondary">Cambios sin guardar</p>}
          </div>
          <div className="hidden lg:block">
            <button className={btnPrimary} disabled={saving || uploading > 0 || (!dirty && !d.isNew)}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} {d.isNew ? 'Crear producto' : 'Guardar cambios'}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <div className="flex flex-col gap-5">
          {/* Fotos */}
          <Section title="Fotos" hint="La primera es la principal y la segunda aparece al pasar el mouse. Cada foto se convierte a WebP, se reduce a 1200 px y se nombra con el producto para los buscadores.">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                onFiles(e.dataTransfer.files);
              }}
              className={`grid grid-cols-3 gap-2.5 rounded-2xl transition sm:grid-cols-4 ${dragOver ? 'bg-primary-fixed/40 ring-2 ring-primary-container' : ''}`}
            >
              {d.images.map((url, i) => (
                <div key={url + i} className="group relative aspect-square overflow-hidden rounded-xl bg-surface-container">
                  <img src={url} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                  {i === 0 && (
                    <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded-full bg-on-surface px-2 py-0.5 text-[11px] font-bold text-white">
                      <Star className="h-3 w-3 fill-current" /> Principal
                    </span>
                  )}
                  <div className="absolute inset-x-1.5 bottom-1.5 flex items-center gap-1">
                    <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="grid h-8 w-8 place-items-center rounded-lg bg-white/95 shadow disabled:opacity-30 cursor-pointer" aria-label="Mover a la izquierda">
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => move(i, i + 1)} disabled={i === d.images.length - 1} className="grid h-8 w-8 place-items-center rounded-lg bg-white/95 shadow disabled:opacity-30 cursor-pointer" aria-label="Mover a la derecha">
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => set('images', d.images.filter((_, j) => j !== i))}
                      className="ml-auto grid h-8 w-8 place-items-center rounded-lg bg-white/95 text-primary shadow cursor-pointer"
                      aria-label="Quitar foto"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              {Array.from({ length: uploading }).map((_, i) => (
                <div key={`up${i}`} className="grid aspect-square place-items-center rounded-xl bg-surface-container">
                  <Loader2 className="h-6 w-6 animate-spin text-secondary" />
                </div>
              ))}
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border-subtle text-center text-[13px] font-semibold text-secondary transition hover:border-primary-container hover:text-primary-container">
                <ImagePlus className="h-6 w-6" />
                <span className="px-2">Subir fotos<span className="hidden font-normal lg:block">o arrástralas aquí</span></span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  multiple
                  className="sr-only"
                  disabled={uploading > 0}
                  onChange={(e) => {
                    onFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
            {showUrl ? (
              <div className="mt-3 flex gap-2">
                <input className={input} placeholder="https://img.linnk.pro/..." value={urlInput} onChange={(e) => setUrlInput(e.target.value)} autoFocus />
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => {
                    const u = urlInput.trim();
                    if (/^https?:\/\//i.test(u)) {
                      set('images', [...d.images, u]);
                      setUrlInput('');
                      setShowUrl(false);
                    } else toast('Pega una dirección que empiece por https://', 'error');
                  }}
                >
                  Agregar
                </button>
                <button type="button" onClick={() => setShowUrl(false)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-surface-container cursor-pointer" aria-label="Cancelar">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setShowUrl(true)} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-secondary hover:text-on-surface cursor-pointer">
                <Link2 className="h-4 w-4" /> Usar una dirección de imagen
              </button>
            )}
          </Section>

          {/* Datos */}
          <Section title="Información">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={label} htmlFor="f-name">Nombre</label>
                <input id="f-name" className={input} value={d.name} onChange={(e) => set('name', e.target.value)} placeholder="Nike Dunk Low Panda" />
              </div>
              <div className="sm:col-span-2">
                <label className={label} htmlFor="f-sub">Subtítulo</label>
                <input id="f-sub" className={input} placeholder="Línea Hombre, edición 1.1" value={d.subtitle} onChange={(e) => set('subtitle', e.target.value)} />
              </div>
              <div>
                <label className={label} htmlFor="f-brandkey">Marca</label>
                <select
                  id="f-brandkey"
                  className={input}
                  value={d.brandKey}
                  onChange={(e) => {
                    const key = e.target.value as BrandKey;
                    const name = BRAND_OPTIONS.find((b) => b.key === key)?.name ?? d.brand;
                    setD((prev) => ({ ...prev, brandKey: key, brand: name }));
                  }}
                >
                  {BRAND_OPTIONS.map((b) => (
                    <option key={b.key} value={b.key}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="f-brand">Marca como se muestra</label>
                <input id="f-brand" className={input} value={d.brand} onChange={(e) => set('brand', e.target.value)} />
              </div>
              <div>
                <label className={label} htmlFor="f-gender">Para</label>
                <select id="f-gender" className={input} value={d.gender} onChange={(e) => setGender(e.target.value as Product['gender'])}>
                  {GENDERS.map((g) => <option key={g}>{g}</option>)}
                </select>
              </div>
              <div>
                <label className={label} htmlFor="f-tier">Línea</label>
                <select id="f-tier" className={input} value={d.qualityTier} onChange={(e) => set('qualityTier', e.target.value as Product['qualityTier'])}>
                  {TIERS.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <span className={label}>Aparece en</span>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_OPTIONS.map((c) => {
                    const on = d.categories.includes(c.key);
                    return (
                      <button
                        type="button"
                        key={c.key}
                        aria-pressed={on}
                        onClick={() => toggleCategory(c.key)}
                        className={`h-9 rounded-full border px-3.5 text-[13px] font-semibold transition cursor-pointer ${
                          on ? 'border-primary-container bg-primary-container text-white' : 'border-border-subtle bg-white hover:bg-surface-container-low'
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Section>

          {/* Precio */}
          {d.variants.length > 0 && (
            <VariantsSection variants={d.variants} onChange={(v) => set('variants', v)} />
          )}

          <Section title={d.variants.length ? 'Etiquetas' : 'Precio'}>
            <div className="grid gap-4 sm:grid-cols-2">
              {!d.variants.length && (
                <>
              <div>
                <label className={label} htmlFor="f-price">Precio de venta</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary">$</span>
                  <input id="f-price" inputMode="numeric" className={`${input} pl-7 tabular-nums`} value={d.price} onChange={(e) => set('price', e.target.value.replace(/[^\d]/g, ''))} placeholder="250000" />
                </div>
                {price > 0 && <p className="mt-1.5 text-xs text-secondary">{formatCOP(price)}</p>}
              </div>
              <div>
                <label className={label} htmlFor="f-orig">Precio antes, si está en oferta</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-secondary">$</span>
                  <input id="f-orig" inputMode="numeric" className={`${input} pl-7 tabular-nums`} value={d.originalPrice} onChange={(e) => set('originalPrice', e.target.value.replace(/[^\d]/g, ''))} />
                </div>
                {discount > 0 ? (
                  <p className="mt-1.5 text-xs font-semibold text-badge-shipping">Se mostrará -{discount}%</p>
                ) : original > 0 ? (
                  <p className="mt-1.5 text-xs text-primary">Debe ser mayor que el precio de venta</p>
                ) : null}
              </div>
                </>
              )}
              <div>
                <label className={label} htmlFor="f-badge">Etiqueta en la foto</label>
                <input id="f-badge" className={input} placeholder="Nuevo, Últimos pares…" value={d.badge} onChange={(e) => set('badge', e.target.value)} />
              </div>
              <div>
                <label className={label} htmlFor="f-avail">Disponibilidad</label>
                <select id="f-avail" className={input} value={d.availabilityTag} onChange={(e) => set('availabilityTag', e.target.value)}>
                  <option value="">Sin indicar</option>
                  {AVAIL.map((a) => <option key={a}>{a}</option>)}
                </select>
              </div>
            </div>
          </Section>

          {/* Tallas y descripción */}
          <Section title={d.variants.length ? 'Descripción' : 'Tallas y descripción'}>
            <div className="grid gap-4 sm:grid-cols-2">
              {d.variants.length ? null : (
              <div className="sm:col-span-2">
                <span className={label}>Tallas disponibles</span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['dama', 'Dama 35–40'],
                      ['caballero', 'Caballero 40–44'],
                      ['unisex', 'Todas 35–44'],
                    ] as const
                  ).map(([k, txt]) => {
                    const on = sortSizes(sizes).join(',') === TALLAS_LINEA[k].join(',');
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setSizes(TALLAS_LINEA[k])}
                        aria-pressed={on}
                        className={`h-9 rounded-full border px-3.5 text-[13px] font-bold cursor-pointer transition-colors ${
                          on ? 'border-primary-container bg-primary-container text-white' : 'border-border-subtle bg-white hover:border-on-surface/40'
                        }`}
                      >
                        {txt}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Toca cada talla para agregarla o quitarla">
                  {TALLAS_LINEA.unisex.map((sz) => {
                    const on = sizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => toggleSize(sz)}
                        aria-pressed={on}
                        className={`h-10 w-11 rounded-lg border-2 text-sm font-bold tabular-nums cursor-pointer transition-colors ${
                          on ? 'border-on-surface bg-surface-container text-on-surface' : 'border-dashed border-border-subtle bg-white text-secondary hover:border-on-surface/40'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-xs text-secondary">Toca cada número para agregarlo o quitarlo.</p>
                <details className="mt-2 text-xs">
                  <summary className="cursor-pointer text-secondary">Otras tallas (ropa: S, M, L…) — escribirlas a mano</summary>
                  <input
                    id="f-sizes"
                    className={`${input} mt-2`}
                    value={d.sizes}
                    onChange={(e) => set('sizes', e.target.value)}
                    aria-label="Tallas separadas por coma"
                  />
                </details>
                {sizes.length > 0 && <p className={`${label} mt-3`}>Talla que sale seleccionada</p>}
                {sizes.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Talla seleccionada por defecto">
                    {sizes.map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => set('defaultSize', s)}
                        aria-pressed={d.defaultSize === s}
                        className={`h-8 min-w-10 rounded-lg border px-2 text-[13px] font-semibold tabular-nums cursor-pointer ${
                          d.defaultSize === s ? 'border-on-surface bg-on-surface text-white' : 'border-border-subtle bg-white'
                        }`}
                      >
                        {s}
                      </button>
                    ))}

                  </div>
                )}
                {sizes.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      set(
                        'variants',
                        sizes.map((sz) => ({ size: sz, price: price || 0, originalPrice: original > price ? original : undefined, stock: null, available: true }))
                      )
                    }
                    className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary-container hover:underline cursor-pointer"
                  >
                    <Plus className="h-4 w-4" /> Manejar precio y stock por talla
                  </button>
                )}
              </div>
              )}
              <div>
                <label className={label} htmlFor="f-colors">Colores</label>
                <input id="f-colors" className={input} placeholder="Blanco, Negro" value={d.colorway} onChange={(e) => set('colorway', e.target.value)} />
              </div>
              <div>
                <label className={label} htmlFor="f-tags">Etiquetas de estilo</label>
                <input id="f-tags" className={input} placeholder="Retro, Drop limitado" value={d.styleTags} onChange={(e) => set('styleTags', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className={label} htmlFor="f-desc">Descripción</label>
                <textarea id="f-desc" className={`${input} h-auto min-h-28 py-3 leading-relaxed`} value={d.description} onChange={(e) => set('description', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className={label} htmlFor="f-hl">Puntos destacados, uno por línea</label>
                <textarea id="f-hl" className={`${input} h-auto min-h-24 py-3 leading-relaxed`} value={d.highlights} onChange={(e) => set('highlights', e.target.value)} />
              </div>
              <div>
                <label className={label} htmlFor="f-sku">SKU</label>
                <input id="f-sku" className={input} placeholder="Se genera solo" value={d.sku} onChange={(e) => set('sku', e.target.value)} />
              </div>
              <div>
                <label className={label} htmlFor="f-orden">Posición en la tienda</label>
                <input id="f-orden" type="number" inputMode="numeric" className={input} value={d.orden} onChange={(e) => set('orden', e.target.value)} />
                <p className="mt-1.5 text-xs text-secondary">Los números más bajos salen primero.</p>
              </div>
            </div>
          </Section>
        </div>

        {/* Columna lateral: vista previa y visibilidad */}
        <aside className="flex flex-col gap-5 lg:sticky lg:top-24">
          <section className={`${card} p-5`}>
            <h2 className="font-display text-base font-bold">Así se verá en la tienda</h2>
            <div className="pointer-events-none mx-auto mt-4 max-w-[260px] select-none" aria-hidden="true">
              <ProductCard product={preview} isWishlisted={false} onToggleWishlist={() => {}} onAddToCart={() => {}} onOpenDetail={() => {}} />
            </div>
          </section>

          <section className={`${card} divide-y divide-border-subtle`}>
            {([
              ['activo', 'Visible en la tienda', 'Si lo apagas, nadie lo ve pero no se borra'],
              ['isNewArrival', 'Nuevo ingreso', 'Sale en la sección de novedades'],
              ['isFlashDeal', 'Oferta flash', 'Sale en la sección de ofertas'],
              ['freeShipping', 'Envío gratis', 'Muestra la etiqueta de envío gratis'],
            ] as const).map(([key, text, hint]) => (
              <label key={key} className="flex cursor-pointer items-center gap-3 p-4">
                <span className="flex-1">
                  <span className="block text-sm font-semibold">{text}</span>
                  <span className="block text-xs text-secondary">{hint}</span>
                </span>
                <Switch checked={d[key]} onChange={(v) => set(key, v)} label={text} />
              </label>
            ))}
          </section>

          {!d.isNew && (
            <button type="button" onClick={remove} className="inline-flex h-10 items-center justify-center gap-2 rounded-full text-sm font-semibold text-primary hover:bg-primary-fixed/50 cursor-pointer">
              <Trash2 className="h-4 w-4" /> Eliminar producto
            </button>
          )}
        </aside>
      </div>

      {/* Barra fija de guardar en celular */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-white/95 p-3 backdrop-blur lg:hidden" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        <button className={`${btnPrimary} h-12 w-full text-[15px]`} disabled={saving || uploading > 0 || (!dirty && !d.isNew)}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} {d.isNew ? 'Crear producto' : dirty ? 'Guardar cambios' : 'Sin cambios'}
        </button>
      </div>
    </form>
  );
}

// ---------- Tallas con precio y stock propios ----------
function VariantsSection({ variants, onChange }: { variants: ProductVariant[]; onChange: (v: ProductVariant[]) => void }) {
  const hasColor = variants.some((v) => v.color);
  const upd = (i: number, patch: Partial<ProductVariant>) => onChange(variants.map((v, j) => (j === i ? { ...v, ...patch } : v)));
  const digits = (s: string) => Number(s.replace(/[^\d]/g, '')) || 0;
  const agotadas = variants.filter((v) => !v.available).length;
  const cell = 'h-10 w-full rounded-lg border border-border-subtle bg-white px-2.5 text-sm tabular-nums outline-none focus:border-on-surface';

  return (
    <Section
      title="Tallas, precio y stock"
      hint={`${variants.length} ${variants.length === 1 ? 'variante' : 'variantes'}${agotadas ? `, ${agotadas} agotadas` : ''}. Deja el stock vacío si no lo controlas.`}
    >
      <div className="-mx-5 overflow-x-auto px-5">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="text-left text-[12px] text-secondary">
              <th className="pb-2 pr-2 font-semibold">Talla</th>
              {hasColor && <th className="pb-2 pr-2 font-semibold">Color</th>}
              <th className="pb-2 pr-2 font-semibold">Precio</th>
              <th className="pb-2 pr-2 font-semibold">Precio antes</th>
              <th className="pb-2 pr-2 font-semibold">Stock</th>
              <th className="pb-2 pr-2 font-semibold">Disponible</th>
              <th className="pb-2"><span className="sr-only">Quitar</span></th>
            </tr>
          </thead>
          <tbody>
            {variants.map((v, i) => (
              <tr key={i} className={v.available ? '' : 'opacity-60'}>
                <td className="py-1 pr-2 w-20">
                  <input aria-label="Talla" className={cell} value={v.size ?? ''} onChange={(e) => upd(i, { size: e.target.value })} />
                </td>
                {hasColor && (
                  <td className="py-1 pr-2">
                    <input aria-label="Color" className={cell} value={v.color ?? ''} onChange={(e) => upd(i, { color: e.target.value || undefined })} />
                  </td>
                )}
                <td className="py-1 pr-2">
                  <input aria-label={`Precio talla ${v.size}`} inputMode="numeric" className={cell} value={v.price || ''} onChange={(e) => upd(i, { price: digits(e.target.value) })} />
                </td>
                <td className="py-1 pr-2">
                  <input
                    aria-label={`Precio antes talla ${v.size}`}
                    inputMode="numeric"
                    className={`${cell} ${v.originalPrice && v.originalPrice <= v.price ? 'border-primary' : ''}`}
                    value={v.originalPrice || ''}
                    onChange={(e) => upd(i, { originalPrice: digits(e.target.value) || undefined })}
                  />
                </td>
                <td className="py-1 pr-2 w-24">
                  <input
                    aria-label={`Stock talla ${v.size}`}
                    inputMode="numeric"
                    placeholder="Sin control"
                    className={cell}
                    value={v.stock ?? ''}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^\d]/g, '');
                      const stock = raw === '' ? null : Number(raw);
                      upd(i, { stock, available: stock === null ? v.available : stock > 0 });
                    }}
                  />
                </td>
                <td className="py-1 pr-2 w-24">
                  <Switch checked={v.available} onChange={(val) => upd(i, { available: val })} label={`Talla ${v.size} disponible`} />
                </td>
                <td className="py-1 w-10">
                  <button type="button" onClick={() => onChange(variants.filter((_, j) => j !== i))} className="grid h-9 w-9 place-items-center rounded-full text-secondary hover:bg-surface-container hover:text-primary cursor-pointer" aria-label={`Quitar talla ${v.size}`}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        onClick={() => {
          const last = variants[variants.length - 1];
          onChange([...variants, { size: '', price: last?.price ?? 0, originalPrice: last?.originalPrice, stock: null, available: true }]);
        }}
        className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary-container hover:underline cursor-pointer"
      >
        <Plus className="h-4 w-4" /> Agregar talla
      </button>
    </Section>
  );
}
