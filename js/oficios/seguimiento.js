// Una sola lista para clientes y postulaciones: en qué va cada conversación y cuándo toca escribir.
import { leer, guardar, hoy, h, alCambiar } from '../datos.js';
export const EST_CLIENTE = ['Por contactar', 'Contactado', 'Conversando', 'Cotizado', 'Ganado', 'No por ahora', 'No escribir más'];
export const EST_OFERTA = ['Guardada', 'Postulada', 'Me respondieron', 'Entrevista', 'Ganada', 'Cerrada'];
const FIN = ['Ganado', 'Ganada', 'No por ahora', 'No escribir más', 'Cerrada'], ORDEN = ['Entrevista', 'Conversando', 'Me respondieron', 'Cotizado', 'Contactado', 'Postulada', 'Por contactar', 'Guardada'];
const dias = (f) => Math.round((new Date(f + 'T12:00') - new Date(hoy() + 'T12:00')) / 864e5);
export const enDias = (n) => { const d = new Date(); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const lista = (d) => [
  ...d.clientes.map((x) => ({ k: 'c-' + x.osm, tipo: 'cliente', id: x.osm, t: x.n, sub: x.zona, estado: x.estado, prox: x.prox ?? '', ests: EST_CLIENTE })),
  ...d.postulaciones.map((x) => ({ k: 'p-' + x.id, tipo: 'oferta', id: x.id, t: x.t, sub: [x.e, x.s].filter(Boolean).join(' · '), estado: x.estado, prox: x.prox ?? '', url: x.u, ests: EST_OFERTA })),
].sort((a, b) => FIN.includes(a.estado) - FIN.includes(b.estado) || (a.prox || '9999').localeCompare(b.prox || '9999') || ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado));
export const pendientes = (d) => lista(d).filter((x) => x.prox && x.prox <= hoy() && !FIN.includes(x.estado));
const cambiar = (k, c) => guardar((d) => { const l = k[0] === 'c' ? d.clientes : d.postulaciones, x = l.find((y) => (y.osm ?? y.id) === k.slice(2)); if (x) Object.assign(x, c); });

export default {
  abrir(raiz, robot, { ver = 'todo' } = {}) {
    function pintar() {
      const d = leer(), todo = lista(d), l = todo.filter((x) => ver === 'todo' || x.tipo === ver), viva = l.filter((x) => !FIN.includes(x.estado)), n = (es) => l.filter((x) => es.includes(x.estado)).length;
      raiz.innerHTML = `<div class="chips">${[['todo', 'Todo'], ['cliente', 'Clientes'], ['oferta', 'Postulaciones']].map(([k, t]) => `<button type="button" data-v="${k}" aria-pressed="${k === ver}">${t}</button>`).join('')}</div>
        ${l.length ? `<div class="tres"><p class="cifra"><span>En camino</span><b>${viva.length}</b></p><p class="cifra"><span>Conversando</span><b>${n(['Conversando', 'Cotizado', 'Me respondieron', 'Entrevista'])}</b></p><p class="cifra"><span>Ganados</span><b>${n(['Ganado', 'Ganada'])}</b></p></div>
        <ul class="lista subs">${l.map((x) => { const q = x.prox && !FIN.includes(x.estado) ? dias(x.prox) : null; return `<li class="${FIN.includes(x.estado) ? 'fin-c' : ''}"><div><b>${h(x.t)}</b></div><div><span>${h(x.sub ?? '')}</span>${q !== null ? `<span class="${q <= 0 ? 'toca' : ''}">${q < 0 ? `Tocaba hace ${-q} d` : q === 0 ? 'Toca hoy' : `En ${q} d`}</span>` : ''}</div><select data-e="${x.k}" aria-label="Estado de ${h(x.t)}">${x.ests.map((e) => `<option ${e === x.estado ? 'selected' : ''}>${e}</option>`).join('')}</select><input type="date" data-f="${x.k}" value="${x.prox}" aria-label="Próximo paso de ${h(x.t)}">${x.tipo === 'cliente' ? `<button type="button" data-a="${x.id}">Abrir</button>` : x.url ? `<a class="boton" target="_blank" rel="noopener" href="${h(x.url)}">Abrir</a>` : ''}<button type="button" data-x="${x.k}" aria-label="Quitar ${h(x.t)}">×</button></li>`; }).join('')}</ul><p class="nota">La fecha es tu próximo paso. Cuando llega, te aviso en la campana.</p>` : `<p class="consejo">Aquí verás a quién le escribiste y a qué postulaste, con la fecha de tu próximo paso.</p><div class="fila"><button type="button" data-r="pancha">Buscar clientes</button><button type="button" data-r="catalejo">Ver ofertas</button></div>`}`;
    }
    raiz.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const { v, a, x, r } = b.dataset; if (v) { ver = v; pintar(); } if (a) robot.pasar('pancha', { cliente: a }); if (r) robot.pasar(r); if (x) guardar((d) => { if (x[0] === 'c') d.clientes = d.clientes.filter((y) => y.osm !== x.slice(2)); else d.postulaciones = d.postulaciones.filter((y) => y.id !== x.slice(2)); }); };
    raiz.onchange = (e) => { const t = e.target, { e: k, f } = t.dataset; if (f) cambiar(f, { prox: t.value }); if (k) { const v = t.value, c = { estado: v }; if (['Contactado', 'Postulada', 'Cotizado'].includes(v)) c.prox = enDias(4); if (FIN.includes(v)) c.prox = ''; cambiar(k, c); if (/^Ganad/.test(v)) { robot.celebrar(); robot.decir('¡Ganado! Eso merece una arepa con queso.'); } } };
    pintar(); return { cerrar: alCambiar(pintar) };
  },
};
