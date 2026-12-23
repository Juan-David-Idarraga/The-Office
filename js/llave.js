// La puerta de las oficinas. Se guarda solo una huella (PBKDF2) de la clave, nunca la clave.
import { CONFIG } from './config.js';
import { leer, guardar } from './datos.js';
const aHex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function huella(clave, sal) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave.normalize('NFC').trim()), 'PBKDF2', false, ['deriveBits']);
  return aHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sal), iterations: 310000 }, k, 256));
}
export const conClave = () => !!CONFIG.puerta;
export const esDueno = () => { const d = leer().dueno; return CONFIG.puerta ? d === CONFIG.puerta : !!d; };
export async function abrir(clave) {
  if (!CONFIG.puerta) { guardar((d) => { d.dueno = true; }); return true; }
  const [sal, h] = CONFIG.puerta.split('.'); if ((await huella(clave ?? '', sal)) !== h) return false;
  guardar((d) => { d.dueno = CONFIG.puerta; }); return true;
}
export const salir = () => guardar((d) => { d.dueno = false; });
export async function crearHuella(clave) { const sal = aHex(crypto.getRandomValues(new Uint8Array(9))); return `${sal}.${await huella(clave, sal)}`; }
