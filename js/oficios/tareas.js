import { leer, guardar, id, hoy, alCambiar, h } from '../datos.js';

export function orden(tareas) { return tareas.filter((t) => !t.hecha).sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999') || b.creada - a.creada); }
export function saludo(d = leer()) {
  const p = orden(d.tareas), H = hoy(), at = p.filter((t) => t.fecha && t.fecha < H).length, ho = p.filter((t) => t.fecha === H).length;
  if (!p.length) return 'No hay tareas anotadas. ¿Qué hacemos hoy?'; if (at) return `Hay ${at} tarea${at > 1 ? 's' : ''} con fecha pasada. Partamos por ahí.`; if (ho) return `Para hoy: ${ho} tarea${ho > 1 ? 's' : ''}. Vamos de a una.`; return `Quedan ${p.length} pendiente${p.length > 1 ? 's' : ''}, sin apuro.`;
}
const reloj = { fin: 0, tarea: '', id: 0 };
export const enfoque = () => (reloj.fin ? Math.max(0, reloj.fin - Date.now()) : 0);
const cuando = (f) => { if (!f) return ''; const H = hoy(); if (f === H) return 'hoy'; const n = Math.round((new Date(f + 'T12:00') - new Date(H + 'T12:00')) / 864e5); return n === 1 ? 'mañana' : n === -1 ? 'ayer' : new Date(f + 'T12:00').toLocaleDateString('es-CL', { day: 'numeric', month: 'short' }); };

export default {
  abrir(raiz, robot) {
    raiz.innerHTML = `
      <form id="k-f"><label class="campo">Nueva tarea<input name="t" required maxlength="140" placeholder="Enviar propuesta a…"></label><div class="linea"><input name="p" placeholder="Proyecto" aria-label="Proyecto" list="k-ps" maxlength="40"><input name="d" type="date" aria-label="Fecha"><button class="principal" type="submit">Clavar</button></div><datalist id="k-ps"></datalist></form>
      <div class="foco"><div><b id="k-r">25:00</b><span id="k-e">Concentrarnos juntos</span></div><button type="button" id="k-b">Partir</button></div>
      <ul class="papeles" id="k-l"></ul><details id="k-h"><summary></summary><ul class="lista"></ul></details>`;
    const $ = (s) => raiz.querySelector(s); let sel = null;
    function pintar() {
      const d = leer(), p = orden(d.tareas), H = hoy(), hechas = d.tareas.filter((t) => t.hecha);
      $('#k-ps').innerHTML = [...new Set([...d.github.repos.map((r) => r.nombre), ...d.tareas.map((t) => t.proyecto)])].filter(Boolean).map((x) => `<option value="${h(x)}">`).join('');
      $('#k-l').innerHTML = p.map((t) => `<li class="${t.fecha && t.fecha < H ? 'tarde' : ''} ${sel === t.id ? 'sel' : ''}"><label><input type="checkbox" data-ok="${t.id}"><span>${h(t.texto)}</span></label><p>${[t.proyecto, cuando(t.fecha)].filter(Boolean).map((x) => `<i>${h(x)}</i>`).join('')}<button type="button" data-foco="${t.id}">Enfocar</button><button type="button" data-x="${t.id}" aria-label="Botar ${h(t.texto)}">Botar</button></p></li>`).join('');
      $('#k-h').classList.toggle('oculto', !hechas.length); $('#k-h summary').textContent = `Hechas (${hechas.length})`;
      $('#k-h ul').innerHTML = hechas.slice(0, 40).map((t) => `<li><span>${h(t.texto)}</span><button type="button" data-no="${t.id}">Volver</button></li>`).join('');
    }
    const tic = () => { const f = enfoque(), n = reloj.fin ? Math.ceil(f / 1000) : 1500; $('#k-r').textContent = `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`; $('#k-b').textContent = reloj.fin ? 'Parar' : 'Partir'; $('#k-e').textContent = reloj.fin ? reloj.tarea || 'Concentrados' : leer().tareas.find((t) => t.id === sel)?.texto ?? 'Concentrarnos juntos'; };
    $('#k-f').onsubmit = (e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); guardar((d) => d.tareas.unshift({ id: id(), texto: v.t.trim(), proyecto: v.p.trim(), fecha: v.d, hecha: false, creada: Date.now() })); e.target.reset(); e.target.t.focus(); robot.decir('Quedó anotada.'); };
    $('#k-b').onclick = () => { if (reloj.fin) { reloj.fin = 0; robot.trabajar(false); robot.decir('Paramos. Buen intento igual.'); } else { reloj.fin = Date.now() + 15e5; reloj.tarea = leer().tareas.find((t) => t.id === sel)?.texto ?? ''; robot.trabajar(true); robot.decir('Yo trabajo contigo. Teléfono lejos.'); } tic(); };
    raiz.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.foco) { sel = sel === b.dataset.foco ? null : b.dataset.foco; pintar(); tic(); } if (b.dataset.x) guardar((d) => { d.tareas = d.tareas.filter((t) => t.id !== b.dataset.x); }); if (b.dataset.no) guardar((d) => { d.tareas.find((t) => t.id === b.dataset.no).hecha = false; }); };
    raiz.onchange = (e) => { const k = e.target.dataset.ok; if (!k) return; guardar((d) => { const t = d.tareas.find((x) => x.id === k); t.hecha = true; t.fin = Date.now(); }); robot.celebrar(); robot.decir(['¡Una menos!', '¡Eso!', 'Así se hace.'][Math.floor(Math.random() * 3)]); };
    const quitar = alCambiar(pintar), t = setInterval(tic, 500); pintar(); tic();
    return { cerrar: () => { quitar(); clearInterval(t); } };
  },
};
// Avisa cuando termina el bloque de concentración, aunque el panel esté cerrado.
export function vigilar(alTerminar) { setInterval(() => { if (reloj.fin && Date.now() >= reloj.fin) { reloj.fin = 0; alTerminar(reloj.tarea); } }, 1000); }
