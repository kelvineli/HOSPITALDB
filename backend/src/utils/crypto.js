// Utilidades de Cifrado
// AES-256-CBC para datos sensibles (DPI)
import crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const KEY_LENGTH = 32; // 256 bits

// Obtener clave de entorno y asegurar longitud correcta
const getKey = () => {
  const rawKey = process.env.AES_KEY;
  if (!rawKey) throw new Error('AES_KEY no definida en variables de entorno.');
  // Padding o truncado a 32 bytes
  return Buffer.from(rawKey.padEnd(KEY_LENGTH, '0').slice(0, KEY_LENGTH));
};

/**
 * Cifra el DPI usando AES-256-CBC
 * @param {string} dpi - DPI en texto plano
 * @returns {string} - IV + datos cifrados en base64, separados por ":"
 */
export const cifrarDPI = (dpi) => {
  const key = getKey();
  const iv = crypto.randomBytes(16); // IV único por cifrado
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  let cifrado = cipher.update(dpi, 'utf8', 'base64');
  cifrado += cipher.final('base64');
  // Guardamos IV + datos para poder descifrar
  return `${iv.toString('base64')}:${cifrado}`;
};

/**
 * Descifra el DPI
 * @param {string} datosCifrados - Formato "IV_base64:datos_base64"
 * @returns {string} - DPI en texto plano
 */
export const descifrarDPI = (datosCifrados) => {
  const key = getKey();
  const [ivBase64, cifrado] = datosCifrados.split(':');
  const iv = Buffer.from(ivBase64, 'base64');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  let descifrado = decipher.update(cifrado, 'base64', 'utf8');
  descifrado += decipher.final('utf8');
  return descifrado;
};
