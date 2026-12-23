// Tablón: el día, las tareas, los recordatorios y el seguimiento en un solo lugar.
import { leer, guardar, id, hoy, pesos, h, alCambiar } from '../datos.js';
import { orden } from './tareas.js';
import { proximo, mensual } from './suscripciones.js';
import { calendario, subsEnTarjeta } from './tarjeta.js';
import { consejos } from './github.js';
import { mejores } from './ofertas.js';
import tareas from './tareas.js';
import recordatorios, { activos, cuandoEs, listo } from './recordatorios.js';
import seguimiento, { pendientes } from './seguimiento.js';

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dias = (f) => Math.round((new Date(f + 'T12:00') - new Date(hoy() + 'T12:00')) / 864e5), cuando = (n) => (n < 0 ? `hace ${-n} día${n < -1 ? 's' : ''}` : n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`);
const RUTINAS = ['Postular a un trabajo', '25 minutos de inglés', 'Avanzar en mi portafolio', 'Anotar mis gastos', 'Moverme 20 minutos', 'Leer algo técnico'];
export function prioridades(d) {
  return orden(d.tareas).map((t) => { const n = t.fecha ? dias(t.fecha) : null; let p = 10, por = 'Sin fecha, pero suma.'; if (n !== null) { if (n < 0) { p = 120 - n; por = `Venció ${cuando(n)}.`; } else if (n === 0) { p = 100; por = 'Es para hoy.'; } else if (n <= 3) { p = 70 - n * 5; por = `Vence ${cuando(n)}.`; } else { p = 25 - Math.min(15, n); por = `Vence ${cuando(n)}.`; } } if (/postul|propuesta|cotiz|cliente|cobrar|enviar/i.test(t.texto)) { p += 18; if (n === null) por = 'Puede traerte trabajo o plata.'; } if (/fall|error|arregl/i.test(t.texto)) { p += 9; if (n === null) por = 'Algo está roto y se nota.'; } p += Math.min(8, (Date.now() - t.creada) / 864e5 / 4); return { ...t, p, por }; }).sort((a, b) => b.p - a.p);
}
export function plata(d) {
  const r = d.suscripciones.map((s) => ({ t: s.nombre, m: s.moneda === 'USD' ? s.monto * d.dolar : s.monto, n: dias(proximo(s)) })); d.tarjetas.forEach((t, i) => { const m = calendario({ ...t, mantencion: (t.mantencion || 0) + (i ? 0 : subsEnTarjeta(d)) }, new Date(), 1)[0]; if (m.total) r.push({ t: `Pago de ${t.nombre}`, m: m.total, n: dias(iso(m.vence)), fuerte: true }); }); return r.filter((x) => x.n >= 0 && x.n <= 7).sort((a, b) => a.n - b.n);
}
export const hechasHoy = (d) => d.tareas.filter((t) => t.hecha && t.fin && iso(new Date(t.fin)) === hoy());
export function resumenCorto(d) { const p = prioridades(d), c = plata(d), l = p.slice(0, 3).map((t) => t.texto); if (c[0]) l.push(`${c[0].t}, ${cuando(c[0].n)}`); const r = d.rutina.filter((x) => !x.dias[hoy()]); if (r[0]) l.push(r[0].texto); return l.length ? l : ['Agrega tu primera tarea', 'Elige una rutina', 'Clava una idea en la pared']; }
const racha = (r) => { let n = 0; const d = new Date(); if (!r.dias[iso(d)]) d.setDate(d.getDate() - 1); while (r.dias[iso(d)]) { n++; d.setDate(d.getDate() - 1); } return n; };

const PARTES = { tareas, recordatorios, seguimiento };
export default {
  abrir(raiz, robot, extra = {}) {
    raiz.innerHTML = `<div class="grupo cuatro">${[['hoy', 'Hoy'], ['tareas', 'Tareas'], ['recordatorios', 'Avisarme'], ['seguimiento', 'Seguimiento']].map(([k, t]) => `<button type="button" data-parte="${k}">${t}</button>`).join('')}</div>`;
    let caja, sesion; const ir = (k, e) => { (sesion?.cerrar ?? sesion)?.(); caja?.remove(); caja = document.createElement('div'); caja.className = 'parte'; raiz.append(caja); raiz.querySelectorAll('[data-parte]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.parte === k)); sesion = PARTES[k] ? PARTES[k].abrir(caja, robot, e) : pintarHoy(caja, { abrir: (id, x) => robot.pasar(id, x), celebrar: () => robot.celebrar(), ir }); raiz.parentElement.scrollTop = 0; };
    raiz.querySelector('.grupo').onclick = (e) => { const k = e.target.closest('[data-parte]')?.dataset.parte; if (k) ir(k); };
    ir(extra.parte ?? 'hoy', extra); return { cerrar: () => (sesion?.cerrar ?? sesion)?.() };
  },
};
function pintarHoy(raiz, { abrir, celebrar, ir }) {
  function pintar() {
    const d = leer(), p = prioridades(d), c = plata(d), H = new Date().getHours(), listas = hechasHoy(d), buenas = mejores(), rec = activos(d).filter((r) => r.cuando.slice(0, 10) <= hoy()), toca = pendientes(d), charla = d.clientes.filter((x) => ['Conversando', 'Cotizado'].includes(x.estado)), git = d.github.repos.flatMap(consejos).sort((a, b) => b.peso - a.peso)[0], bloques = H < 12 ? ['Ahora, con la cabeza fresca', 'Después de almuerzo', 'Para cerrar'] : H < 18 ? ['Ahora', 'Antes de la once', 'Si queda energía'] : ['Lo último de hoy', 'Mañana a primera hora', 'Mañana, más tarde'], sem = Array.from({ length: 7 }, (_, i) => { const f = new Date(); f.setDate(f.getDate() - 6 + i); return [f.toLocaleDateString('es-CL', { weekday: 'narrow' }), d.tareas.filter((t) => t.hecha && t.fin && iso(new Date(t.fin)) === iso(f)).length]; }), top = Math.max(1, ...sem.map((x) => x[1]));
    raiz.innerHTML = `<h3>Por dónde partir</h3>${p.length ? `<ol class="plan">${p.slice(0, 3).map((t, i) => `<li><small>${bloques[i]}</small><label><input type="checkbox" data-ok="${t.id}"><b>${h(t.texto)}</b></label><span>${h(t.por)}${t.proyecto ? ` ${h(t.proyecto)}.` : ''}</span></li>`).join('')}</ol>${p.length > 3 ? `<p class="nota">Quedan ${p.length - 3} más en tu tablón. Hoy basta con estas.</p>` : ''}` : '<p class="consejo">No hay tareas anotadas. Escribe la primera abajo.</p>'}
      <form class="linea" id="y-f"><input name="t" required maxlength="140" placeholder="Agregar algo para hoy" aria-label="Agregar algo para hoy"><button class="principal" type="submit">Anotar</button></form>
      ${rec.length ? `<h3>Con hora</h3><ul class="lista">${rec.map((r) => `<li><label class="rut"><input type="checkbox" data-rec="${r.id}"><span>${h(r.texto)}<small>${cuandoEs(r.cuando)}</small></span></label></li>`).join('')}</ul>` : ''}${toca.length ? `<h3>Toca escribir</h3><ul class="lista">${toca.slice(0, 4).map((x) => `<li><span>${h(x.t)}<small>${h(x.estado)}</small></span><button type="button" data-ir="seguimiento">Ver</button></li>`).join('')}</ul>` : ''}
      <h3>Mi rutina</h3>${d.rutina.length ? `<ul class="lista">${d.rutina.map((r) => `<li><label class="rut"><input type="checkbox" data-rut="${r.id}" ${r.dias[hoy()] ? 'checked' : ''}><span>${h(r.texto)}</span></label>${racha(r) > 1 ? `<b>${racha(r)} días</b>` : ''}<button type="button" data-xr="${r.id}" aria-label="Quitar ${h(r.texto)}">×</button></li>`).join('')}</ul>` : '<p class="nota corta">Pequeñas cosas de todos los días. Elige una o dos para partir.</p>'}<div class="chips" style="margin-top:10px">${RUTINAS.filter((x) => !d.rutina.some((r) => r.texto === x)).slice(0, d.rutina.length > 2 ? 2 : 6).map((x) => `<button type="button" data-nr="${x}">+ ${x}</button>`).join('')}</div><form class="linea" id="y-r"><input name="t" required maxlength="60" placeholder="Otra rutina" aria-label="Otra rutina"><button type="submit">+</button></form>
      ${c.length ? `<h3>Plata de esta semana</h3><ul class="lista">${c.map((x) => `<li><span>${h(x.t)}<small>${cuando(x.n)}</small></span><b>${pesos(x.m)}</b></li>`).join('')}</ul>` : ''}
      ${buenas.length || charla.length ? `<h3>Trabajo a la vista</h3><ul class="lista">${buenas.length ? `<li><span>${buenas.length === 1 ? 'Una oferta te calza' : `${buenas.length} ofertas te calzan`}<small>${h(buenas[0].t)}</small></span><button type="button" data-v="catalejo">Ver</button></li>` : ''}${charla.length ? `<li><span>${charla.length === 1 ? 'Un cliente en conversación' : `${charla.length} clientes en conversación`}<small>${h(charla[0].n)}</small></span><button type="button" data-v="pancha">Ver</button></li>` : ''}</ul>` : ''}
      ${git ? `<h3>En tus repositorios</h3><p class="consejo">${h(git.tarea)}. ${h(git.porque)} <button type="button" data-v="rama">Ver con Rama</button></p>` : ''}
      <h3>Hasta ahora</h3>${listas.length ? `<ul class="consejos">${listas.map((t) => `<li>${h(t.texto)}</li>`).join('')}</ul>` : `<p class="nota corta">${H < 18 ? 'Hoy todavía no marcas nada. Una chiquita cuenta.' : 'Hoy no marcaste tareas. También se vale descansar.'}</p>`}<div class="barras chicas" role="img" aria-label="Tareas hechas en los últimos siete días">${sem.map(([n, v]) => `<div><b>${v || ''}</b><i style="height:${Math.max(4, (v / top) * 46)}px"></i><span>${n}</span></div>`).join('')}</div>`;
  }
  raiz.onsubmit = (e) => { e.preventDefault(); const t = e.target.t.value.trim(); if (!t) return; if (e.target.id === 'y-f') guardar((d) => d.tareas.unshift({ id: id(), texto: t, proyecto: '', fecha: hoy(), hecha: false, creada: Date.now() })); else guardar((d) => d.rutina.push({ id: id(), texto: t, dias: {} })); };
  raiz.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.nr) guardar((d) => d.rutina.push({ id: id(), texto: b.dataset.nr, dias: {} })); if (b.dataset.xr) guardar((d) => { d.rutina = d.rutina.filter((r) => r.id !== b.dataset.xr); }); if (b.dataset.v) abrir(b.dataset.v); if (b.dataset.ir) ir(b.dataset.ir); };
  raiz.onchange = (e) => { const { ok, rut, rec } = e.target.dataset; if (rec) { listo(rec); celebrar(); } if (ok) { guardar((d) => { const t = d.tareas.find((x) => x.id === ok); t.hecha = true; t.fin = Date.now(); }); celebrar(); } if (rut) { guardar((d) => { const r = d.rutina.find((x) => x.id === rut); if (e.target.checked) r.dias[hoy()] = true; else delete r.dias[hoy()]; const k = Object.keys(r.dias).sort(); if (k.length > 90) delete r.dias[k[0]]; }); if (e.target.checked) celebrar(); } };
  pintar(); return alCambiar(pintar);
}
