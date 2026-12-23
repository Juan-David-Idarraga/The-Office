// The Office: une el piso en 3D con los paneles de cada robot.
import { leer, guardar, alCambiar, entregas, bajar, respaldo, restaurar, h, hoy } from './datos.js';
import { CONFIG } from './config.js';
import { EQUIPO } from './robots.js';
import { crearPiso, SALAS, VITRINAS, salaDe } from './piso.js';
import { PROYECTOS } from './proyectos.js';
import { radio, sonar } from './sonido.js';
import { avisos, visto } from './avisos.js';
import { conClave, esDueno, abrir as abrirPuerta, salir, crearHuella } from './llave.js';
import { abrirLienzo, cargarLienzo, alCambiarLienzo, pintarLienzo, reemplazarLienzo } from './lienzo.js';
import { dicho, deCafe, maullido, dialogo } from './frases.js';
import estudio from './oficios/estudio.js';
import texto from './oficios/texto.js';
import prompts from './oficios/prompts.js';
import plata from './oficios/plata.js';
import tarifa from './oficios/tarifa.js';
import curriculum from './oficios/curriculum.js';
import ingles from './oficios/ingles.js';
import github, { consejos, salud } from './oficios/github.js';
import clientes from './oficios/clientes.js';
import ofertas from './oficios/ofertas.js';
import guia from './oficios/guia.js';
import tablon, { resumenCorto, prioridades } from './oficios/dia.js';
import { progreso } from './oficios/ahorro.js';
import { vigilar as vigilarReloj } from './oficios/tareas.js';
import { vigilar as vigilarRecordatorios, listo, posponer } from './oficios/recordatorios.js';
import { contacto, nota, yo } from './oficios/contacto.js';

const OFICIOS = { pixel: estudio, lorenzo: prompts, lupa: texto, chaucha: plata, tasa: tarifa, birrete: curriculum, byte: ingles, rama: github, pancha: clientes, catalejo: ofertas, pudu: guia };
const CORTO = { pixel: 'Portadas y mockups', lorenzo: 'Crear prompts', lupa: 'Leer texto', chaucha: 'Toda tu plata', tasa: 'Cuánto cobrar', birrete: 'Currículum', byte: 'Inglés', rama: 'GitHub', pancha: 'Buscar clientes', catalejo: 'Buscar ofertas', pudu: 'Recorrido' };
const OFICINA = { nombre: 'The Office', color: '#f2b134', hondo: '#1f2430', tenue: '#eef0f4' };
const $ = (s) => document.querySelector(s), panel = $('#panel'), cuerpo = $('#p-cuerpo'), voz = $('#p-voz');
let piso, simula = false, modo = 'seguir', abierto = null, sesion = null, caras = {}, foco = null, cerca = null, lienzoAbierto = false;
const puede = () => esDueno() && !simula, libreParaTodos = (id) => id === 'pudu' || puede();

function fallar(e) { console.error(e); const c = $('#carga'); c.classList.remove('fuera'); c.innerHTML = '<b>The Office</b><span>No pude dibujar la oficina aquí. Prueba con otro navegador o activa la aceleración gráfica.</span>'; }

