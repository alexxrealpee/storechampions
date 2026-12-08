// Pagos con Bold (botón de pagos: tarjeta, PSE, billeteras).
// Docs: https://developers.bold.co/pagos-en-linea/boton-de-pagos
//
// Variables de entorno (panel de Bold → Integraciones → Llaves):
//   BOLD_API_KEY     llave de identidad (pública, va en el navegador)
//   BOLD_SECRET_KEY  llave secreta (solo en el servidor: firma el monto para que nadie lo cambie)
//
// Flujo: el navegador pide la firma con los productos del carrito → el servidor calcula el total con
// los precios de la base de datos y firma SHA-256(orden + monto + COP + llave secreta) → se abre Bold →
// al volver, la tienda consulta el estado real del pago a Bold y lo guarda en el pedido.
import crypto from 'node:crypto';
import express from 'express';
import { pool } from './db.js';
import { invalidate } from './cache.js';

const API_KEY = () => (process.env.BOLD_API_KEY || '').trim();
const SECRET = () => (process.env.BOLD_SECRET_KEY || '').trim();
export const boldConfigured = () => !!API_KEY() && !!SECRET();

// Mismas reglas que el carrito
const FREE_SHIPPING_THRESHOLD = 250000;
const STANDARD_SHIPPING = 15000;
// Costo adicional por pagar con Bold: 13 % sobre el total de la compra (productos + envío)
export const BOLD_FEE_RATE = 0.13;

const ORDER_RE = /^[A-Za-z0-9_-]{4,60}$/;

function priceFor(product, size, color) {
  const list = product.variants;
  if (!list?.length) return product.price;
  const bySize = list.filter((v) => !v.size || v.size === size);
  const exact = color && bySize.find((v) => v.color === color);
  const v = exact || bySize.find((x) => x.available) || bySize[0];
  return v?.price ?? product.price;
}

export function boldRouter(getProducts) {
  const r = express.Router();

  r.get('/config', (_req, res) => res.json({ activo: boldConfigured() }));

  // Firma del pago. El total se calcula aquí, con los precios guardados, no con lo que diga el navegador.
  r.post('/firma', async (req, res) => {
    if (!boldConfigured()) {
      return res.status(503).json({ error: 'El pago con Bold todavía no está activo. Elige transferencia o contra entrega.' });
    }
    const orderId = String(req.body?.orderId || '');
    const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];
    if (!ORDER_RE.test(orderId) || !items.length) return res.status(400).json({ error: 'Pedido no válido' });
    try {
      const products = await getProducts();
      const byId = new Map(products.map((p) => [p.id, p]));
      let subtotal = 0;
      for (const i of items) {
        const p = byId.get(String(i?.productId || ''));
        const qty = Math.min(Math.max(1, Math.round(Number(i?.quantity) || 1)), 99);
        if (!p) return res.status(409).json({ error: 'Un producto del carrito ya no está disponible. Revisa tu carrito.' });
        subtotal += priceFor(p, String(i?.size || ''), i?.color ? String(i.color) : undefined) * qty;
      }
      const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
      const base = Math.round(subtotal + shipping);
      const boldFee = Math.round(base * BOLD_FEE_RATE);
      const amount = base + boldFee;
      if (amount < 1000) return res.status(400).json({ error: 'El monto mínimo para pagar con Bold es $1.000' });
      const currency = 'COP';
      const integritySignature = crypto
        .createHash('sha256')
        .update(`${orderId}${amount}${currency}${SECRET()}`)
        .digest('hex');
      res.json({ apiKey: API_KEY(), orderId, amount, boldFee, currency, integritySignature });
    } catch (e) {
      console.error('[POST /api/bold/firma]', e.message);
      res.status(500).json({ error: 'No se pudo preparar el pago. Intenta de nuevo.' });
    }
  });

  // Estado real del pago (consulta a Bold) y lo guarda en el pedido si existe
  r.get('/estado/:orderId', async (req, res) => {
    const orderId = String(req.params.orderId || '');
    if (!ORDER_RE.test(orderId)) return res.status(400).json({ error: 'Pedido no válido' });
    if (!API_KEY()) return res.status(503).json({ error: 'Bold no está configurado' });
    try {
      const resp = await fetch(`https://payments.api.bold.co/v2/payment-voucher/${encodeURIComponent(orderId)}`, {
        headers: { Authorization: `x-api-key ${API_KEY()}` },
        signal: AbortSignal.timeout(15_000),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        console.warn('[bold] consulta', resp.status, JSON.stringify(data).slice(0, 200));
        return res.status(502).json({ error: 'No se pudo consultar el pago en Bold' });
      }
      const estado = String(data.payment_status || 'NO_TRANSACTION_FOUND');
      const pago = {
        estado,
        total: Number(data.total) || undefined,
        metodo: data.payment_method || undefined,
        transaccion: data.transaction_id || undefined,
        fecha: data.transaction_date || undefined,
      };
      // Guarda el estado en el pedido (si el cliente tenía cuenta y el pedido quedó registrado)
      const [rows] = await pool.query('SELECT id, datos FROM pedidos WHERE codigo = ? LIMIT 1', [orderId]);
      if (rows?.[0]) {
        const datos = JSON.parse(rows[0].datos || '{}');
        if (datos.paymentStatus !== estado) {
          datos.paymentStatus = estado;
          datos.boldPago = pago;
          await pool.query('UPDATE pedidos SET datos = ? WHERE id = ?', [JSON.stringify(datos), rows[0].id]);
          invalidate('pedidos', 'panel');
        }
      }
      res.set('Cache-Control', 'no-store').json(pago);
    } catch (e) {
      console.error('[GET /api/bold/estado]', e.message);
      res.status(502).json({ error: 'No se pudo consultar el pago en Bold' });
    }
  });

  return r;
}
