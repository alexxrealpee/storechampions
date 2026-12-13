import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { buildWhatsAppUrl, WHATSAPP_VENTAS } from '../utils/format';

const VIDEO = '/assets/video/store-champions-cliente.mp4';
const POSTER = '/assets/video/store-champions-cliente.webp';

/**
 * Video vertical de la portada. Para no hacer más lenta la página:
 * se descarga y empieza (sin sonido) solo cuando la sección aparece en pantalla, y se pausa al salir.
 */
export function VideoSection({ onVerCatalogo }: { onVerCatalogo: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [mute, setMute] = useState(true);
  const [pausado, setPausado] = useState(true);
  const pausaManual = useRef(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!v.getAttribute('src')) v.src = VIDEO; // se descarga recién aquí
          if (!pausaManual.current) void v.play().catch(() => undefined);
        } else {
          v.pause();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const alternarSonido = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMute(v.muted);
    if (!v.muted) {
      pausaManual.current = false;
      void v.play().catch(() => undefined);
    }
  };
  const alternarPausa = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      pausaManual.current = false;
      void v.play().catch(() => undefined);
    } else {
      pausaManual.current = true;
      v.pause();
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-8 w-full">
      <div className="rounded-2xl bg-on-surface text-white overflow-hidden flex flex-col md:flex-row md:items-stretch">
        <div className="relative mx-auto mt-5 w-[72%] max-w-[300px] overflow-hidden rounded-xl md:m-0 md:w-[360px] md:max-w-none md:rounded-none shrink-0 aspect-[9/15.3] bg-black">
          <video
            ref={ref}
            poster={POSTER}
            muted
            loop
            playsInline
            preload="none"
            onPlay={() => setPausado(false)}
            onPause={() => setPausado(true)}
            onClick={alternarPausa}
            className="absolute inset-0 h-full w-full object-cover cursor-pointer"
            aria-label="Video de un cliente de Store Champions mostrando su compra"
          />
          <div className="absolute bottom-2.5 right-2.5 flex gap-1.5">
            <button
              type="button"
              onClick={alternarPausa}
              aria-label={pausado ? 'Reproducir video' : 'Pausar video'}
              className="w-10 h-10 rounded-full bg-black/55 backdrop-blur grid place-items-center hover:bg-black/75 cursor-pointer"
            >
              {pausado ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={alternarSonido}
              aria-label={mute ? 'Activar sonido' : 'Silenciar'}
              className="h-10 rounded-full bg-black/55 backdrop-blur px-3 flex items-center gap-1.5 text-[12px] sm:text-[13px] font-bold hover:bg-black/75 cursor-pointer"
            >
              {mute ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              {mute ? 'Activar sonido' : 'Sonido'}
            </button>
          </div>
        </div>
        <div className="flex flex-col justify-center gap-4 p-6 md:p-10">
          <h3 className="font-display text-2xl md:text-4xl font-extrabold uppercase tracking-tight leading-[1.05]">
            Campeones que ya
            <br />
            tienen sus pares
          </h3>
          <p className="text-white/75 text-sm md:text-base max-w-md">
            Así llegan los pedidos de Store Champions: empacados, revisados y con envío gratis a toda Colombia. Mira el
            video con sonido y escoge los tuyos.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onVerCatalogo}
              className="h-12 px-6 rounded-full bg-primary-container text-white font-bold hover:brightness-110 cursor-pointer"
            >
              Ver catálogo
            </button>
            <a
              href={buildWhatsAppUrl('Hola Store Champions, vi el video en la página y quiero comprar unos tenis.', WHATSAPP_VENTAS)}
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 px-6 rounded-full border border-white/30 text-white font-bold flex items-center hover:bg-white/10"
            >
              Escribir por WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
