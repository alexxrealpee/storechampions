import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, GripVertical, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { adminApi, subirImagenes } from '../api';
import { btnPrimary, card, useConfirm, useToast } from '../ui';

/** Capturas de reseñas de clientes: salen en "Lo que dicen nuestros clientes" del inicio, en este orden */
export function ResenasPanel() {
  const [fotos, setFotos] = useState<string[] | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const confirm = useConfirm();

  useEffect(() => {
    adminApi
      .ajustes()
      .then((a) => setFotos(a.resenas ?? []))
      .catch(() => setFotos([]));
  }, []);

  const guardar = async (lista: string[], aviso: string) => {
    setOcupado(true);
    try {
      const r = await adminApi.guardarAjustes({ resenas: lista });
      setFotos(r.resenas ?? []);
      toast(aviso);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setOcupado(false);
    }
  };

  const subir = async (files: FileList | null) => {
    if (!files?.length || !fotos) return;
    const lista = Array.from(files).slice(0, 60 - fotos.length);
    if (!lista.length) return toast('Ya tienes 60 reseñas: elimina alguna para subir más', 'error');
    setOcupado(true);
    try {
      // El servidor recibe hasta 10 fotos por envío: se suben por tandas
      const urls: string[] = [];
      for (let k = 0; k < lista.length; k += 10) {
        const r = await subirImagenes(lista.slice(k, k + 10), { nombre: 'resena cliente store champions', desde: fotos.length + k });
        urls.push(...r.urls);
      }
      if (!urls.length) throw new Error('No se pudieron subir las fotos');
      await guardar([...urls, ...fotos], urls.length === 1 ? 'Reseña agregada: ya se ve en la tienda' : `${urls.length} reseñas agregadas: ya se ven en la tienda`);
    } catch (e) {
      toast((e as Error).message, 'error');
      setOcupado(false);
    } finally {
      if (input.current) input.current.value = '';
    }
  };

  const mover = (i: number, dir: number) => {
    if (!fotos) return;
    const j = i + dir;
    if (j < 0 || j >= fotos.length) return;
    const lista = [...fotos];
    [lista[i], lista[j]] = [lista[j], lista[i]];
    void guardar(lista, 'Orden de reseñas guardado');
  };

  // ---------- Arrastrar para cambiar la posición (mouse sostenido, o el dedo sobre el ícono ⠿) ----------
  const [orden, setOrden] = useState<string[] | null>(null); // orden provisional mientras se arrastra
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const ordenRef = useRef<string[] | null>(null);
  const drag = useRef<{ url: string; x: number; y: number; empezo: boolean; id: number } | null>(null);
  const fotosRef = useRef(fotos);
  fotosRef.current = fotos;
  const ponerOrden = (o: string[] | null) => {
    ordenRef.current = o;
    setOrden(o);
  };
  const empezar = (url: string) => {
    if (!drag.current) return;
    drag.current.empezo = true;
    ponerOrden([...(fotosRef.current ?? [])]);
    setArrastrando(url);
    document.body.style.userSelect = 'none';
  };
  const alMover = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    if (!d.empezo) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      empezar(d.url);
    }
    e.preventDefault();
    if (e.clientY < 90) window.scrollBy(0, -14);
    else if (e.clientY > window.innerHeight - 130) window.scrollBy(0, 14);
    const sobre = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-resena]')?.dataset.resena;
    const o = ordenRef.current;
    if (!sobre || !o || sobre === d.url) return;
    const de = o.indexOf(d.url);
    const a = o.indexOf(sobre);
    if (de < 0 || a < 0) return;
    const nuevo = [...o];
    nuevo.splice(de, 1);
    nuevo.splice(a, 0, d.url);
    ponerOrden(nuevo);
  };
  const noDesplazar = (e: TouchEvent) => {
    if (drag.current?.empezo) e.preventDefault();
  };
  const quitar = () => {
    window.removeEventListener('pointermove', alMover);
    window.removeEventListener('pointerup', alSoltar);
    window.removeEventListener('pointercancel', alSoltar);
    window.removeEventListener('touchmove', noDesplazar);
    document.body.style.userSelect = '';
  };
  const alSoltar = () => {
    quitar();
    const d = drag.current;
    drag.current = null;
    setArrastrando(null);
    const o = ordenRef.current;
    ponerOrden(null);
    if (!d?.empezo || !o || o.join('|') === (fotosRef.current ?? []).join('|')) return;
    setFotos(o); // se ve al instante; luego se guarda
    void guardar(o, 'Posición de reseñas guardada: así se ven en la tienda');
  };
  useEffect(() => quitar, []);
  /** inmediato = desde el ícono ⠿ (sirve con el dedo); con el mouse, sostener y mover la foto */
  const alPresionar = (e: React.PointerEvent, url: string, inmediato = false) => {
    if (ocupado || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (!inmediato && e.pointerType !== 'mouse') return;
    e.preventDefault();
    drag.current = { url, x: e.clientX, y: e.clientY, empezo: false, id: e.pointerId };
    if (inmediato) empezar(url);
    window.addEventListener('pointermove', alMover, { passive: false });
    window.addEventListener('pointerup', alSoltar);
    window.addEventListener('pointercancel', alSoltar);
    window.addEventListener('touchmove', noDesplazar, { passive: false });
  };

  const eliminar = async (i: number) => {
    if (!fotos) return;
    const ok = await confirm({
      title: '¿Eliminar esta reseña?',
      body: 'Deja de mostrarse en la tienda. Si la necesitas otra vez, tendrás que subirla de nuevo.',
      confirm: 'Eliminar reseña',
      danger: true,
    });
    if (!ok) return;
    void guardar(fotos.filter((_, k) => k !== i), 'Reseña eliminada');
  };

  return (
    <section className={`${card} flex flex-col gap-4 p-4 lg:p-5`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold">Reseñas de clientes</h2>
          <p className="text-[13px] text-secondary">
            Sube capturas de pantalla de mensajes de clientes (WhatsApp, Instagram…). Salen en{' '}
            <strong>"Lo que dicen nuestros clientes"</strong> del inicio, en este orden. Si no hay ninguna, la sección no se muestra.
          </p>
        </div>
        <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(e) => subir(e.target.files)} />
        <button type="button" disabled={ocupado || !fotos} onClick={() => input.current?.click()} className={`${btnPrimary} shrink-0`}>
          {ocupado ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />} Subir capturas
        </button>
      </div>

      {fotos === null ? (
        <p className="text-sm text-secondary">Cargando…</p>
      ) : fotos.length === 0 ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="rounded-xl border-2 border-dashed border-black/15 p-8 text-center text-sm text-secondary hover:border-primary-container hover:text-primary-container cursor-pointer"
        >
          Todavía no hay reseñas. Toca aquí para subir las primeras capturas (puedes elegir varias a la vez).
        </button>
      ) : (
        <>
        <p className="-mt-1 text-[12px] text-secondary">
          Para cambiar la posición, mantén presionada una captura y arrástrala (en celular, desde el ícono ⠿), o usa las flechas.
        </p>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {(orden ?? fotos).map((url, i) => (
            <li key={url} data-resena={url} className={`flex flex-col gap-1.5 transition-opacity ${arrastrando === url ? 'opacity-60' : ''}`}>
              <div
                onPointerDown={(e) => alPresionar(e, url)}
                className={`relative aspect-[9/16] overflow-hidden rounded-xl border bg-surface-container select-none sm:cursor-grab active:cursor-grabbing ${
                  arrastrando === url ? 'border-primary-container ring-2 ring-primary-container' : 'border-black/10'
                }`}
              >
                <img src={url} alt={`Reseña ${i + 1}`} loading="lazy" draggable={false} className="pointer-events-none h-full w-full object-cover object-top" />
                <span className="absolute left-1.5 top-1.5 rounded-full bg-on-surface px-2 py-0.5 text-[11px] font-extrabold text-white tabular-nums">{i + 1}</span>
                <span
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    alPresionar(e, url, true);
                  }}
                  aria-label={`Arrastrar reseña ${i + 1} para cambiar su posición`}
                  className="absolute right-1.5 top-1.5 grid h-9 w-9 touch-none place-items-center rounded-full bg-white/95 text-on-surface shadow ring-1 ring-black/10 cursor-grab"
                >
                  <GripVertical className="h-5 w-5" />
                </span>
              </div>
              <div className="flex items-center justify-between gap-1">
                <button type="button" disabled={ocupado || i === 0} onClick={() => mover(i, -1)} aria-label="Mover antes" className="grid h-8 w-8 place-items-center rounded-full border border-black/15 disabled:opacity-30 cursor-pointer">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button type="button" disabled={ocupado} onClick={() => eliminar(i)} aria-label={`Eliminar reseña ${i + 1}`} className="grid h-8 w-8 place-items-center rounded-full border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-30 cursor-pointer">
                  <Trash2 className="h-4 w-4" />
                </button>
                <button type="button" disabled={ocupado || i === fotos.length - 1} onClick={() => mover(i, 1)} aria-label="Mover después" className="grid h-8 w-8 place-items-center rounded-full border border-black/15 disabled:opacity-30 cursor-pointer">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
        </>
      )}
    </section>
  );
}
