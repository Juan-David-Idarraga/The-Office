// Pudú: recibe a las visitas, las lleva vitrina por vitrina y las conecta con el dueño.
import { h } from '../datos.js';
import { PROYECTOS } from '../proyectos.js';
import { CONFIG } from '../config.js';
const DICE = { burger: 'Da hambre solo mirarlo.', helpet: 'Mi favorito: ayuda a que vuelvan a casa.', iara: 'Aquí manda la fotografía.', bus: 'Pura velocidad de mostrador.', reiki: 'Este ya está en línea. Puedes abrirlo.', interagro: 'Del campo al teléfono.' };
export default {
  abrir(raiz, robot, { proyecto, recorrido } = {}) {
    let n = proyecto ? PROYECTOS.findIndex((p) => p.id === proyecto) : recorrido ? 0 : -1;
    const puntos = () => `<ol class="puntos" aria-label="Parada ${n + 1} de ${PROYECTOS.length}">${PROYECTOS.map((p, i) => `<li><button type="button" data-n="${i}" aria-label="${h(p.nombre)}" ${i === n ? 'aria-current="step"' : ''} class="${i <= n ? 'ya' : ''}"></button></li>`).join('')}</ol>`;
    function pintar(mover) {
      raiz.parentElement.scrollTop = 0;
      if (n < 0) {
        raiz.innerHTML = `<p>Este es el museo de ${h(CONFIG.dueno)}. Te acompaño por sus proyectos en un par de minutos, o miras a tu ritmo.</p><button type="button" class="principal ancho" data-n="0">Empezar el recorrido</button><div class="galeria">${PROYECTOS.map((p, i) => `<button type="button" data-n="${i}"><img src="img/${p.id}-1.webp" alt="" loading="lazy"><b>${h(p.nombre)}</b><span>${h(p.tipo)}</span></button>`).join('')}</div><div class="fila"><button type="button" data-o="yo">Quién es</button><button type="button" data-o="contacto">Contactarlo</button><button type="button" data-o="nota">Dejar una nota</button></div>`; return;
      }
      if (n >= PROYECTOS.length) { robot.despedir(); raiz.innerHTML = `<h3 class="grande">Fin del recorrido</h3><p>Viste ${PROYECTOS.length} proyectos hechos para problemas reales. Si tienes uno parecido, ${h(CONFIG.dueno)} puede ayudarte.</p><div class="destinos"><button type="button" class="principal" data-o="contacto">Contar mi proyecto</button><a class="boton" target="_blank" rel="noreferrer" href="${CONFIG.portafolio}">Ver el portafolio completo</a><button type="button" data-c="1">Seguir mirando por aquí</button></div>`; robot.decir('¡Gracias por la visita! Vuelve cuando quieras.'); return; }
      const p = PROYECTOS[n]; if (mover) robot.mostrar(p.id);
      raiz.innerHTML = `${puntos()}<h3 class="grande">${h(p.nombre)}</h3><p class="nota corta">${h(p.tipo)} · ${h(p.estado)}</p><div class="fotos">${[1, 2, 3].map((i) => `<img src="img/${p.id}-${i}.webp" alt="${h(p.nombre)}, vista ${i}" loading="lazy">`).join('')}</div><p>${h(p.texto)}</p><p class="consejo"><b>El desafío.</b> ${h(p.reto)}</p><p class="pista">${p.tec.map((t) => `<span class="ficha">${h(t)}</span>`).join('')}</p>${p.enlace ? `<a class="boton" href="${p.enlace}" target="_blank" rel="noreferrer">Abrir el sitio</a>` : ''}<div class="fila fin pie"><button type="button" data-n="${n - 1}">${n ? 'Anterior' : 'Volver'}</button><button type="button" class="principal" data-n="${n + 1}">${n + 1 < PROYECTOS.length ? `Siguiente: ${h(PROYECTOS[n + 1].nombre)}` : 'Terminar'}</button></div>`;
      robot.decir(DICE[p.id] ?? 'Mira este.');
    }
    raiz.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const { n: k, o, c } = b.dataset; if (k !== undefined) { n = +k; pintar(true); } if (o) robot.objeto(o); if (c) robot.cerrar(); };
    pintar(true); return { cerrar: () => robot.despedir() };
  },
};
