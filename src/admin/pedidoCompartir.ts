// Compartir un pedido por WhatsApp: como texto o como imagen lista para imprimir.
import { formatCOP } from '../utils/format';
import { ORDER_STEPS } from '../account/AccountPanel';
import type { AdminPedido } from './api';

type Extra = Map<string, { image: string; brand: string; sku?: string; name: string }>;

const fecha = (v?: string) => {
  if (!v) return '';
  const d = new Date(v);
  return Number.isNaN(d.getTime())
    ? v
    : d.toLocaleString('es-CO', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};
const plata = (n: number) => formatCOP(n).replace(' COP', '');
const fechaLarga = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });

/** Líneas de dinero del pedido (envío, recargos, abono…) en el orden en que se muestran */
function lineasDinero(p: AdminPedido): [string, string][] {
  const l: [string, string][] = [];
  l.push(['Subtotal', plata(p.subtotal ?? p.items.reduce((n, i) => n + i.unitPrice * i.quantity, 0))]);
  l.push(['Envío', p.shippingCost ? plata(p.shippingCost) : 'Gratis']);
  if (p.codFee) l.push(['Pago contra entrega', plata(p.codFee)]);
  if (p.boldFee) l.push(['Pago con Bold', plata(p.boldFee)]);
  return l;
}

// ---------- Texto ----------
export function pedidoTexto(p: AdminPedido, extra: Extra): string {
  const nombre = p.customerName || p.cliente.nombre;
  const t: string[] = [];
  t.push(`*STORE CHAMPIONS · Pedido ${p.id}*`);
  t.push(`Fecha: ${fecha(p.creadoEn || p.createdAt)}`);
  t.push(`Estado: ${ORDER_STEPS[p.statusStep ?? 0]}`);
  t.push('');
  t.push('*Cliente*');
  t.push(`Nombre: ${nombre}`);
  if (p.document) t.push(`Cédula: ${p.document}`);
  if (p.phone || p.cliente.telefono) t.push(`Teléfono: ${p.phone || p.cliente.telefono}`);
  t.push(`Dirección: ${p.address}`);
  t.push(`Ciudad: ${p.city}`);
  t.push('');
  t.push('*Productos*');
  for (const i of p.items) {
    const marca = i.brand || extra.get(i.productId)?.brand;
    t.push(`• ${i.quantity}× ${i.name}${marca ? ` (${marca})` : ''}`);
    t.push(`   Talla ${i.size}${i.color ? ` · ${i.color}` : ''} · ${plata(i.unitPrice * i.quantity)}`);
  }
  t.push('');
  for (const [k, v] of lineasDinero(p)) t.push(`${k}: ${v}`);
  t.push(`*Total: ${plata(p.total)}*`);
  t.push('');
  t.push(`Pago: ${p.paymentMethod}${p.paidTo ? ` · ${p.paidTo}` : ''}`);
  if (p.paymentMethod === 'Separado') {
    t.push(`Abono pagado: ${plata(p.deposit ?? 0)}`);
    t.push(`Saldo pendiente: ${plata(p.balance ?? 0)}${p.reservedUntil ? ` (hasta el ${fechaLarga(p.reservedUntil)})` : ''}`);
  }
  if (p.receiptUrl) t.push(`Comprobante: ${p.receiptUrl}`);
  return t.join('\n');
}

/** Abre WhatsApp con el texto (sin número: se elige el chat) */
export function whatsappTexto(texto: string) {
  window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
}

// ---------- Imagen imprimible ----------
const cargar = (src: string) =>
  new Promise<HTMLImageElement | null>((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = src;
  });
// Las fotos del servidor de imágenes se piden a través de la tienda para poder exportar la imagen
const viaTienda = (url?: string) =>
  !url ? '' : /^https:\/\//.test(url) && !url.startsWith(location.origin) ? `/api/admin/imagen?url=${encodeURIComponent(url)}` : url;

function envolver(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
  const palabras = texto.split(/\s+/);
  const lineas: string[] = [];
  let actual = '';
  for (const w of palabras) {
    const prueba = actual ? `${actual} ${w}` : w;
    if (ctx.measureText(prueba).width > ancho && actual) {
      lineas.push(actual);
      actual = w;
    } else actual = prueba;
  }
  if (actual) lineas.push(actual);
  return lineas;
}

