import { leer, guardar, id, pesos, numero, dinero, crearTarea, hoy, h } from '../datos.js';
import { totalMensual } from './suscripciones.js';
import { deEsteMes } from './tarjeta.js';

export const TIPOS = { necesario: 'Necesario', gusto: 'Gusto', deuda: 'Deuda' };
// Suma lo que cuidan Gotera (lo que no va en la tarjeta) y Cuota, para no contar nada dos veces.
export const traidos = (d) => [{ nombre: 'Suscripciones fuera de la tarjeta', robot: 'subs', monto: totalMensual(d, true), tipo: 'gusto' }, { nombre: 'Tarjeta, próximo pago', robot: 'tarjeta', monto: deEsteMes(d), tipo: 'deuda' }].filter((g) => g.monto > 0);
const CATS = ['Comida', 'Transporte', 'Casa', 'Salud', 'Salidas', 'Ropa', 'Estudio', 'Otro'];
export function resumen(a, extra = []) {
  const suma = (t) => [...a.gastos, ...extra].filter((g) => !t || g.tipo === t).reduce((s, g) => s + g.monto, 0);
  const necesario = suma('necesario'), gusto = suma('gusto'), deuda = suma('deuda'), libre = a.ingreso - necesario - gusto - deuda;
  return { necesario, gusto, deuda, libre, colchon: (necesario + deuda) * 3 };
}
// Tres ritmos calculados solo con lo que la persona ingresó.
export function planes(a, extra = []) {
  const r = resumen(a, extra); if (a.ingreso <= 0) return [];
  const falta = a.metas.reduce((s, m) => s + Math.max(0, m.monto - m.juntado), 0);
  return [['Tranquilo', 0.35, 0, 'Dejas aire para imprevistos.'], ['Equilibrado', 0.65, 0.1, 'Recortas 1 de cada 10 pesos de gustos.'], ['Intenso', 0.9, 0.3, 'Recortas casi un tercio de los gustos por un tiempo.']].map(([nombre, parte, recorte, idea]) => {
    const ahorro = Math.floor((Math.max(0, r.libre + r.gusto * recorte) * parte) / 1000) * 1000;
    return { nombre, idea, ahorro, recorte: Math.round(r.gusto * recorte), meses: ahorro > 0 && falta > 0 ? Math.ceil(falta / ahorro) : null };
  });
}
export const progreso = (a) => { const t = a.metas.reduce((s, m) => s + m.monto, 0); return t ? Math.min(1, a.metas.reduce((s, m) => s + Math.min(m.juntado, m.monto), 0) / t) : 0; };
const mes = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return d.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' }); };

