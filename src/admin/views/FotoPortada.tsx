import React, { useEffect, useRef, useState } from 'react';
import { ImageUp, Loader2, RotateCcw } from 'lucide-react';
import { HERO_DESKTOP_IMAGE } from '../../data/catalog';
import { adminApi, subirImagenes } from '../api';
import { btnGhost, btnPrimary, card, useConfirm, useToast } from '../ui';

/** Foto grande del inicio de la tienda: se cambia aquí y se ve de inmediato en la tienda */
export function FotoPortada() {
  const [actual, setActual] = useState<string | null | undefined>(undefined); // undefined = cargando
  const [subiendo, setSubiendo] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const confirm = useConfirm();

  useEffect(() => {
    adminApi
      .ajustes()
      .then((a) => setActual(a.heroImagen || null))
      .catch(() => setActual(null));
  }, []);

  const elegir = async (files: FileList | null) => {
    if (!files?.length) return;
    setSubiendo(true);
    try {
      const { urls } = await subirImagenes([files[0]], { nombre: 'store champions portada tenis colombia' });
      if (!urls[0]) throw new Error('No se pudo subir la foto');
      const r = await adminApi.guardarAjustes({ heroImagen: urls[0] });
      setActual(r.heroImagen || null);
      toast('Foto principal cambiada: ya se ve en la tienda');
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setSubiendo(false);
      if (input.current) input.current.value = '';
    }
  };

  const restaurar = async () => {
    const ok = await confirm({
      title: '¿Volver a la foto original?',
      body: 'La tienda vuelve a mostrar la foto de los Golden Goose que venía con la página.',
      confirm: 'Usar la original',
    });
    if (!ok) return;
    setSubiendo(true);
    try {
      await adminApi.guardarAjustes({ heroImagen: null });
      setActual(null);
      toast('La tienda volvió a la foto original');
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setSubiendo(false);
    }
  };

  const foto = actual || HERO_DESKTOP_IMAGE;
  return (
    <section className={`${card} flex flex-col gap-4 p-4 sm:flex-row sm:items-center lg:p-5`}>
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-surface-container sm:w-56">
        {actual !== undefined && <img src={foto} alt="Foto principal actual de la tienda" className="h-full w-full object-cover" />}
        {subiendo && (
          <span className="absolute inset-0 grid place-items-center bg-white/70">
            <Loader2 className="h-6 w-6 animate-spin" />
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div>
          <h2 className="font-display text-lg font-bold">Foto principal de la tienda</h2>
          <p className="text-[13px] text-secondary">
            Es la foto grande del inicio, en computador y celular. Usa una foto horizontal con el producto en el centro; en
            computador se muestra a la derecha del título.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => elegir(e.target.files)} />
          <button type="button" disabled={subiendo} onClick={() => input.current?.click()} className={btnPrimary}>
            <ImageUp className="h-4 w-4" /> Cambiar foto
          </button>
          {actual && (
            <button type="button" disabled={subiendo} onClick={restaurar} className={btnGhost}>
              <RotateCcw className="h-4 w-4" /> Usar la original
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