// --- Globos y rótulos sobre el piso ---
const flot = $('#flotantes'), globos = {}, rotulos = [];
function decir(id, t, seg = 4.5) { const g = globos[id]; if (!g) return; g.el.textContent = t; g.hasta = performance.now() + seg * 1000; if (abierto === id) voz.textContent = t; }
function bocaDe(id) { const [x, y, z] = piso.donde(id); return piso.punto(x, y - 0.1, z); }
const cercaDeMi = (x, z, r) => Math.hypot(x - piso.yo.x, z - piso.yo.z) < r;
// Qué rótulos se ven depende de dónde está mirando la persona.
function seVe(r, x, z) {
  if (abierto) return false; const v = piso.vista;
  if (r.robot) return r.robot === 'pudu' || puede() ? (modo === r.sala ? piso.robots[r.robot].lugar === 'casa' : modo === 'seguir' && cercaDeMi(x, z, 5)) : false;
  if (r.wilson) return modo === 'seguir' && puede() && cercaDeMi(x, z, 4.5);
  if (r.museo ? false : !puede()) return false;
  if (modo === 'mapa') return !!r.fijo && innerWidth > 760; if (modo === 'museo') return !!r.museo;
  if (modo === 'seguir') return cercaDeMi(x, z, r.museo ? 7 : 7.5); return modo === 'libre' && v.d < 60 && Math.hypot(x - v.x, z - v.z) < 13;
}
function ubicar(t, dt) {
  mandos(dt); if (lienzoAbierto) return; const [w, alto] = piso.tamano(), ya = performance.now(), chico = w < 760, tope = abierto && chico ? alto * 0.36 : alto - 30, v = piso.vista;
  for (const id in globos) { const g = globos[id], p = ya < g.hasta && v.d < 95 ? bocaDe(id) : null, ve = !!p && p.ve && p.y < tope && p.y > 60 && p.x > 0 && p.x < w; g.el.classList.toggle('ve', ve); if (ve) { const mw = g.el.offsetWidth / 2 + 8; g.el.style.transform = `translate(${Math.min(w - mw, Math.max(mw, p.x))}px,${p.y - 10}px) translate(-50%,-100%)`; } }
  for (const r of rotulos) {
    const [x, y, z] = r.robot || r.wilson ? piso.donde(r.robot ?? 'wilson') : r.pos; let ve = seVe(r, x, z);
    if (ve) { const p = piso.punto(x, y, z); ve = p.ve && p.y > 92 && p.y < alto - 84 && !(ya < (globos[r.robot ?? (r.wilson && 'wilson')]?.hasta ?? 0)); if (ve) r.el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`; }
    if (r.ve !== ve) { r.ve = ve; r.el.style.visibility = ve ? 'visible' : 'hidden'; }
  }
}

// --- Caminar: teclado, palanca y botón de acción ---
const teclas = new Set(), palo = [0, 0]; let revisa = 0;
const DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
function mandos(dt) {
  let [x, z] = palo; for (const k of teclas) { x += DIR[k][0]; z += DIR[k][1]; } piso.empujar(x, z);
  if (Math.hypot(x, z) <= 0.12 && !piso.vista.seguir && modo === 'seguir' && !abierto) ponerModo('libre');
  if (piso.vista.seguir && modo !== 'seguir' && !abierto) ponerModo('seguir');
  if ((revisa -= dt) < 0) { revisa = 0.15; cerca = abierto || lienzoAbierto || modo !== 'seguir' ? null : piso.cercano(); if (cerca && !puede() && cerca.que !== 'puerta' && !(cerca.que === 'robot' ? cerca.dato === 'pudu' : ['proyecto', 'yo', 'contacto', 'nota'].includes(cerca.que))) cerca = null; const b = $('#accion'); b.hidden = !cerca; if (cerca && b.textContent !== cerca.t) b.textContent = cerca.t; }
}
const usar = () => cerca && COSAS[cerca.que](cerca.dato);
function conectarMandos() {
  const escribe = (e) => e.target.closest?.('input,textarea,select,[contenteditable]');
  addEventListener('keydown', (e) => {
    if (lienzoAbierto) return; if (e.key === 'Escape' && abierto) { cerrar(); return; } if (escribe(e) || e.ctrlKey || e.metaKey || e.altKey || !$('#eleccion').hidden) return;
    if (DIR[e.code] && !(abierto && e.code.startsWith('Arrow'))) { teclas.add(e.code); e.preventDefault(); }
    if ((e.code === 'KeyE' || (e.key === 'Enter' && !e.target.closest('button,a,summary'))) && !abierto) usar();
  });
  addEventListener('keyup', (e) => teclas.delete(e.code)); addEventListener('blur', () => teclas.clear()); $('#accion').onclick = usar;
  const p = $('#palanca'), i = p.firstElementChild, suelta = () => { palo[0] = palo[1] = 0; i.style.transform = ''; };
  const mueve = (e) => { const r = p.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } palo[0] = x; palo[1] = y; i.style.transform = `translate(${x * 34}px,${y * 34}px)`; };
  p.onpointerdown = (e) => { p.setPointerCapture(e.pointerId); mueve(e); }; p.onpointermove = (e) => { if (e.buttons) mueve(e); }; p.onpointerup = p.onpointercancel = suelta;
}

// --- Vistas: seguir a la persona, una sala o todo el piso ---
function ponerModo(m) { modo = m; document.body.classList.toggle('mirando', m !== 'seguir'); const b = $('#b-mapa'); b.lastElementChild.textContent = m === 'seguir' ? 'Ver todo' : 'Volver a mí'; b.setAttribute('aria-pressed', m !== 'seguir'); marcarBarra(); bandeja(SALAS[m] && m !== 'plata' ? m : null); }
function bandeja(m) {
  const e = $('#equipo'); e.hidden = !m; document.body.classList.toggle('con-bandeja', !!m); if (!m) return;
  e.replaceChildren(...SALAS[m].robots.map((id) => { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--tenue', EQUIPO[id].tenue); b.innerHTML = `<img src="${caras[id]}" alt="" width="56" height="56"><span><b>${EQUIPO[id].nombre}</b><small>${CORTO[id]}</small></span>`; b.onclick = () => abrir(id); return b; }));
}
function verSala(m) { if (m !== 'museo' && !puede()) { COSAS.puerta(); return; } if (m === 'plata') { abrir('chaucha'); return; } if (abierto) cerrar(false); if (modo === m) { volverAMi(); return; } piso.volar(m); ponerModo(m); }
function volverAMi() { piso.seguir(); ponerModo('seguir'); }

// La barra cambia según quién mira: el dueño ve sus oficinas; la visita, el museo.
const BARRA_MIA = [['hoy', 'Hoy', '#f2b134'], ...['clientes', 'carrera', 'plata', 'estudio', 'museo'].map((k) => [k, SALAS[k].nombre, SALAS[k].color])];
const BARRA_VISITA = [['recorrido', 'Recorrido', '#f2b134'], ['proyectos', 'Proyectos', '#ff7a59'], ['yo', 'Quién soy', '#5b8def'], ['contacto', 'Contacto', '#2fb380'], ['puerta', 'Oficinas', '#a070e8']];
const DE_BARRA = { hoy: () => COSAS.tablon(), recorrido: () => abrir('pudu', { recorrido: true }), proyectos: () => abrir('pudu'), yo: () => COSAS.yo(), contacto: () => COSAS.contacto(), puerta: () => COSAS.puerta() };
function pintarBarra() { $('#barra-n').replaceChildren(...(puede() ? BARRA_MIA : BARRA_VISITA).map(([k, t, c]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.b = k; b.textContent = t; b.style.setProperty('--b', c); b.onclick = () => (DE_BARRA[k] ?? (() => verSala(k)))(); return b; })); marcarBarra(); }
function marcarBarra() { const act = abierto === 'tablon' ? 'hoy' : abierto === 'pudu' ? (puede() ? 'museo' : 'recorrido') : EQUIPO[abierto] ? salaDe(abierto) : abierto ?? modo; document.querySelectorAll('#barra-n button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.b === act)); }

// --- Panel ---
function manejo(id) {
  const r = piso.robots[id];
  return {
    dueno: puede(), decir: (t) => (r ? decir(id, t) : (voz.textContent = t)), trabajar: (s) => r?.trabajar(s), celebrar: () => { r?.celebrar(); sonar('listo'); }, entregar: () => { r?.entregar(); sonar('listo'); }, moneda: () => sonar('moneda'),
    pasar: (otro, extra) => (EQUIPO[otro] ? abrir(otro, extra) : COSAS[otro](extra)), objeto: (o) => COSAS[o](), cerrar: () => cerrar(), mostrar: (p) => piso.mostrar(p), despedir: () => piso.despedir(),
  };
}
function vestir(c) { panel.style.setProperty('--c', c.color); panel.style.setProperty('--hondo', c.hondo); panel.style.setProperty('--tenue', c.tenue); }
function mostrarPanel(quien, { nombre, oficio, frase, cara, color, lugar }) {
  cerrar(false); foco ??= document.activeElement; abierto = quien; vestir(color); $('#p-cara').hidden = !cara; if (cara) $('#p-cara').src = cara; $('#p-nombre').textContent = nombre; $('#p-oficio').textContent = oficio; voz.textContent = frase;
  panel.hidden = false; cuerpo.scrollTop = 0; cuerpo.onclick = null; document.body.classList.add('con-panel'); bandeja(null); marcarBarra(); piso.volar(lugar); if (quien !== 'puerta' && !(quien === 'pudu')) piso.acercarse(lugar); panel.focus({ preventScroll: true });
  const raiz = document.createElement('div'); cuerpo.replaceChildren(raiz); return raiz;
}
function abrir(id, extra) {
  if (!libreParaTodos(id)) { COSAS.puerta(); return; }
  const c = EQUIPO[id], frase = c.saluda[Math.floor(Math.random() * c.saluda.length)], raiz = mostrarPanel(id, { nombre: c.nombre, oficio: c.oficio, frase, cara: caras[id], color: c, lugar: id });
  piso.llamar(id); sonar('hola'); decir(id, frase); sesion = OFICIOS[id].abrir(raiz, manejo(id), extra) ?? {};
}
function abrirCosa(que, nombre, oficio, frase, html = '') { piso.estado.punto = true; const raiz = mostrarPanel(que, { nombre, oficio, frase, color: OFICINA, lugar: { avisos: 'tablon', jugarWilson: 'wilson' }[que] ?? que }); piso.estado.punto = true; raiz.innerHTML = html; return raiz; }
function cerrar(volver = true) {
  if (abierto) { const s = sesion; sesion = null; s?.cerrar?.(); if (EQUIPO[abierto]) piso.soltar(abierto); abierto = null; piso.estado.punto = false; panel.hidden = true; cuerpo.onclick = null; cuerpo.replaceChildren(); document.body.classList.remove('con-panel'); marcarBarra(); }
  if (volver) { volverAMi(); foco?.isConnected && foco.focus?.({ preventScroll: true }); foco = null; }
}

// --- Cosas de la oficina que se pueden tocar ---
const buenosDias = () => { const H = new Date().getHours(); return `${H < 12 ? 'Buenos días' : H < 20 ? 'Buenas tardes' : 'Buenas noches'}. ${H < 12 ? 'Primero el café, después esto.' : H < 20 ? 'Así va tu día.' : 'Cerremos bien la jornada.'}`; };
function mimar() { const w = piso.wilson; w.ruta = []; if (w.hace === 'anda') w.poner('sentado', 7); w.querer(); sonar('gato'); guardar((d) => { d.wilson.mimos++; }); decir('wilson', maullido(), 3); if (abierto === 'jugarWilson') voz.textContent = 'Prrr… prrr…'; }
const soloMio = (f) => (dato) => (puede() ? f(dato) : COSAS.puerta());
const COSAS = {
  suelo: ([x, z]) => { if (abierto) cerrar(); if (piso.irA(x, z)) { piso.seguir(); ponerModo('seguir'); } },
  robot: (id) => { if (abierto === id) { piso.robots[id].celebrar(); sonar('hola'); } else abrir(id); },
  proyecto: (p) => abrir('pudu', { proyecto: p }),
  repo: (n) => abrir('rama', { repo: n }),
  alcancia: soloMio(() => { sonar('moneda'); abrir('chaucha'); const d = leer().ahorro; decir('chaucha', d.metas.length ? `La alcancía va en ${Math.round(progreso(d) * 100)}%.` : 'Está vacía. Crea una meta y la llenamos.'); }),
  tablon: soloMio((extra) => { const raiz = abrirCosa('tablon', 'Tablón', new Date().toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' }), buenosDias()); sesion = tablon.abrir(raiz, { ...manejo(), celebrar: () => { sonar('listo'); voz.textContent = ['¡Una menos!', '¡Eso, parce!', 'Filete.', 'Así se hace.'][Math.floor(Math.random() * 4)]; } }, extra); guardar((d) => { d.ultimoDia = hoy(); }); }),
  lienzo: soloMio(() => { cerrar(false); lienzoAbierto = true; piso.estado.punto = true; piso.volar('lienzo'); piso.acercarse('lienzo'); document.body.classList.add('en-lienzo'); abrirLienzo($('#lienzo'), { decir: (t) => avisarCorto(t), alPrompt: (t) => abrir('lorenzo', { idea: t }), alCerrar: () => { lienzoAbierto = false; piso.estado.punto = false; document.body.classList.remove('en-lienzo'); volverAMi(); } }); }),
  cafe: soloMio(() => { sonar('agua'); const van = piso.cafe(); if (!van.length) { const ya = Object.keys(piso.robots).find((i) => piso.robots[i].lugar === 'cafe'); if (ya) decir(ya, 'La mesa ya está llena. ¡Pero siempre cabe un cuento!'); return; } const [a, b] = deCafe(); setTimeout(() => decir(van[0], a, 5), 4200); if (van[1]) setTimeout(() => decir(van[1], b, 5), 7200); }),
  wilson: () => mimar(),
  jugarWilson() {
    const w = piso.wilson, n = leer().wilson.mimos, raiz = abrirCosa('jugarWilson', 'Wilson', 'Gato bicolor y jefe de personal', maullido(), `<p class="cifra"><span>Mimos recibidos</span><b>${n}</b></p><p>${n < 5 ? 'Te está conociendo. Acércale la mano con calma.' : n < 25 ? 'Ya te reconoce y levanta la cola cuando llegas.' : 'Eres su persona favorita. No lo va a admitir.'}</p><div class="destinos">${[['mimo', 'Acariciar'], ['come', 'Darle comida'], ['juega', 'Jugar con el ovillo'], ['duerme', 'Dejarlo dormir'], ['ven', 'Que me acompañe']].map(([k, t]) => `<button type="button" data-w="${k}">${t}</button>`).join('')}</div>`);
    raiz.onclick = (e) => { const k = e.target.closest('[data-w]')?.dataset.w; if (!k) return; w.ruta = []; if (k === 'mimo') { mimar(); raiz.querySelector('.cifra b').textContent = leer().wilson.mimos; } else if (k === 'ven') { piso.acompanar(180); cerrar(); decir('wilson', 'Mrrp. *te sigue*'); } else { piso.acompanar(0); w.poner(k, k === 'duerme' ? 40 : 12); sonar(k === 'come' ? 'agua' : 'gato'); voz.textContent = { come: 'Ñam, ñam. Aprobado.', juega: '*modo cazador activado*', duerme: 'Zzz… prrr…' }[k]; } };
  },
  yo: () => { const r = abrirCosa('yo', CONFIG.dueno, 'Desarrollador full stack y móvil', 'Un gusto. Esto es lo que hago.'); yo(r); r.addEventListener('click', (e) => { const o = e.target.closest('[data-o]')?.dataset.o; if (o) COSAS[o](); }); },
  contacto: () => contacto(abrirCosa('contacto', 'Contacto', CONFIG.dueno, '¿Conversamos?')),
  nota: () => nota(abrirCosa('nota', 'Deja una nota', 'Sugerencias y saludos', `Tu nota le llega directo a ${CONFIG.dueno}.`)),
  avisos: soloMio(() => {
    const raiz = abrirCosa('avisos', 'Avisos', 'Lo que necesita tu atención', 'Reviso esto por ti.');
    const pintar = () => { const l = avisos(); voz.textContent = l.length ? (l.length === 1 ? 'Hay una cosa por mirar.' : `Hay ${l.length} cosas por mirar.`) : 'Todo al día.'; raiz.innerHTML = l.length ? `<ul class="avisos">${l.map((a, i) => `<li class="${a.grave ? 'grave' : ''}"><div><b>${h(a.t)}</b><span>${h(a.s)}</span></div><button type="button" class="principal" data-ver="${i}">Ver</button><button type="button" data-visto="${h(a.id)}">Después</button></li>`).join('')}</ul><button type="button" class="ancho" data-todo="1">Silenciar todo por hoy</button>` : '<p class="consejo">Nada pendiente. Aquí aparecen tareas con fecha pasada, recordatorios, clientes por escribir, cobros y ofertas que te calzan.</p>'; raiz.onclick = (e) => { const { ver, visto: v, todo } = e.target.closest('button')?.dataset ?? {}; if (ver) { const [a, parte] = l[+ver].ir; manejo().pasar(a, { parte }); } if (v) { visto(v); pintar(); } if (todo) { visto(l.map((a) => a.id)); pintar(); } }; }; pintar();
  }),
  puerta() {
    if (puede()) { piso.irA(0, 0.4); return; } if (simula) { dejarDeSimular(); return; } if (!conClave()) { abrirPuerta().then(entrarAOficinas); return; }
    const raiz = abrirCosa('puerta', 'Oficinas', 'Solo personal', `Aquí trabaja ${CONFIG.dueno} con su equipo.`, `<p>Detrás de esta puerta están las oficinas. Si eres del equipo, entra con tu clave.</p><form><label class="campo">Clave<input name="c" type="password" required autocomplete="current-password"></label><button class="principal ancho" type="submit">Entrar</button></form><h3>¿Vienes de visita?</h3><div class="destinos"><button type="button" data-v="pudu">Recorrer el museo</button><button type="button" data-v="contacto">Contactar a ${h(CONFIG.dueno)}</button></div>`), f = raiz.querySelector('form');
    f.onsubmit = async (e) => { e.preventDefault(); const b = f.querySelector('button'); b.disabled = true; const ok = await abrirPuerta(f.c.value); b.disabled = false; if (ok) entrarAOficinas(); else { voz.textContent = 'Esa clave no abre.'; f.c.select(); } }; raiz.onclick = (e) => { const v = e.target.closest('[data-v]')?.dataset.v; if (v) manejo().pasar(v); };
  },
  archivador: soloMio(() => {
    const d = leer(), raiz = abrirCosa('archivador', 'Archivador', 'Entregas, respaldo y ajustes', entregas.length ? 'Esto se entregó en esta visita.' : 'Aquí guardo lo que entrega el equipo.', `<h3>Entregas</h3>${entregas.length ? entregas.map((e, i) => `<div class="entrega">${e.blob.type.startsWith('image/') ? `<img src="${e.url}" alt="">` : ''}<span>${h(e.nombre)}</span><button type="button" data-baja="${i}">Bajar</button></div>`).join('') + '<p class="nota corta">Se borran al cerrar la página.</p>' : `<p class="nota corta">Cuando un robot termine un archivo, queda aquí hasta que cierres la página. Van ${d.entregadas} en total.</p>`}
      <h3>Respaldo</h3><p>Tus tareas, clientes, cuentas y la pared de ideas viven solo en este navegador. Guarda una copia para llevarlos a otro equipo.</p><div class="fila"><button class="principal" type="button" data-a="guardar">Guardar copia</button><label class="boton">Cargar copia<input type="file" accept="application/json,.json"></label></div>
      <h3>Calidad de la imagen</h3><div class="grupo">${[['auto', 'Automática'], ['nitida', 'Nítida'], ['liviana', 'Liviana']].map(([k, t]) => `<button type="button" data-cal="${k}" aria-pressed="${(d.ajustes.calidad ?? 'auto') === k}">${t}</button>`).join('')}</div><p class="nota corta">Automática se ajusta a tu equipo. Nítida se ve mejor y exige más. Liviana sirve si algo va lento.</p><h3>Ajustes</h3><div class="destinos"><button type="button" data-a="persona">Cambiar de personaje</button><button type="button" data-a="visita">Ver como visita</button>${conClave() ? '<button type="button" data-a="salir">Cerrar mis oficinas en este equipo</button>' : ''}</div>
      <h3>Proteger mi puerta</h3>${conClave() ? '<p>La puerta pide clave. Para cambiarla, crea una huella nueva.</p>' : '<p>Hoy cualquiera puede pasar a las oficinas, aunque las vería vacías: tus datos no salen de este navegador. Si quieres que pida clave, crea su huella aquí.</p>'}<form class="linea"><input name="c" type="password" minlength="8" required placeholder="Clave nueva" aria-label="Clave nueva" autocomplete="new-password"><button type="submit">Crear huella</button></form><div id="h-r"></div>`);
    raiz.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b) return; if (b.dataset.baja) { const x = entregas[+b.dataset.baja]; bajar(x.nombre, x.blob); } const a = b.dataset.a; if (b.dataset.cal) { guardar((x) => { x.ajustes.calidad = b.dataset.cal; }); piso.calidad(b.dataset.cal); raiz.querySelectorAll('[data-cal]').forEach((q) => q.setAttribute('aria-pressed', q === b)); }
      if (a === 'guardar') { const l = await cargarLienzo(); bajar(`the-office-${hoy()}.json`, new Blob([JSON.stringify({ ...JSON.parse(respaldo()), lienzo: l })], { type: 'application/json' })); voz.textContent = 'Copia lista. Guárdala en un lugar tuyo.'; }
      if (a === 'persona') { cerrar(); elegir(true); } if (a === 'visita') simular(); if (a === 'salir') { salir(); cerrar(false); aplicarRol(); llegar(); }
    };
    raiz.querySelector('input[type=file]').onchange = async (e) => { try { const g = JSON.parse(await e.target.files[0].text()), { lienzo, ...resto } = g; restaurar(JSON.stringify({ ...resto, dueno: leer().dueno, persona: leer().persona })); if (Array.isArray(lienzo)) reemplazarLienzo(lienzo); voz.textContent = 'Todo volvió a su lugar.'; } catch (x) { voz.textContent = x instanceof SyntaxError ? 'Ese archivo no es un respaldo de The Office.' : x.message; } };
    raiz.querySelector('form').onsubmit = async (e) => { e.preventDefault(); const c = e.target.c.value; e.target.c.value = ''; const x = await crearHuella(c); raiz.querySelector('#h-r').innerHTML = `<p class="nota">Pega esta huella en <b>js/config.js</b>, en "puerta". No es tu clave y no permite recuperarla, así que puede ser pública.</p><p class="codigo">${x}</p>`; };
  }),
};
function entrarAOficinas() { simula = false; cerrar(false); aplicarRol(); piso.irA(0, 0.2); volverAMi(); sonar('campana'); setTimeout(() => decir(['tasa', 'birrete', 'pancha'][Math.floor(Math.random() * 3)], '¡Llegó el jefe!', 4), 1500); }
function simular() { simula = true; cerrar(false); aplicarRol(); llegar(); setTimeout(() => abrir('pudu'), 900); }
function dejarDeSimular() { simula = false; if (abierto) cerrar(false); aplicarRol(); llegar(); }
function llegar() { puede() ? piso.aparecer(0, -1.2, 0) : piso.aparecer(0, 19, Math.PI); ponerModo('seguir'); }

// --- Quién mira: dueño o visita ---
function aplicarRol() { const p = puede(); piso.abrirPaso(p); document.body.classList.toggle('visita', !p); $('#b-simula').hidden = !simula; for (const b of ['#b-avisos', '#b-archivo']) $(b).hidden = !p; pintarBarra(); refrescar(); }

// --- Al entrar solo se elige entre dos personajes ---
function elegir(cambiar) {
  const caja = $('#eleccion'); caja.innerHTML = `<div><h2>${cambiar ? '¿Con quién sigues?' : 'The Office'}</h2><p>${cambiar ? 'Todo lo demás queda igual.' : `El museo y las oficinas de ${h(CONFIG.dueno)}. Elige con quién entras.`}</p><div class="dos-p">${[['hombre', 'Hombre'], ['mujer', 'Mujer']].map(([k, t]) => `<button type="button" data-p="${k}"><img src="${caras[k]}" alt="" width="220" height="220"><b>${t}</b></button>`).join('')}</div></div>`; caja.hidden = false; caja.tabIndex = -1; caja.focus({ preventScroll: true });
  caja.onclick = (e) => { const k = e.target.closest('[data-p]')?.dataset.p; if (!k) return; guardar((d) => { d.persona = k; }); piso.poner(k); caja.hidden = true; sonar('hola'); if (!cambiar) recibir(true); };
}
function recibir(primera) {
  if (!puede()) { piso.robots.pudu.saluda = 3; decir('pudu', primera ? '¡Bienvenido a The Office! Soy tu guía.' : '¡Qué bueno verte de nuevo!', 6); if (primera) setTimeout(() => { if (!abierto) abrir('pudu'); }, 1300); return; }
  decir('wilson', 'Miau. *te estaba esperando*', 5); if (leer().ultimoDia !== hoy()) setTimeout(() => { if (!abierto && !lienzoAbierto) COSAS.tablon(); }, 1300);
}

// --- Avisos cortos y recordatorios que suenan ---
let quitaAviso = 0;
function avisarCorto(t, botones = [], seg = 6) { const a = $('#aviso'); a.replaceChildren(Object.assign(document.createElement('span'), { textContent: t }), ...botones.map(([n, f]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => { a.hidden = true; f(); }; return b; })); a.hidden = false; clearTimeout(quitaAviso); quitaAviso = setTimeout(() => { a.hidden = true; }, seg * 1000); }

// --- Estado de la oficina ---
let firma = '', firmaT = '';
function refrescar() {
  const d = leer(), p = puede(), lineas = p ? resumenCorto(d) : ['Recorre los proyectos', 'Conoce a quien los hizo', 'Cuéntame tu idea']; if (firmaT !== p + lineas.join('|')) { firmaT = p + lineas.join('|'); piso.anunciar(p ? 'Hoy' : 'Bienvenidos', lineas); } piso.llenar(p ? progreso(d.ahorro) : 0.6);
  if (p) { const n = avisos(d).length, t = prioridades(d).length, b = $('#b-avisos'); b.querySelector('i').textContent = n || ''; b.querySelector('i').hidden = !n; b.setAttribute('aria-label', n ? `Avisos: ${n}` : 'Avisos: ninguno'); $('#estado').textContent = t ? `${t} tarea${t > 1 ? 's' : ''} pendiente${t > 1 ? 's' : ''}` : 'Sin tareas pendientes'; } else $('#estado').textContent = `Museo de ${CONFIG.dueno}`;
  const r = p ? d.github.repos : [], f = JSON.stringify([p, r]); if (f !== firma) { firma = f; piso.plantar(r.map((x) => ({ nombre: x.nombre, salud: salud(x), alerta: (consejos(x)[0]?.peso ?? 0) >= 80 }))); }
}
const pintarPared = () => piso.lienzo.redibujar((x, w, a) => pintarLienzo(x, w, a));
const HORAS = [['real', 'Hora real'], ['dia', 'Día', 12], ['tarde', 'Tarde', 19.5], ['noche', 'Noche', 23]];
function ponerHora() { const m = HORAS.find((x) => x[0] === leer().ajustes.hora) ?? HORAS[0], a = new Date(), b = $('#b-hora'); piso.hora(m[2] ?? a.getHours() + a.getMinutes() / 60); b.lastElementChild.textContent = m[1]; b.setAttribute('aria-label', `Luz: ${m[1]}. Cambiar`); }
function alternarRadio() { const s = radio(), b = $('#b-radio'); piso.estado.musica = s; b.setAttribute('aria-pressed', s); }

// Cuando un robot visita a otro, conversan. A veces hablan de lo que de verdad está pasando.
function conversar(a, b) {
  if (!puede() || document.hidden) return; const d = leer(), n = (id) => EQUIPO[id].nombre; let par = null;
  if (Math.random() < 0.5) {
    const c = d.clientes.find((x) => x.estado === 'Cotizado'), t = prioridades(d)[0], m = d.ahorro.metas.find((x) => x.juntado < x.monto), g = d.github.repos.flatMap(consejos).sort((x, y) => y.peso - x.peso)[0];
    par = [['pancha', c && [`¿Supiste algo de ${c.n}?`, 'Todavía nada. Le escribimos esta semana.']], ['chaucha', m && [`Vamos en ${Math.round((m.juntado / m.monto) * 100)}% de «${m.nombre}».`, '¡Eso! Sin pedir empanadas hoy.']], ['rama', g && [`${g.repo} necesita cariño.`, 'Media horita y queda florecido.']], [a, t && [`¿Viste lo pendiente? «${t.texto.slice(0, 38)}${t.texto.length > 38 ? '…' : ''}»`, `Sí, ${n(a)}. Partamos por esa.`]]].find(([id, l]) => id === a && l)?.[1];
  }
  const [x, y] = par ?? dialogo(a, b); if (abierto !== a) decir(a, x, 4.6); setTimeout(() => { if (abierto !== b) decir(b, y, 4.8); }, 3600);
}
// Comentarios sueltos de quien esté a la vista.
function charla() {
  if (document.hidden || lienzoAbierto) return; if (!puede()) { if (abierto !== 'pudu') decir('pudu', ['¿Te muestro los proyectos?', 'Toca una vitrina y te cuento su historia.', 'El que se pierde aquí, encuentra algo.', '¿Tienes una idea dando vueltas?'][Math.floor(Math.random() * 4)]); return; }
  if (Math.random() < 0.15) { decir('wilson', maullido(), 3); return; } const l = Object.keys(EQUIPO).filter((i) => i !== abierto && i !== 'pudu' && !piso.robots[i].con && Math.hypot(piso.robots[i].x - piso.vista.x, piso.robots[i].z - piso.vista.z) < 15); if (l.length) decir(l[Math.floor(Math.random() * l.length)], piso.sueno() && Math.random() < 0.3 ? 'Ya es tarde. ¿Descansamos?' : dicho(), 5.5);
}

async function empezar() {
  try { await Promise.race([Promise.all(['800 40px "Bricolage Grotesque"', '700 25px Figtree'].map((f) => document.fonts.load(f))), new Promise((r) => setTimeout(r, 2500))]); } catch { /* sigue con la fuente del sistema */ }
  piso = crearPiso($('#mapa'), { persona: leer().persona || 'hombre', tocar: (que, dato) => COSAS[que]?.(dato), alCharlar: conversar, alFallar: () => fallar('Se perdió el contexto gráfico') }); caras = piso.retratos(); piso.calidad(leer().ajustes.calidad);
  if (location.search.includes('revision')) globalThis.villa = piso;
  for (const id of [...Object.keys(EQUIPO), 'wilson']) { const g = document.createElement('div'); g.className = 'globo'; flot.append(g); globos[id] = { el: g, hasta: 0 }; }
  const rotular = (o, t, f) => { const el = document.createElement('button'); el.type = 'button'; el.className = 'rotulo'; el.tabIndex = -1; el.style.visibility = 'hidden'; el.textContent = t; el.onclick = f; flot.append(el); rotulos.push({ ...o, el }); };
  for (const [k, t, pos, o] of [['tablon', 'Tablón', [-2.85, 4.1, -17], { fijo: 1 }], ['lienzo', 'Pared de ideas', [2.85, 4.1, -17], { fijo: 1 }], ['cafe', 'Café', [-3.9, 2.1, -2.9]], ['archivador', 'Archivador', [4.2, 2.1, -2]], ['yo', 'Quién soy', [-8.6, 3, 11], { museo: 1 }], ['contacto', 'Contacto', [6.6, 3, 11], { museo: 1 }], ['nota', 'Deja una nota', [10.4, 3, 11], { museo: 1 }]]) rotular({ pos, ...o }, t, () => COSAS[k]());
  for (const [i, p] of PROYECTOS.entries()) rotular({ pos: [VITRINAS[i].x, 3.7, VITRINAS[i].z], museo: 1 }, p.nombre, () => abrir('pudu', { proyecto: p.id })); for (const id in EQUIPO) rotular({ robot: id, sala: salaDe(id) }, EQUIPO[id].nombre, () => abrir(id)); rotular({ wilson: true }, 'Wilson', () => COSAS.jugarWilson());
  $('#estado').onclick = () => (puede() ? COSAS.tablon() : COSAS.yo()); $('#p-cerrar').onclick = () => cerrar(); $('#b-avisos').onclick = () => COSAS.avisos(); $('#b-archivo').onclick = () => COSAS.archivador(); $('#b-simula').onclick = dejarDeSimular; $('#b-radio').onclick = alternarRadio;
  $('#b-mapa').onclick = () => { if (abierto) cerrar(false); if (modo !== 'seguir') volverAMi(); else { piso.volar('mapa'); ponerModo('mapa'); } }; $('#b-hora').onclick = () => { const i = HORAS.findIndex((x) => x[0] === leer().ajustes.hora); guardar((d) => { d.ajustes.hora = HORAS[(i + 1) % 4][0]; }); ponerHora(); }; conectarMandos();
  // Soltar un archivo en cualquier parte se lo entrega a quien corresponde.
  addEventListener('dragover', (e) => { e.preventDefault(); panel.classList.add('encima'); }); addEventListener('dragleave', (e) => { if (!e.relatedTarget) panel.classList.remove('encima'); });
  addEventListener('drop', (e) => { e.preventDefault(); panel.classList.remove('encima'); const f = e.dataTransfer.files; if (!f.length || !puede() || lienzoAbierto) return; if (!sesion?.soltar) f[0].type.startsWith('image/') ? abrir('pixel', { parte: 'quitar' }) : abrir('lupa'); sesion.soltar(f); });
  let pend = 0, pendP = 0; piso.enCadaCuadro(ubicar); alCambiar(() => { clearTimeout(pend); pend = setTimeout(refrescar, 150); }); alCambiarLienzo(() => { clearTimeout(pendP); pendP = setTimeout(pintarPared, lienzoAbierto ? 1500 : 60); }); cargarLienzo().then(pintarPared); aplicarRol(); ponerHora(); setInterval(() => { ponerHora(); refrescar(); }, 60000); setInterval(charla, 11000);
  vigilarReloj((t) => { sonar('campana'); avisarCorto(t ? `25 minutos en «${t.slice(0, 40)}». Toma un descanso.` : '25 minutos. Toma un descanso.', [['Cerrar', () => {}]], 20); }); vigilarRecordatorios((r) => { if (!esDueno()) return; sonar('campana'); setTimeout(() => sonar('campana'), 1400); avisarCorto(r.texto, [['Listo', () => listo(r.id)], ['En 10 min', () => posponer(r.id, 10)]], 60); });
  await (puede() ? piso.iniciar(0, -1.2, 0) : piso.iniciar(0, 19, Math.PI)); ponerModo('seguir'); setTimeout(() => { $('#carga').classList.add('fuera'); if (!leer().persona) elegir(); else recibir(false); }, 500);
}
empezar().catch(fallar);