/** Dibuja el pedido como una hoja (1080 px de ancho) y devuelve el PNG */
export async function pedidoImagen(p: AdminPedido, extra: Extra): Promise<Blob> {
  const W = 1080;
  const M = 64; // margen
  const FONT = '"DM Sans", "Segoe UI", Roboto, Arial, sans-serif';
  const nombre = p.customerName || p.cliente.nombre;

  const [logo, ...fotos] = await Promise.all([
    cargar('/store-champions-logo.png'),
    ...p.items.map((i) => cargar(viaTienda(i.image || extra.get(i.productId)?.image))),
  ]);

  // Primero se mide (alto variable según productos y dirección)
  const medir = document.createElement('canvas').getContext('2d')!;
  medir.font = `500 30px ${FONT}`;
  const dirLineas = envolver(medir, `${p.address}, ${p.city}`, W - M * 2 - 220);
  const FILA = 170;
  const H =
    200 + // encabezado
    90 + // código y fecha
    (4 + dirLineas.length) * 48 + 60 + // cliente
    70 + p.items.length * FILA + 30 + // productos
    (lineasDinero(p).length + 1) * 46 + 40 + // totales
    (p.paymentMethod === 'Separado' ? 3 : 1) * 44 + 120; // pago y pie

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Encabezado
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, W, 170);
  if (logo) {
    const h = 96;
    const w = (logo.width / logo.height) * h;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(M - 12, 37, w + 24, h + 0, 16);
    ctx.fill();
    ctx.drawImage(logo, M, 37, w, h);
  }
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'right';
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText('PEDIDO', W - M, 82);
  ctx.font = `600 28px ${FONT}`;
  ctx.fillText(ORDER_STEPS[p.statusStep ?? 0], W - M, 126);
  ctx.textAlign = 'left';

  let y = 240;
  ctx.fillStyle = '#111111';
  ctx.font = `800 46px ${FONT}`;
  ctx.fillText(p.id, M, y);
  ctx.font = `500 26px ${FONT}`;
  ctx.fillStyle = '#6b6b76';
  ctx.fillText(fecha(p.creadoEn || p.createdAt), M, y + 40);
  y += 100;

  // Cliente
  const etiqueta = (t: string, yy: number) => {
    ctx.font = `700 24px ${FONT}`;
    ctx.fillStyle = '#6b6b76';
    ctx.fillText(t.toUpperCase(), M, yy);
  };
  const campo = (k: string, v: string | string[], yy: number) => {
    ctx.font = `500 28px ${FONT}`;
    ctx.fillStyle = '#6b6b76';
    ctx.fillText(k, M, yy);
    ctx.font = `600 30px ${FONT}`;
    ctx.fillStyle = '#111111';
    const vals = Array.isArray(v) ? v : [v];
    vals.forEach((line, n) => ctx.fillText(line, M + 220, yy + n * 40));
    return yy + Math.max(1, vals.length) * 40 + 8;
  };
  etiqueta('Entregar a', y);
  y += 48;
  y = campo('Nombre', nombre, y);
  if (p.document) y = campo('Cédula', p.document, y);
  y = campo('Teléfono', p.phone || p.cliente.telefono || '—', y);
  y = campo('Dirección', dirLineas, y);
  y += 20;

  // Productos
  ctx.strokeStyle = '#e6e6ee';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(W - M, y);
  ctx.stroke();
  y += 50;
  etiqueta('Productos', y);
  y += 26;
  p.items.forEach((i, n) => {
    const top = y;
    const foto = fotos[n];
    const S = 140;
    ctx.fillStyle = '#f1f1f6';
    ctx.beginPath();
    ctx.roundRect(M, top, S, S, 14);
    ctx.fill();
    if (foto) {
      // recorte cuadrado centrado
      const lado = Math.min(foto.width, foto.height);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(M, top, S, S, 14);
      ctx.clip();
      ctx.drawImage(foto, (foto.width - lado) / 2, (foto.height - lado) / 2, lado, lado, M, top, S, S);
      ctx.restore();
    }
    const x = M + S + 28;
    const marca = i.brand || extra.get(i.productId)?.brand;
    ctx.fillStyle = '#6b6b76';
    ctx.font = `700 22px ${FONT}`;
    if (marca) ctx.fillText(marca.toUpperCase(), x, top + 28);
    ctx.fillStyle = '#111111';
    ctx.font = `700 30px ${FONT}`;
    const nombreLineas = envolver(ctx, i.name, W - M - x - 200).slice(0, 2);
    nombreLineas.forEach((l, k) => ctx.fillText(l, x, top + 64 + k * 36));
    // talla destacada
    const ty = top + 64 + nombreLineas.length * 36 + 6;
    const tallaTxt = `TALLA ${i.size}`;
    ctx.font = `800 26px ${FONT}`;
    const tw = ctx.measureText(tallaTxt).width + 28;
    ctx.fillStyle = '#111111';
    ctx.beginPath();
    ctx.roundRect(x, ty - 26, tw, 38, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(tallaTxt, x + 14, ty + 2);
    ctx.fillStyle = '#111111';
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText(`× ${i.quantity}${i.color ? `  ·  ${i.color}` : ''}`, x + tw + 16, ty + 2);
    ctx.textAlign = 'right';
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(plata(i.unitPrice * i.quantity), W - M, top + 64);
    ctx.textAlign = 'left';
    y = top + FILA;
  });

  // Totales
  ctx.beginPath();
  ctx.moveTo(M, y);
  ctx.lineTo(W - M, y);
  ctx.stroke();
  y += 50;
  for (const [k, v] of lineasDinero(p)) {
    ctx.font = `500 28px ${FONT}`;
    ctx.fillStyle = '#6b6b76';
    ctx.fillText(k, M, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#111111';
    ctx.fillText(v, W - M, y);
    ctx.textAlign = 'left';
    y += 46;
  }
  ctx.font = `800 38px ${FONT}`;
  ctx.fillStyle = '#111111';
  ctx.fillText('TOTAL', M, y + 6);
  ctx.textAlign = 'right';
  ctx.fillText(plata(p.total), W - M, y + 6);
  ctx.textAlign = 'left';
  y += 70;

  // Pago
  ctx.font = `600 28px ${FONT}`;
  ctx.fillStyle = '#111111';
  ctx.fillText(`Pago: ${p.paymentMethod}${p.paidTo ? ` · ${p.paidTo}` : ''}`, M, y);
  y += 44;
  if (p.paymentMethod === 'Separado') {
    ctx.fillText(`Abono pagado: ${plata(p.deposit ?? 0)}`, M, y);
    y += 44;
    ctx.fillStyle = '#c8102e';
    ctx.fillText(
      `Saldo pendiente: ${plata(p.balance ?? 0)}${p.reservedUntil ? ` · hasta el ${fechaLarga(p.reservedUntil)}` : ''}`,
      M,
      y
    );
    y += 44;
  }

  // Pie
  ctx.fillStyle = '#6b6b76';
  ctx.font = `500 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('storechampions.com · WhatsApp 321 729 9890', W / 2, H - 36);

  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('No se pudo crear la imagen'))), 'image/png'));
}

/** Comparte la imagen (en celular abre la hoja de compartir con WhatsApp). Devuelve false si no se puede. */
export async function compartirImagen(blob: Blob, nombreArchivo: string, texto: string): Promise<boolean> {
  const file = new File([blob], nombreArchivo, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text: texto });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return true;
    }
  }
  return false;
}

export function descargar(blob: Blob, nombreArchivo: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function imprimir(blob: Blob, titulo: string) {
  const url = URL.createObjectURL(blob);
  const w = window.open('', '_blank');
  if (!w) return false;
  w.document.write(
    `<!doctype html><title>${titulo}</title><style>@page{margin:10mm}body{margin:0;display:flex;justify-content:center}img{width:100%;max-width:180mm}</style><img src="${url}" onload="setTimeout(()=>{print()},200)">`
  );
  w.document.close();
  return true;
}

// ---------- Despacho (mensaje para la transportadora / bodega) ----------
export type TipoDespacho = 'pagamos' | 'contraentrega';

/** Texto de despacho con el formato de siempre (Interrapidísimo, caja detal) */
export function despachoTexto(p: AdminPedido, tipo: TipoDespacho): string {
  const nombre = (p.customerName || p.cliente.nombre || '').trim();
  const tel = p.phone || p.cliente.telefono || '';
  const correo = p.cliente.email || '';
  const l: string[] = [];
  if (tipo === 'pagamos') {
    l.push(nombre.toUpperCase());
    if (p.document) l.push(`CC ${p.document}`);
    if (tel) l.push(tel);
    l.push(p.address);
    l.push(p.city);
    if (correo) l.push(correo);
    l.push('CAJA DETAL');
    l.push('PAGAMOS ENVÍO❌🚨');
    l.push('INTERRAPIDISIMO');
    l.push('INTERRAPIDISIMO');
    return l.join('\n');
  }
  // Contra entrega: la transportadora cobra al cliente en la ciudad de destino
  const cobrar = p.paymentMethod === 'Separado' ? p.balance ?? p.total : p.total;
  l.push(`Nombre: ${nombre}`);
  if (p.document) l.push(`Cédula: ${p.document}`);
  if (tel) l.push(`Teléfono: ${tel}`);
  l.push(`Dirección: ${p.address}`);
  l.push(`Ciudad: ${p.city}`);
  if (correo) l.push(`Correo: ${correo}`);
  l.push('CAJA DETAL');
  l.push('INTERRAPIDISIMO');
  l.push('');
  l.push('🤝💵🚚CONTRA ENTREGA🚚💵🤝');
  l.push('🤝💵🚚CONTRA ENTREGA🚚💵🤝');
  l.push('IMPRIMIR 🖥️🖨️');
  l.push('IMPRIMIR 🖥️🖨️');
  l.push('EMPRESA COBRA EN LA CIUDAD DE DESTINO');
  l.push(`COBRAR: ${cobrar.toLocaleString('es-CO')}`);
  return l.join('\n');
}

/** Foto de cada producto con su talla ("Euro 39") y el nombre del cliente encima, como se envía a bodega */
export async function despachoFotos(p: AdminPedido, extra: Extra): Promise<File[]> {
  const nombre = (p.customerName || p.cliente.nombre || '').trim();
  // Nombre corto: primer nombre + primer apellido ("Carolina del Pilar Navarro Jiménez" → "Carolina Navarro")
  const w = nombre.split(/\s+/).filter((x) => x && !/^(de|del|la|las|los|y)$/i.test(x));
  const corto = w.length >= 4 ? `${w[0]} ${w[w.length - 2]}` : w.slice(0, 2).join(' ');
  const FONT = '"DM Sans", "Segoe UI", Roboto, Arial, sans-serif';
  const archivos: File[] = [];
  for (const [n, i] of p.items.entries()) {
    const foto = await cargar(viaTienda(i.image || extra.get(i.productId)?.image));
    const S = 1080;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f1f1f6';
    ctx.fillRect(0, 0, S, S);
    if (foto) {
      const lado = Math.min(foto.width, foto.height);
      ctx.drawImage(foto, (foto.width - lado) / 2, (foto.height - lado) / 2, lado, lado, 0, 0, S, S);
    } else {
      ctx.fillStyle = '#6b6b76';
      ctx.font = `700 48px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(i.name, S / 2, S / 2);
      ctx.textAlign = 'left';
    }
    // Etiqueta de talla, centrada arriba
    const talla = /^\d/.test(i.size) ? `Euro ${i.size}` : `Talla ${i.size}`;
    ctx.font = `900 92px ${FONT}`;
    const tw = ctx.measureText(talla).width;
    const bx = (S - tw) / 2 - 36;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.roundRect(bx, 70, tw + 72, 130, 22);
    ctx.fill();
    ctx.fillStyle = '#d0101e';
    ctx.fillText(talla, bx + 36, 168);
    // Nombre del cliente (y cantidad o color si aplica)
    const extraTxt = [i.quantity > 1 ? `x${i.quantity}` : '', i.color || ''].filter(Boolean).join(' · ');
    const etiqueta = `${corto}${extraTxt ? ` · ${extraTxt}` : ''}`;
    ctx.font = `700 46px ${FONT}`;
    const ew = ctx.measureText(etiqueta).width;
    const ex = (S - ew) / 2 - 24;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.roundRect(ex, 220, ew + 48, 70, 14);
    ctx.fill();
    ctx.fillStyle = '#111111';
    ctx.fillText(etiqueta, ex + 24, 270);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.9));
    if (blob) archivos.push(new File([blob], `${p.id}-${n + 1}-euro-${i.size}.jpg`, { type: 'image/jpeg' }));
  }
  return archivos;
}

/**
 * Envía fotos + texto por WhatsApp. En celular (y en navegadores que lo permiten) abre "Compartir" con todo junto.
 * Si no se puede, copia el texto, descarga las fotos y abre WhatsApp Web. Devuelve 'compartido' | 'manual'.
 */
export async function enviarDespacho(archivos: File[], texto: string): Promise<'compartido' | 'manual'> {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && archivos.length && nav.canShare?.({ files: archivos, text: texto })) {
    try {
      await nav.share({ files: archivos, text: texto });
      return 'compartido';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'compartido';
    }
  }
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    /* sin permiso de portapapeles */
  }
  for (const f of archivos) descargar(f, f.name);
  window.open('https://web.whatsapp.com/', '_blank', 'noopener');
  return 'manual';
}