export default {
  abrir(raiz, robot) {
    raiz.innerHTML = `
      <label class="campo">Ingreso mensual líquido<input data-dinero inputmode="numeric" id="a-ingreso" placeholder="850.000"></label>
      <section><h3>Gasto de hoy</h3><form class="linea" id="a-fd"><input name="m" data-dinero inputmode="numeric" placeholder="$" aria-label="Monto" required><select name="c" aria-label="Categoría">${CATS.map((c) => `<option>${c}</option>`).join('')}</select><button type="submit" aria-label="Anotar gasto">+</button></form><div id="a-dia"></div></section>
      <section><h3>Gastos fijos del mes</h3><ul class="lista" id="a-gastos"></ul>
        <form class="linea" id="a-fg"><input name="n" placeholder="Arriendo, comida…" aria-label="Nombre del gasto" required maxlength="40"><input name="m" data-dinero inputmode="numeric" placeholder="$" aria-label="Monto" required><select name="t" aria-label="Tipo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button type="submit" aria-label="Agregar gasto">+</button></form></section>
      <div id="a-cuadro"></div>
      <section><h3>Metas</h3><ul class="lista" id="a-metas"></ul>
        <form class="linea" id="a-fm"><input name="n" placeholder="Notebook, viaje…" aria-label="Nombre de la meta" required maxlength="40"><input name="m" data-dinero inputmode="numeric" placeholder="$ total" aria-label="Monto de la meta" required><button type="submit" aria-label="Agregar meta">+</button></form></section>
      <div id="a-planes"></div>
      <p class="nota">Es una guía para ordenarte, no asesoría financiera. Los datos quedan solo en este navegador.</p>`;
    const $ = (s) => raiz.querySelector(s); dinero(raiz); const A = () => leer().ahorro;
    $('#a-ingreso').value = A().ingreso ? A().ingreso.toLocaleString('es-CL') : '';
    function pintar() {
      const a = A(), ex = traidos(leer()), r = resumen(a, ex), T = Math.max(a.ingreso, r.necesario + r.gusto + r.deuda, 1);
      $('#a-gastos').innerHTML = a.gastos.map((g) => `<li><i class="punto ${g.tipo}"></i><span>${h(g.nombre)}</span><b>${pesos(g.monto)}</b><button type="button" data-quita="${g.id}" aria-label="Quitar ${h(g.nombre)}">×</button></li>`).join('') + ex.map((g) => `<li><i class="punto ${g.tipo}"></i><span>${g.nombre}</span><b>${pesos(g.monto)}</b><button type="button" data-ve="${g.robot}">Ver</button></li>`).join('');
      const M = hoy().slice(0, 7), mv = a.movimientos.filter((m) => m.fecha.startsWith(M)), tot = mv.reduce((s, m) => s + m.monto, 0), cats = CATS.map((c) => [c, mv.filter((m) => m.cat === c).reduce((s, m) => s + m.monto, 0)]).filter((c) => c[1]).sort((x, y) => y[1] - x[1]), d = new Date(), quedan = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1, disp = r.libre - tot;
      $('#a-dia').innerHTML = tot || (a.ingreso && a.gastos.length) ? `<p class="consejo">Este mes llevas <b>${pesos(tot)}</b> en gastos sueltos.${a.ingreso && a.gastos.length ? (disp > 0 ? ` Te quedan <b>${pesos(disp)}</b>, unos ${pesos(disp / quedan)} por día.` : ' Ya pasaste lo que tenías libre este mes.') : ''}</p>${cats.map(([c, n]) => `<div class="cat"><span>${c}</span><i style="width:${(n / cats[0][1]) * 100}%"></i><b>${pesos(n)}</b></div>`).join('')}${mv.length ? `<button type="button" id="a-des">Deshacer el último</button>` : ''}` : '';
      $('#a-cuadro').innerHTML = a.ingreso ? `<div class="barra-gastos" role="img" aria-label="Distribución del ingreso">${['necesario', 'deuda', 'gusto'].map((t) => `<i class="${t}" style="width:${(r[t] / T) * 100}%"></i>`).join('')}</div>
        <p class="leyenda">${[['necesario', 'Necesario'], ['deuda', 'Deudas'], ['gusto', 'Gustos']].map(([k, n]) => `<span><i class="punto ${k}"></i>${n} ${Math.round((r[k] / a.ingreso) * 100)}%</span>`).join('')}</p>
        <p class="cifra ${r.libre < 0 ? 'mal' : ''}"><span>${r.libre < 0 ? 'Te faltan cada mes' : 'Te quedan cada mes'}</span><b>${pesos(Math.abs(r.libre))}</b></p>` : '';
      $('#a-metas').innerHTML = a.metas.map((m) => `<li class="meta"><div><span>${h(m.nombre)}</span><b>${pesos(m.juntado)} de ${pesos(m.monto)}</b><button type="button" data-quitam="${m.id}" aria-label="Quitar ${h(m.nombre)}">×</button></div><progress max="${m.monto}" value="${m.juntado}"></progress><form data-abona="${m.id}"><input data-dinero inputmode="numeric" placeholder="Abonar $" aria-label="Abonar a ${h(m.nombre)}"><button type="submit">Guardar</button></form></li>`).join('');
      const ps = planes(a, ex); let html = '';
      if (a.ingreso && (a.gastos.length || ex.length)) {
        if (r.libre <= 0) { const g = a.gastos.filter((x) => x.tipo === 'gusto').sort((x, y) => y.monto - x.monto)[0]; html = `<h3>Primero, equilibrar</h3><p>Hoy gastas ${r.libre < 0 ? 'más de lo que entra' : 'todo lo que entra'}. ${g ? `Lo más fácil de mover es <b>${h(g.nombre)}</b>: bajarlo a la mitad libera ${pesos(g.monto / 2)}.` : 'No hay gustos anotados para recortar, así que habría que revisar deudas o subir ingresos.'}</p>`; }
        else html = `<h3>Tres ritmos para ahorrar</h3><div class="planes">${ps.map((p) => `<article><h4>${p.nombre}</h4><b>${pesos(p.ahorro)}</b><span>al mes</span><p>${p.recorte ? p.idea : 'Dejas aire para imprevistos.'}</p><p>${p.meses ? `Cumples tus metas en ${p.meses === 1 ? '1 mes' : `${p.meses} meses`}: <b>${mes(p.meses)}</b>.` : 'Agrega una meta y te digo cuándo llegas.'}</p><button type="button" data-plan="${p.ahorro}">Usar este</button></article>`).join('')}</div>`;
        const tieneColchon = a.metas.some((m) => /colch|emergen/i.test(m.nombre));
        if (r.colchon && !tieneColchon) html += `<p class="consejo">Un colchón de 3 meses para lo necesario serían <b>${pesos(r.colchon)}</b>. <button type="button" id="a-colchon">Agregar como meta</button></p>`;
        if (r.deuda > a.ingreso * 0.3) html += `<p class="consejo">Tus deudas ocupan ${Math.round((r.deuda / a.ingreso) * 100)}% del ingreso. Antes de ahorrar fuerte, conviene comparar su interés: lo que deja de crecer también es ahorro.</p>`;
      }
      $('#a-planes').innerHTML = html;
    }
    const cambia = (f) => { guardar((d) => f(d.ahorro)); pintar(); };
    $('#a-ingreso').oninput = (e) => { const n = numero(e.target.value); guardar((d) => { d.ahorro.ingreso = n; }); pintar(); };
    raiz.onsubmit = (e) => {
      e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f));
      if (f.id === 'a-fd' && numero(v.m) > 0) { cambia((a) => a.movimientos.unshift({ id: id(), fecha: hoy(), monto: numero(v.m), cat: v.c })); f.m.value = ''; robot.moneda(); }
      if (f.id === 'a-fg' && numero(v.m) > 0) { cambia((a) => a.gastos.push({ id: id(), nombre: v.n.trim(), monto: numero(v.m), tipo: v.t })); f.reset(); f.n.focus(); }
      if (f.id === 'a-fm' && numero(v.m) > 0) { cambia((a) => a.metas.push({ id: id(), nombre: v.n.trim(), monto: numero(v.m), juntado: 0 })); f.reset(); robot.decir('¡Buena meta! La anoté en la alcancía.'); }
      if (f.dataset.abona) { const n = numero(f.querySelector('input').value), m = A().metas.find((x) => x.id === f.dataset.abona); if (!n) return; const antes = m.juntado; cambia(() => { m.juntado = Math.max(0, m.juntado + n); }); robot.moneda(); robot.decir(m.juntado >= m.monto && antes < m.monto ? `¡Completaste ${m.nombre}!` : 'Clin, clin. A la alcancía.'); if (m.juntado >= m.monto) robot.celebrar(); }
    };
    raiz.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ve) robot.pasar(b.dataset.ve); if (b.id === 'a-des') cambia((a) => a.movimientos.shift());
      if (b.dataset.quita) cambia((a) => { a.gastos = a.gastos.filter((g) => g.id !== b.dataset.quita); });
      if (b.dataset.quitam) cambia((a) => { a.metas = a.metas.filter((m) => m.id !== b.dataset.quitam); });
      if (b.id === 'a-colchon') { const c = resumen(A(), traidos(leer())).colchon; cambia((a) => a.metas.unshift({ id: id(), nombre: 'Colchón de emergencia', monto: c, juntado: 0 })); }
      if (b.dataset.plan) { const d = new Date(), dia = new Date(d.getFullYear(), d.getMonth() + 1, 5), f = `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-05`; robot.decir(crearTarea(`Ahorrar ${pesos(+b.dataset.plan)} este mes`, { fecha: f, proyecto: 'Finanzas' }) ? 'Te lo dejé en tu tablón para el día 5.' : 'Ese plan ya está en tu tablón.'); }
    };
    pintar(); return {};
  },
};
