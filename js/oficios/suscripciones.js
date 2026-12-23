import { leer, guardar, id, pesos, numero, dinero, crearTarea, hoy, h } from '../datos.js';

const CONOCIDAS = ['Netflix', 'Spotify', 'YouTube Premium', 'Disney+', 'Max', 'Prime Video', 'iCloud', 'Google One', 'GitHub Copilot', 'Claude', 'ChatGPT', 'Figma', 'Adobe', 'Gimnasio', 'Plan de celular', 'Internet hogar'];
const USO = { harto: 'La uso harto', poco: 'La uso poco', nada: 'No la uso' };
export const mensual = (s, dolar) => ((s.moneda === 'USD' ? s.monto * dolar : s.monto) / (s.ciclo === 'anual' ? 12 : 1));
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Próximo cobro desde la fecha base, respetando meses más cortos.
export function proximo(s, desde = new Date()) {
  const [a, m, d] = s.fecha.split('-').map(Number), H = iso(desde), paso = s.ciclo === 'anual' ? 12 : 1;
  for (let i = 0; i < 1200; i++) { const mes = m - 1 + i * paso, y = a + Math.floor(mes / 12), mm = ((mes % 12) + 12) % 12, dia = Math.min(d, new Date(y, mm + 1, 0).getDate()), f = iso(new Date(y, mm, dia)); if (f >= H) return f; } return H;
}
export const totalMensual = (d, soloFuera = false) => d.suscripciones.filter((s) => !soloFuera || !s.tarjeta).reduce((t, s) => t + mensual(s, d.dolar), 0);
const dias = (f) => Math.round((new Date(f + 'T12:00') - new Date(hoy() + 'T12:00')) / 864e5), dicho = (n) => (n === 0 ? 'hoy' : n === 1 ? 'mañana' : `en ${n} días`);

export default {
  abrir(raiz, robot) {
    raiz.innerHTML = `<div id="s-r"></div><section><h3>Agregar suscripción</h3><form id="s-f">
      <label class="campo">Servicio<input name="n" required maxlength="40" list="s-l" placeholder="Spotify, gimnasio…"></label><datalist id="s-l">${CONOCIDAS.map((c) => `<option value="${c}">`).join('')}</datalist>
      <div class="dos"><label class="campo">Monto<input name="m" inputmode="decimal" required placeholder="6.990"></label><label class="campo">Moneda<select name="c"><option value="CLP">Pesos</option><option value="USD">Dólares</option></select></label>
      <label class="campo">Se cobra<select name="k"><option value="mensual">Cada mes</option><option value="anual">Cada año</option></select></label><label class="campo">Próximo cobro<input name="f" type="date" required value="${hoy()}"></label></div>
      <label class="marca"><input type="checkbox" name="t" checked> Se paga con tarjeta de crédito</label><button class="principal" type="submit">Agregar</button></form></section>
      <label class="campo chico" id="s-d">Dólar a usar<input data-dinero inputmode="numeric" value="${leer().dolar.toLocaleString('es-CL')}"></label><p class="nota">Los cobros en dólares varían según tu tarjeta e impuestos: revisa el estado de cuenta.</p>`;
    const $ = (s) => raiz.querySelector(s); dinero(raiz);
    function pintar() {
      const d = leer(), l = d.suscripciones.map((s) => ({ ...s, mes: mensual(s, d.dolar), prox: proximo(s) })).sort((a, b) => a.prox.localeCompare(b.prox)), t = totalMensual(d), sobra = l.filter((s) => s.uso === 'nada'), poca = l.filter((s) => s.uso === 'poco'); $('#s-d').classList.toggle('oculto', !l.some((s) => s.moneda === 'USD'));
      $('#s-r').innerHTML = !l.length ? '<p class="consejo">Anota todo lo que se cobra solo. Suele haber alguna que ya ni recuerdas.</p>' : `<p class="cifra"><span>Al mes</span><b>${pesos(t)}</b></p><p class="nota">Son ${pesos(t * 12)} al año en ${l.length} ${l.length === 1 ? 'servicio' : 'servicios'}.</p>
        ${sobra.length ? `<p class="consejo">Si cortas ${sobra.map((s) => `<b>${h(s.nombre)}</b>`).join(', ')} liberas <b>${pesos(sobra.reduce((a, s) => a + s.mes, 0) * 12)}</b> al año.</p>` : poca.length ? `<p class="consejo">Usas poco ${poca.map((s) => h(s.nombre)).join(', ')}. ¿Y si la pausas un mes y ves si la extrañas?</p>` : ''}
        <ul class="lista subs">${l.map((s) => `<li><div><b>${h(s.nombre)}</b><span class="${dias(s.prox) <= 5 ? 'pronto' : ''}">${dicho(dias(s.prox))} · ${s.moneda === 'USD' ? `US$${s.monto.toLocaleString('es-CL')}` : pesos(s.monto)}${s.ciclo === 'anual' ? ' al año' : ''}</span></div><select data-uso="${s.id}" aria-label="Uso de ${h(s.nombre)}">${Object.entries(USO).map(([k, v]) => `<option value="${k}" ${s.uso === k ? 'selected' : ''}>${v}</option>`).join('')}</select><button type="button" data-aviso="${s.id}">Avisar</button><button type="button" data-x="${s.id}" aria-label="Quitar ${h(s.nombre)}">×</button></li>`).join('')}</ul>`;
    }
    $('#s-f').onsubmit = (e) => { e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f)), m = v.c === 'USD' ? Number(v.m.replace(',', '.')) : numero(v.m); if (!(m > 0)) { robot.decir('Revisa el monto, no lo entendí.'); return; } guardar((d) => d.suscripciones.push({ id: id(), nombre: v.n.trim(), monto: m, moneda: v.c, ciclo: v.k, fecha: v.f, tarjeta: !!v.t, uso: 'harto' })); f.reset(); f.f.value = hoy(); pintar(); robot.decir('Anotada. Le pondré un balde debajo.'); };
    raiz.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { guardar((d) => { d.suscripciones = d.suscripciones.filter((s) => s.id !== b.dataset.x); }); pintar(); } if (b.dataset.aviso) { const s = leer().suscripciones.find((x) => x.id === b.dataset.aviso), p = proximo(s), a = new Date(p + 'T12:00'); a.setDate(a.getDate() - 3); const f = iso(a) < hoy() ? hoy() : iso(a); robot.decir(crearTarea(`Decidir si sigo con ${s.nombre}`, { fecha: f, proyecto: 'Suscripciones' }) ? 'Te lo dejé en tu tablón, tres días antes del cobro.' : 'Ese aviso ya está en tu tablón.'); } };
    raiz.onchange = (e) => { const u = e.target.dataset.uso; if (u) { guardar((d) => { d.suscripciones.find((s) => s.id === u).uso = e.target.value; }); pintar(); if (e.target.value === 'nada') robot.decir('¡Ahí hay una gotera!'); } };
    $('#s-d input').oninput = (e) => { const n = numero(e.target.value); if (n > 100) { guardar((d) => { d.dolar = n; }); pintar(); } }; pintar(); return {};
  },
};
