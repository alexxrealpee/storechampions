// Verificación de contraseñas migradas desde WordPress, igual que wp_check_password().
// Se guardan como "wp:<hash original>" y se re-cifran con scrypt en el primer inicio de sesión.
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

export const LEGACY_PREFIX = 'wp:';

const ITOA64 = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function encode64(input, count) {
  let output = '';
  let i = 0;
  do {
    let value = input[i++];
    output += ITOA64[value & 0x3f];
    if (i < count) value |= input[i] << 8;
    output += ITOA64[(value >> 6) & 0x3f];
    if (i++ >= count) break;
    if (i < count) value |= input[i] << 16;
    output += ITOA64[(value >> 12) & 0x3f];
    if (i++ >= count) break;
    output += ITOA64[(value >> 18) & 0x3f];
  } while (i < count);
  return output;
}

/** phpass "portable" ($P$ / $H$), el formato de WordPress hasta la versión 6.7. */
function phpassCheck(password, stored) {
  const id = stored.slice(0, 3);
  if (id !== '$P$' && id !== '$H$') return false;
  const countLog2 = ITOA64.indexOf(stored[3]);
  if (countLog2 < 7 || countLog2 > 30) return false;
  const salt = stored.slice(4, 12);
  if (salt.length !== 8) return false;
  const pw = Buffer.from(password, 'utf8');
  let hash = crypto.createHash('md5').update(Buffer.concat([Buffer.from(salt, 'binary'), pw])).digest();
  for (let n = 1 << countLog2; n > 0; n--) {
    hash = crypto.createHash('md5').update(Buffer.concat([hash, pw])).digest();
  }
  const computed = stored.slice(0, 12) + encode64(hash, 16);
  return computed.length === stored.length && crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(stored));
}

const bcryptCompat = (hash) => hash.replace(/^\$2y\$/, '$2b$');

/** ¿La contraseña coincide con el hash que tenía en WordPress? */
export async function verifyWordPressHash(password, hash) {
  if (typeof password !== 'string' || typeof hash !== 'string' || !hash) return false;
  if (password.length > 4096) return false;
  try {
    if (hash.length <= 32) {
      const md5 = crypto.createHash('md5').update(password, 'utf8').digest('hex');
      return md5.length === hash.length && crypto.timingSafeEqual(Buffer.from(md5), Buffer.from(hash));
    }
    if (hash.startsWith('$wp')) {
      // WordPress 6.8+: bcrypt de base64(HMAC-SHA384(contraseña, "wp-sha384"))
      const pre = crypto.createHmac('sha384', 'wp-sha384').update(password, 'utf8').digest('base64');
      return await bcrypt.compare(pre, bcryptCompat(hash.slice(3)));
    }
    if (hash.startsWith('$P$') || hash.startsWith('$H$')) return phpassCheck(password, hash);
    if (/^\$2[aby]\$/.test(hash)) return await bcrypt.compare(password, bcryptCompat(hash));
  } catch {
    return false;
  }
  return false; // argon2 u otros formatos que este servidor no soporta
}

/** ¿Es un formato de WordPress que sabemos verificar? */
export const isSupportedWordPressHash = (h) =>
  typeof h === 'string' && (/^[a-f0-9]{32}$/i.test(h) || /^\$wp\$2[aby]\$/.test(h) || /^\$[PH]\$/.test(h) || /^\$2[aby]\$/.test(h));
