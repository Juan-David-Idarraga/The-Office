// Recordatorios con fecha y hora. Suenan mientras la oficina está abierta; para el resto está el calendario del teléfono.
import { leer, guardar, id, bajar, h, alCambiar } from '../datos.js';
const MIN = 6e4, dos = (n) => String(n).padStart(2, '0');
export const local = (t) => { const d = new Date(t); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}T${dos(d.getHours())}:${dos(d.getMinutes())}`; };
export const REPITE = { no: 'Una vez', dia: 'Todos los días', habil: 'Lunes a viernes', semana: 'Cada semana', mes: 'Cada mes' };
export function siguiente(cuando, repite, desde = Date.now()) {
  const d = new Date(cuando), dia = d.getDate(); let i = 0;
  do {
    if (repite === 'dia' || repite === 'habil') d.setDate(d.getDate() + 1); else if (repite === 'semana') d.setDate(d.getDate() + 7);
    else if (repite === 'mes') { i++; const o = new Date(cuando); d.setTime(new Date(o.getFullYear(), o.getMonth() + i, 1, o.getHours(), o.getMinutes()).getTime()); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); } else return null;
  } while (d.getTime() <= desde || (repite === 'habil' && d.getDay() % 6 === 0));
  return local(d);
}
export const activos = (d) => d.recordatorios.filter((r) => !r.hecho).sort((a, b) => a.cuando.localeCompare(b.cuando));
export const vencidos = (d) => activos(d).filter((r) => new Date(r.cuando).getTime() <= Date.now());
export const cuandoEs = (c) => { const f = new Date(c), n = Math.round((new Date(f.toDateString()) - new Date(new Date().toDateString())) / 864e5), hr = `${dos(f.getHours())}:${dos(f.getMinutes())}`; return `${n === 0 ? 'hoy' : n === 1 ? 'mañana' : n === -1 ? 'ayer' : f.toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' })}, ${hr}`; };
export function crear(texto, cuando, repite = 'no') { guardar((d) => d.recordatorios.push({ id: id(), texto, cuando, repite, sono: '' })); }
export function listo(k) { guardar((d) => { const r = d.recordatorios.find((x) => x.id === k), s = siguiente(r.cuando, r.repite); if (s) { r.cuando = s; r.sono = ''; } else r.hecho = Date.now(); d.recordatorios = d.recordatorios.filter((x) => !x.hecho || Date.now() - x.hecho < 7 * 864e5); }); }
export function posponer(k, min) { guardar((d) => { const r = d.recordatorios.find((x) => x.id === k); r.cuando = local(Date.now() + min * MIN); r.sono = ''; }); }
export function vigilar(alSonar) { const ver = () => { const v = vencidos(leer()).filter((r) => r.sono !== r.cuando); if (!v.length) return; guardar((d) => v.forEach((r) => { d.recordatorios.find((x) => x.id === r.id).sono = r.cuando; })); v.forEach((r) => { alSonar(r); try { if (globalThis.Notification?.permission === 'granted') new Notification('The Office', { body: r.texto, tag: r.id }); } catch { /* el navegador no lo permite aquí */ } }); }; setInterval(ver, 10000); setTimeout(ver, 2500); }
const REGLA = { dia: 'FREQ=DAILY', habil: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', semana: 'FREQ=WEEKLY', mes: 'FREQ=MONTHLY' }, plano = (t) => t.replace(/[-:]/g, '');
export function ics(r) { const esc = (t) => t.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), fin = local(new Date(r.cuando).getTime() + 15 * MIN); return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Office//ES', 'BEGIN:VEVENT', `UID:${r.id}@the-office`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${plano(r.cuando)}00`, `DTEND:${plano(fin)}00`, ...(REGLA[r.repite] ? [`RRULE:${REGLA[r.repite]}`] : []), `SUMMARY:${esc(r.texto)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(r.texto)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'); }

export default {
  abrir(raiz, robot) {
    const en = (m) => local(Date.now() + m * MIN), man = () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0); return local(d); };
    raiz.innerHTML = `<form id="m-f"><label class="campo">Recuérdame<input name="t" required maxlength="140" placeholder="Llamar a la cafetería"></label><div class="dos apila"><label class="campo">Cuándo<input name="c" type="datetime-local" required value="${en(60)}"></label><label class="campo">Se repite<select name="r">${Object.entries(REPITE).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label></div><div class="chips"><button type="button" data-en="15">En 15 min</button><button type="button" data-en="60">En 1 hora</button><button type="button" data-man="1">Mañana a las 9</button></div><button class="principal ancho" type="submit">Crear recordatorio</button></form><div id="m-p"></div><div id="m-l"></div>`;
    const $ = (s) => raiz.querySelector(s), f = $('#m-f');
    const permiso = () => { const N = globalThis.Notification; $('#m-p').innerHTML = N && N.permission === 'default' ? '<p class="consejo">Puedo avisarte aunque estés en otra pestaña. <button type="button" data-per="1">Permitir avisos</button></p>' : ''; };
    function pintar() {
      const l = activos(leer()), v = l.filter((r) => new Date(r.cuando) <= Date.now()), p = l.filter((r) => !v.includes(r)), fila = (r, t) => `<li class="${t ? 'tarde' : ''}"><label><input type="checkbox" data-ok="${r.id}"><span>${h(r.texto)}</span></label><p><i>${cuandoEs(r.cuando)}</i>${r.repite !== 'no' ? `<i>${REPITE[r.repite]}</i>` : ''}<button type="button" data-pos="${r.id}">+10 min</button><button type="button" data-cal="${r.id}">Al calendario</button><button type="button" data-x="${r.id}" aria-label="Borrar ${h(r.texto)}">Borrar</button></p></li>`;
      $('#m-l').innerHTML = l.length ? `${v.length ? `<h3>Ya es hora</h3><ul class="papeles">${v.map((r) => fila(r, true)).join('')}</ul>` : ''}${p.length ? `<h3>Lo que viene</h3><ul class="papeles">${p.map((r) => fila(r)).join('')}</ul>` : ''}<p class="nota">Suenan con esta página abierta. "Al calendario" crea un evento con alarma para que tu teléfono te avise siempre.</p>` : '<p class="consejo">Sin recordatorios por ahora. Sirven para lo que tiene hora: una llamada, una entrega, un pago.</p>';
    }
    f.onsubmit = (e) => { e.preventDefault(); crear(f.t.value.trim(), f.c.value, f.r.value); f.t.value = ''; robot.decir('Anotado. Yo te aviso.'); };
    raiz.onclick = async (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.en) f.c.value = en(+d.en); if (d.man) f.c.value = man(); if (d.pos) { posponer(d.pos, 10); robot.decir('Te lo recuerdo en 10 minutos.'); } if (d.x) guardar((x) => { x.recordatorios = x.recordatorios.filter((r) => r.id !== d.x); }); if (d.cal) { const r = leer().recordatorios.find((x) => x.id === d.cal); bajar('recordatorio.ics', new Blob([ics(r)], { type: 'text/calendar' })); } if (d.per) { try { await Notification.requestPermission(); } catch { /* no disponible */ } permiso(); } };
    raiz.onchange = (e) => { const k = e.target.dataset.ok; if (k) { listo(k); robot.celebrar(); } };
    permiso(); pintar(); return { cerrar: alCambiar(pintar) };
  },
};
