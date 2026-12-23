// Chaucha lleva toda la plata: el mes, los gastos, las suscripciones y la tarjeta.
import { leer, pesos, h, crearTarea } from '../datos.js';
import ahorro, { traidos, resumen } from './ahorro.js';
import suscripciones, { totalMensual } from './suscripciones.js';
import tarjeta, { deEsteMes } from './tarjeta.js';
import { plata } from './dia.js';
const PARTES = { gastos: ahorro, subs: suscripciones, tarjeta }, NOMBRES = { mes: 'El mes', gastos: 'Gastos', subs: 'Suscripciones', tarjeta: 'Tarjeta' };
const cuando = (n) => (n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`);
function mes(raiz, robot, ir) {
  const d = leer(), a = d.ahorro, r = resumen(a, traidos(d)), M = new Date().toISOString().slice(0, 7), sueltos = a.movimientos.filter((m) => m.fecha.startsWith(M)).reduce((s, m) => s + m.monto, 0), queda = r.libre - sueltos, prox = plata(d), subs = totalMensual(d), tar = deEsteMes(d), nada = d.suscripciones.filter((s) => s.uso === 'nada');
  raiz.innerHTML = `${a.ingreso ? `<p class="cifra ${queda < 0 ? 'mal' : ''}"><span>${queda < 0 ? 'Te pasaste este mes' : 'Te queda este mes'}</span><b>${pesos(Math.abs(queda))}</b></p>` : '<p class="consejo">Dime tu ingreso y tus gastos fijos, y te digo cuánto te queda. <button type="button" data-ir="gastos">Empezar</button></p>'}
    <div class="tarjetas"><button type="button" data-ir="gastos"><span>Gastos sueltos</span><b>${pesos(sueltos)}</b></button><button type="button" data-ir="subs"><span>Suscripciones</span><b>${pesos(subs)}</b></button><button type="button" data-ir="tarjeta"><span>Próximo pago</span><b>${pesos(tar)}</b></button></div>
    <h3>Se cobra esta semana</h3>${prox.length ? `<ul class="lista">${prox.map((x) => `<li><span>${h(x.t)}<small>${cuando(x.n)}</small></span><b>${pesos(x.m)}</b></li>`).join('')}</ul>` : '<p class="nota corta">Nada en los próximos siete días.</p>'}
    ${nada.length ? `<p class="consejo">Pagas ${h(nada.map((s) => s.nombre).join(', '))} y no lo usas. <button type="button" data-baja="${h(nada[0].nombre)}">Anotar que lo cancele</button></p>` : ''}
    ${a.metas.length ? `<h3>Metas</h3>${a.metas.map((m) => `<p class="meta-l"><span>${h(m.nombre)}</span><b>${Math.round((m.juntado / m.monto) * 100)}%</b></p><progress max="${m.monto}" value="${m.juntado}"></progress>`).join('')}` : ''}`;
  raiz.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ir) ir(b.dataset.ir); if (b.dataset.baja) { robot.decir(crearTarea(`Cancelar ${b.dataset.baja}`, { proyecto: 'Plata' }) ? 'Anotado en tu tablón.' : 'Ya estaba anotado.'); b.disabled = true; } };
}
export default {
  abrir(raiz, robot, { parte } = {}) {
    raiz.innerHTML = `<div class="grupo cuatro">${Object.entries(NOMBRES).map(([k, t]) => `<button type="button" data-parte="${k}">${t}</button>`).join('')}</div>`; let caja, sesion;
    const ir = (k) => { sesion?.cerrar?.(); caja?.remove(); caja = document.createElement('div'); caja.className = 'parte'; raiz.append(caja); raiz.querySelectorAll('[data-parte]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.parte === k)); const r = { ...robot, pasar: (x, e) => (NOMBRES[x] ? ir(x) : robot.pasar(x, e)) }; sesion = PARTES[k] ? PARTES[k].abrir(caja, r) : mes(caja, robot, ir); raiz.parentElement.scrollTop = 0; };
    raiz.querySelector('.grupo').onclick = (e) => { const k = e.target.closest('[data-parte]')?.dataset.parte; if (k) ir(k); }; ir(NOMBRES[parte] ? parte : 'mes'); return { cerrar: () => sesion?.cerrar?.() };
  },
};
