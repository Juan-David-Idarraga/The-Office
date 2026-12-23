// El estudio de Pixel: portadas, mockups, antes y después, y fondos.
import portadas from './portadas.js';
import mockups from './mockups.js';
import antes from './antes.js';
import quitar from './foto.js';
import poner from './fondo.js';
const PARTES = { portadas: ['Portadas', portadas], mockups: ['Mockups', mockups], antes: ['Antes y después', antes], quitar: ['Quitar fondo', quitar], poner: ['Poner fondo', poner] };
export default {
  abrir(raiz, robot, extra = {}) {
    raiz.innerHTML = `<div class="grupo cuatro">${Object.entries(PARTES).map(([k, [t]]) => `<button type="button" data-parte="${k}">${t}</button>`).join('')}</div>`; let caja, sesion;
    const ir = (k, e) => { sesion?.cerrar?.(); caja?.remove(); caja = document.createElement('div'); caja.className = 'parte'; raiz.append(caja); raiz.querySelectorAll('[data-parte]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.parte === k)); sesion = PARTES[k][1].abrir(caja, { ...robot, pasar: (x, y) => (PARTES[x] ? ir(x, y) : x === 'pixel' ? ir('quitar', y) : robot.pasar(x, y)) }, e) ?? {}; raiz.parentElement.scrollTop = 0; };
    raiz.firstElementChild.onclick = (e) => { const k = e.target.closest('[data-parte]')?.dataset.parte; if (k) ir(k); }; ir(PARTES[extra.parte] ? extra.parte : 'portadas', extra);
    return { soltar: (l) => sesion.soltar?.(l), cerrar: () => sesion.cerrar?.() };
  },
};
