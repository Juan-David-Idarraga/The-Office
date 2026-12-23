// Catalejo: mira las bolsas de trabajo que permiten leer sus avisos y los ordena según el perfil.
// Consulta directo desde el navegador, sin claves ni servidor, y siempre enlaza al aviso original.
import { leer, guardar, id, hoy, h, copiar } from '../datos.js';
import { enDias } from './seguimiento.js';
import { leerOferta, comparar, respaldo } from './curriculum.js';
import { PERFIL } from '../perfil.js';
import { CONFIG } from '../config.js';

const CLAVE = 'the-office-ofertas', HORA = 36e5, DIA = 864e5;
const tx = (v, i) => (typeof v === 'string' ? v : v?.[i] || v?.es || v?.en || '');
const lista = (l, y) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${y} ${l.at(-1)}`);
const TIPOS = { proyecto: 'Por proyecto', media: 'Media jornada', completa: 'Jornada completa', todas: 'Todas' };
const TIPO = { freelance: 'Freelance', contrato: 'Por contrato', media: 'Media jornada', completa: 'Jornada completa', practica: 'Práctica', '?': 'Jornada sin indicar' };
export const plano = (html) => { const d = new DOMParser().parseFromString(String(html ?? ''), 'text/html'); d.querySelectorAll('script,style').forEach((x) => x.remove()); d.querySelectorAll('li').forEach((x) => x.prepend('\n- ')); d.querySelectorAll('p,div,br,h1,h2,h3,h4,ul,ol').forEach((x) => x.after('\n')); return d.body.textContent.replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim(); };
// ¿Contratan desde Chile? Un lugar vacío o mundial sirve; una lista cerrada de otros países, no.
export const aptaDesdeChile = (l) => !l || /anywhere|worldwide|global|remoto|latam|latin america|south america|\bamericas\b|chile/i.test(l);
const plata = (a, b, m, per) => { const n = (x) => Math.round(x).toLocaleString('es-CL'); if (!a && !b) return ''; return `${m || 'USD'} ${a && b && a !== b ? `${n(a)} a ${n(b)}` : n(a || b)}${{ hour: ' por hora', hourly: ' por hora', month: ' al mes', monthly: ' al mes', year: ' al año', yearly: ' al año', annual: ' al año' }[String(per ?? '').toLowerCase()] ?? ''}`; };
const json = async (u) => { const c = new AbortController(), r = setTimeout(() => c.abort(), 20000); try { const x = await fetch(u, { signal: c.signal }); if (!x.ok) throw new Error(x.status); return await x.json(); } finally { clearTimeout(r); } };

const FUENTES = {
  gob: { nombre: 'Get on Board', casa: 'https://www.getonbrd.com', cada: 2 * HORA, async traer() {
    const base = 'https://www.getonbrd.com/api/v0/', ex = 'expand=["company","modality"]', us = [1, 2, 3].map((p) => `${base}categories/programming/jobs?per_page=50&page=${p}&${ex}`); us.push(`${base}categories/mobile-developer/jobs?per_page=50&${ex}`, `${base}search/jobs?query=freelance&per_page=50&${ex}`);
    const r = await Promise.allSettled(us.map(json)); if (r.every((x) => x.status === 'rejected')) throw r[0].reason;
    return r.flatMap((x) => x.value?.data ?? []).map((j) => { const a = j.attributes, m = String(a.modality?.data?.id ?? ''), ps = (a.countries ?? []).join(', '); return { id: 'gob-' + j.id, t: a.title, e: a.company?.data?.attributes?.name ?? '', d: [a.projects, a.functions && 'Funciones\n' + plano(a.functions), a.description && 'Requisitos\n' + plano(a.description), a.desirable && 'Deseables\n' + plano(a.desirable)].filter(Boolean).map((v, i) => (i ? v : plano(v))).join('\n\n'), u: j.links?.public_url, tipo: { 1: 'completa', 2: 'media', 3: 'freelance', 4: 'practica' }[m] ?? '?', lugar: a.remote ? 'Remoto' : ps, zona: a.remote_modality === 'remote_local' ? 'Solo desde algunos países: revísalo en el aviso' : '', f: a.published_at * 1000, sal: plata(a.min_salary, a.max_salary, 'USD', 'month') }; }).filter((o) => /remoto|chile/i.test(o.lugar));
  } },
  jobicy: { nombre: 'Jobicy', casa: 'https://jobicy.com', cada: 3 * HORA, async traer() { const r = await json('https://jobicy.com/api/jobs?industry=engineering&count=100'); return (r.jobs ?? []).map((j) => { const k = [].concat(j.jobType ?? []).join(' '); return { id: 'jcy-' + j.id, t: plano(j.jobTitle), e: plano(j.companyName), d: plano(j.jobDescription), u: j.url, tipo: /freelance/i.test(k) ? 'freelance' : /contract|temporary/i.test(k) ? 'contrato' : /part/i.test(k) ? 'media' : /intern/i.test(k) ? 'practica' : 'completa', lugar: plano([].concat(j.jobGeo ?? []).join(', ')), f: Date.parse(j.pubDate), sal: plata(+j.salaryMin, +j.salaryMax, j.salaryCurrency, j.salaryPeriod) }; }); } },
  remotive: { nombre: 'Remotive', casa: 'https://remotive.com', cada: 7 * HORA, async traer() { const r = await json('https://remotive.com/api/remote-jobs'); return (r.jobs ?? []).filter((j) => /software|devops|data|qa|design|product/i.test(j.category)).map((j) => ({ id: 'rmt-' + j.id, t: plano(j.title), e: plano(j.company_name), d: plano(j.description), u: j.url, tipo: { freelance: 'freelance', contract: 'contrato', part_time: 'media', internship: 'practica', full_time: 'completa' }[j.job_type] ?? '?', lugar: j.candidate_required_location, f: Date.parse(j.publication_date + 'Z'), sal: j.salary || '' })); } },
  wwr: { nombre: 'We Work Remotely', casa: 'https://weworkremotely.com', cada: 4 * HORA, async traer() { const x = await fetch('https://weworkremotely.com/categories/remote-programming-jobs.rss'); if (!x.ok) throw new Error(x.status); const d = new DOMParser().parseFromString(await x.text(), 'text/xml'), q = (i, k) => i.getElementsByTagName(k)[0]?.textContent.trim() ?? ''; return [...d.getElementsByTagName('item')].map((i) => { const [e, ...t] = q(i, 'title').split(': '), k = q(i, 'type'); return { id: 'wwr-' + q(i, 'link').split('/').pop(), t: t.join(': ') || e, e: t.length ? e : '', d: plano(q(i, 'description')), u: q(i, 'link'), tipo: /contract/i.test(k) ? 'contrato' : /full/i.test(k) ? 'completa' : '?', lugar: q(i, 'region'), f: Date.parse(q(i, 'pubDate')), sal: '' }; }); } },
};
// Sitios sin acceso abierto: se abren con el filtro puesto y la oferta se pega a mano.
const APARTE = [['Workana', 'https://www.workana.com/es/jobs?category=it-programming&language=es'], ['Freelancer', 'https://www.freelancer.cl/jobs/'], ['Upwork', 'https://www.upwork.com/nx/search/jobs/?q=react&sort=recency'], ['LinkedIn', 'https://www.linkedin.com/jobs/search/?keywords=desarrollador&location=Chile&f_JT=C&sortBy=DD']];
const ALERTAS = [
  [/telegram|fuera de la plataforma|por fuera de|off[- ]?platform|outside (of )?(the )?platform/i, 'Quieren seguir por fuera. Ahí pierdes la protección del pago.'],
  [/(paga|pagar|abona|dep[oó]sit|deposit|pay|fee).{0,34}(inscripci|registr|capacitaci|training|para empezar|to start|to get started)/i, 'Piden que pagues tú para trabajar. Suele ser estafa.'],
  [/(prueba|test|muestra|sample|trial).{0,26}(gratis|sin pago|sin remuner|no remunerad|free|unpaid)/i, 'Piden trabajo gratis de prueba. Ofrece mostrar proyectos ya hechos.'],
  [/(solo|only|100%).{0,12}(comisi|commission|equity)|participaci[oó]n en (las )?ganancias|revenue share/i, 'El pago depende de ventas o ganancias futuras.'],
  [/(clon|clone|igual a|como|like|similar a|similar to) (de )?(uber|airbnb|rappi|facebook|instagram|tiktok|amazon|mercado ?libre|whatsapp)/i, 'Piden algo parecido a una app gigante. Define el alcance antes de dar precio.'],
  [/urgente|hoy mismo|para ayer|\basap\b|urgent/i, 'Hay apuro. Acuerda por escrito qué entra en ese plazo.'],
];
export const alertas = (t) => ALERTAS.filter(([r]) => r.test(t)).map((x) => x[1]);

let caja = null;
const cache = () => { if (!caja) { try { caja = JSON.parse(localStorage.getItem(CLAVE)); } catch { /* sin almacenamiento */ } if (!Array.isArray(caja?.l)) caja = { f: {}, l: [] }; } return caja; };
const perfil = (dueno) => leer().curriculum ?? (dueno ? PERFIL : null);
function puntuar(o, p) {
  const a = leerOferta(`${o.t}\n${o.d}`), c = p ? comparar(p, a) : { si: [], no: [], puntaje: 0 }, dura = (k) => !['Trabajo en equipo', 'Comunicación', 'Resolución de problemas', 'Liderazgo', 'Autonomía'].includes(k.n); const si = c.si.filter(dura), no = c.no.filter(dura), n = si.length + no.length;
  o.p = n < 2 ? null : c.puntaje; o.si = si.map((k) => k.n).slice(0, 9); o.no = no.sort((x, y) => y.peso - x.peso).map((k) => k.n).slice(0, 6); o.i = a.idioma; o.anios = a.anios;
  const alto = /\b(senior|sr\.?|staff|principal|lead|l[ií]der|architect|arquitecto|head|manager)\b/i.test(o.t) && !/semi/i.test(o.t); o.alto = alto; o.orden = (o.p ?? 30) + ({ freelance: 14, contrato: 9, media: 6 }[o.tipo] ?? 0) - (alto ? 22 : 0) - Math.max(0, a.anios - 3) * 5 + (/junior|trainee|semi/i.test(o.t) ? 8 : 0) - Math.min(14, (Date.now() - o.f) / DIA / 2) + (o.i === 'es' ? 6 : 0); return o;
}
async function actualizar(dueno, aviso) {
  const c = cache(), toca = Object.entries(FUENTES).filter(([k, v]) => Date.now() - (c.f[k] ?? 0) > v.cada), fallan = []; if (!toca.length) return { fallan, nuevas: 0 }; const antes = new Set(c.l.map((o) => o.id)), p = perfil(dueno); let fuera = 0, nuevas = 0;
  await Promise.all(toca.map(async ([k, v]) => { try { const l = (await v.traer()).filter((o) => o.t && /^https:\/\//.test(o.u ?? '')), ok = l.filter((o) => aptaDesdeChile(o.lugar)); fuera += l.length - ok.length; const m = new Map(ok.map((o) => [o.id, o])); let i = 0; for (const o of m.values()) { o.s = k; o.d = o.d.slice(0, 3200); puntuar(o, p); if (!antes.has(o.id)) nuevas++; if (++i % 12 === 0) await new Promise((r) => setTimeout(r)); } c.l = c.l.filter((o) => o.s !== k).concat([...m.values()]); c.f[k] = Date.now(); aviso?.(); } catch { fallan.push(v.nombre); } }));
  c.fuera = fuera || c.fuera; c.l = c.l.filter((o) => Date.now() - c.f[o.s] < DIA * 1.5); try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch { /* sin espacio: queda en memoria */ } return { fallan, nuevas };
}
// Para el tablón: lo mejor que hay hoy sin volver a consultar.
export function mejores() { const d = leer(), ya = new Set([...d.descartadas, ...d.postulaciones.map((x) => x.oferta)]); return cache().l.filter((o) => o.p >= 60 && !o.alto && !ya.has(o.id) && Date.now() - cache().f[o.s] < DIA).sort((a, b) => b.orden - a.orden); }

export function proponer(o, p, nombre) {
  const E = o.i === 'en', r = p && respaldo([o.t, ...o.si].join(', ') + ' ' + o.d.slice(0, 700), p), t = r && tx(r.e.titulo, E ? 'en' : 'es').split(','), logro = r && tx(r.e.logros, E ? 'en' : 'es').split('\n')[0], si = o.si.slice(0, 4), no = o.no.slice(0, 2), l = [];
  if (E) { l.push(`Hi${o.e ? ` ${o.e} team` : ''},`, `I read ${o.t ? `your posting for "${o.t}"` : 'your project'} and I would like to help.`); if (r) l.push(`${r.pleno ? 'I have worked on something close to it' : 'A project of mine you can use as reference'}: ${t[0].trim()},${t.slice(1).join(',')}. ${logro}`); if (si.length) l.push(`I already work with ${lista(si, 'and')}.${no.length ? ` I have not used ${lista(no, 'or')} in a project yet, and I prefer to say it upfront.` : ''}`); l.push('I suggest starting with a small first delivery, with a clear scope and date, so you can review real progress every week.', `My work: ${CONFIG.portafolio}`, 'Would a 15-minute call this week work for you?', nombre); }
  else { l.push(`Hola${o.e ? `, equipo de ${o.e}` : ''}:`, `Leí ${o.t ? `su aviso "${o.t}"` : 'su proyecto'} y me gustaría ayudarles.`); if (r) l.push(`${r.pleno ? 'He trabajado en algo parecido' : 'Un trabajo mío que sirve de referencia'}: ${t[0].trim()},${t.slice(1).join(',')}. ${logro}`); if (si.length) l.push(`Ya trabajo con ${lista(si, /^i(?!a)/i.test(si.at(-1)) ? 'e' : 'y')}.${no.length ? ` Todavía no he usado ${lista(no, 'ni')} en un proyecto, y prefiero decirlo desde el principio.` : ''}`); l.push('Propongo partir con una primera entrega corta, con alcance y fecha claros, para que revisen avances reales cada semana.', `Mi trabajo: ${CONFIG.portafolio}`, '¿Les acomoda una llamada de 15 minutos esta semana?', nombre); }
  return l.join('\n\n');
}
const hace = (f) => { const n = Math.floor((Date.now() - f) / DIA); return !(f > 0) ? '' : n < 1 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`; };

export default {
  abrir(raiz, robot) {
    let paso = 'buscar', tipo = 'proyecto', cuantas = 10, vista = null, vivo = true, mirando = false, pegada = '', borrador = ''; const nombre = CONFIG.dueno, p = () => perfil(robot.dueno);
    raiz.innerHTML = `<div class="grupo"><button type="button" data-p="buscar">Buscar</button><button type="button" data-p="pegar">Pegar una</button><button type="button" data-p="mias">Mis postulaciones</button></div><div id="o-c"></div>`; const C = raiz.querySelector('#o-c'), $ = (s) => raiz.querySelector(s);
    const va = (o) => tipo === 'todas' || (tipo === 'proyecto' ? ['freelance', 'contrato'].includes(o.tipo) : o.tipo === tipo);
    const visibles = () => { const f = new Set(leer().descartadas), y = new Set(leer().postulaciones.map((x) => x.oferta)); return cache().l.filter((o) => va(o) && !f.has(o.id) && !y.has(o.id)).sort((a, b) => b.orden - a.orden); };
    const calza = (o) => (o.p === null || !p() ? '' : `<span class="ficha${o.p >= 60 ? ' ok' : ''}">Calza ${o.p}%</span>`), donde = (o) => FUENTES[o.s]?.nombre ?? 'Aviso pegado';
    const tarjeta = (o) => `<article class="oferta"><h4>${h(o.t)}</h4><p>${h([o.e, o.lugar || 'Remoto', hace(o.f)].filter(Boolean).join(' · '))}</p><p class="pista"><span class="ficha">${TIPO[o.tipo]}</span>${calza(o)}${o.sal ? `<span class="ficha">${h(o.sal)}</span>` : ''}</p><div class="fila"><button type="button" class="principal" data-ver="${h(o.id)}">Ver</button><button type="button" data-no="${h(o.id)}">No me sirve</button><small>En ${donde(o)}</small></div></article>`;
    function buscar() {
      const l = visibles(), c = cache(), n = (k) => { const g = tipo; tipo = k; const r = visibles().length; tipo = g; return r; }, ult = Math.max(0, ...Object.values(c.f));
      C.innerHTML = `<div class="chips" style="margin-top:14px">${Object.entries(TIPOS).map(([k, v]) => `<button type="button" data-t="${k}" aria-pressed="${k === tipo}">${v}${c.l.length ? ` ${n(k)}` : ''}</button>`).join('')}</div>${mirando ? '<p class="consejo">Mirando el horizonte…</p>' : ''}${l.slice(0, cuantas).map(tarjeta).join('') || (mirando ? '' : `<p class="consejo">${c.l.length ? 'Hoy no hay avisos de este tipo. Prueba con otro, o pega uno que hayas visto.' : 'No pude leer los avisos desde aquí. Revisa tu conexión, o pega una oferta que hayas visto.'}</p>`)}${l.length > cuantas ? `<button type="button" class="ancho" data-mas="1">Ver ${Math.min(10, l.length - cuantas)} más</button>` : ''}
        ${c.l.length ? `<p class="nota">Leí ${lista(Object.entries(FUENTES).filter(([k]) => c.f[k]).map(([, v]) => `<a href="${v.casa}" target="_blank" rel="noopener">${v.nombre}</a>`), 'y')} ${ult ? hace(ult) : ''}. ${c.fuera ? `Dejé fuera ${c.fuera} que solo ${c.fuera === 1 ? 'contrata' : 'contratan'} en otros países.` : ''}</p>` : ''}
        <h3>Míralas tú</h3><p class="nota corta">Estos sitios no dan acceso abierto a sus avisos. Te los abro con el filtro puesto; si algo te gusta, pégamelo.</p><div class="fila">${APARTE.map(([n2, u]) => `<a class="boton" target="_blank" rel="noopener" href="${h(u)}">${n2}</a>`).join('')}</div>`;
    }
    function detalle(o) {
      const al = alertas(o.d), P = p(); C.innerHTML = `<button type="button" data-vuelve="1" style="margin-top:14px">Volver</button><article class="idea"><h3 class="grande">${h(o.t || 'Oferta pegada')}</h3><p>${h([o.e, o.lugar, o.sal].filter(Boolean).join(' · '))}</p><p class="pista">${o.s ? `<span class="ficha">${TIPO[o.tipo]}</span>` : ''}${calza(o)}${o.alto ? '<span class="ficha">Piden senior</span>' : ''}${o.anios > 2 ? `<span class="ficha">${o.anios} años</span>` : ''}</p>${o.zona ? `<p class="nota corta">${h(o.zona)}.</p>` : ''}
        ${P && o.si.length ? `<h4>Lo que ya tienes</h4><p class="pista">${o.si.map((x) => `<span class="ficha ok">${h(x)}</span>`).join('')}</p>` : ''}${P && o.no.length ? `<h4>Lo que piden y no está en tu perfil</h4><p class="pista">${o.no.map((x) => `<span class="ficha">${h(x)}</span>`).join('')}</p>` : ''}</article>
        ${al.length ? `<h3>Ojo con esto</h3><ul class="consejos">${al.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
        ${o.s ? `<details><summary>Leer un resumen del aviso</summary><p class="previo">${h(o.d.slice(0, 700))}${o.d.length > 700 ? '…' : ''}</p></details>` : ''}
        <div class="destinos"><button type="button" class="principal" data-x="propuesta">Escribir mi propuesta</button><button type="button" data-x="cv">Currículum para esta oferta</button>${o.u ? `<a class="boton" target="_blank" rel="noopener" href="${h(o.u)}">Ver el aviso en ${donde(o)}</a>` : ''}</div><div id="o-p"></div><div class="fila"><button type="button" data-x="guarda">Guardar</button><button type="button" data-x="tasa">Calcular mi precio</button></div>`;
      if (borrador) propuesta(o);
    }
    function propuesta(o) { borrador ||= proponer(o, p(), nombre); $('#o-p').innerHTML = `<h3>Tu propuesta</h3><p class="nota corta">Es un borrador con datos de tu perfil. Agrega una frase que solo podría ser para ellos.</p><textarea rows="15" id="o-t" aria-label="Tu propuesta">${h(borrador)}</textarea><div class="fila fin"><button type="button" class="principal" data-x="copia">Copiar</button><button type="button" data-x="lista">Ya postulé</button></div>`; }
    function anotar(o, estado) { guardar((d) => { let x = d.postulaciones.find((y) => y.oferta === o.id); if (!x) d.postulaciones.unshift(x = { id: id(), oferta: o.id, t: o.t || 'Oferta pegada', e: o.e, u: o.u ?? '', s: donde(o), estado, f: hoy() }); else x.estado = estado; if (estado === 'Postulada') { x.f = hoy(); x.prox = enDias(5); } }); }
    function pegar() { C.innerHTML = `<p style="margin-top:14px">Copia el texto completo del proyecto en Workana o donde lo viste. Te digo si calza, si algo huele raro y te dejo la propuesta lista.</p><label class="campo">Oferta<textarea rows="10" id="o-o" placeholder="Pega aquí el proyecto">${h(pegada)}</textarea></label><button type="button" class="principal ancho" data-x="analiza">Analizar</button>`; }
    function pintar() { raiz.querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === paso)); vista ? detalle(vista) : paso === 'buscar' ? buscar() : pegar(); }
    async function mirar() { mirando = true; robot.trabajar(true); pintar(); const r = await actualizar(robot.dueno, () => { if (vivo && paso === 'buscar' && !vista) buscar(); }); mirando = false; robot.trabajar(false); if (!vivo) return; if (paso === 'buscar' && !vista) buscar(); const n = mejores().length; robot.decir(!cache().l.length ? 'Hay neblina. No alcancé a ver ningún aviso.' : r.fallan.length ? `Vi casi todo. Hoy no respondió ${lista(r.fallan, 'ni')}.` : n ? `¡Tierra a la vista! ${n === 1 ? 'Hay una que te calza' : `Hay ${n} que te calzan`} bien.` : 'Miré todo el horizonte. Hoy está tranquilo.'); if (r.nuevas) robot.celebrar(); }
    raiz.oninput = (e) => { if (e.target.id === 'o-o') pegada = e.target.value; if (e.target.id === 'o-t') borrador = e.target.value; };
    raiz.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, arriba = () => { raiz.parentElement.scrollTop = 0; };
      if (d.p === 'mias') { robot.pasar('tablon', { parte: 'seguimiento', ver: 'oferta' }); return; } if (d.p) { paso = d.p; vista = null; borrador = ''; pintar(); } if (d.t) { tipo = d.t; cuantas = 10; buscar(); } if (d.mas) { cuantas += 10; buscar(); } if (d.vuelve) { vista = null; borrador = ''; pintar(); arriba(); }
      if (d.ver) { vista = cache().l.find((o) => o.id === d.ver); borrador = ''; pintar(); arriba(); } if (d.no) { guardar((x) => { x.descartadas.unshift(d.no); x.descartadas.length = Math.min(400, x.descartadas.length); }); buscar(); }
      if (d.x === 'analiza') { if (pegada.trim().length < 40) { robot.decir('Pégame el texto completo, con lo que piden.'); return; } const a = leerOferta(pegada); vista = puntuar({ id: 'mia-' + id(), t: a.cargo, e: a.empresa, d: pegada.trim(), u: '', tipo: '?', lugar: '', f: Date.now(), sal: '' }, p()); pintar(); arriba(); robot.decir(alertas(pegada).length ? 'La leí. Hay algo que deberías mirar antes.' : 'La leí completa. Mira si te conviene.'); }
      if (d.x === 'propuesta') { propuesta(vista); $('#o-p').scrollIntoView({ block: 'start', behavior: 'smooth' }); } if (d.x === 'copia') copiar($('#o-t').value, b);
      if (d.x === 'lista') { anotar(vista, 'Postulada'); robot.decir('¡Buen viento! En unos días te recuerdo preguntar.'); robot.celebrar(); robot.pasar('tablon', { parte: 'seguimiento', ver: 'oferta' }); return; } if (d.x === 'guarda') { anotar(vista, 'Guardada'); b.disabled = true; b.textContent = 'Guardada'; robot.decir('Queda en tu bitácora.'); }
      if (d.x === 'cv') robot.pasar('birrete', { oferta: `${vista.t}\n${vista.e ? `Empresa: ${vista.e}\n` : ''}${vista.d}` }); if (d.x === 'tasa') robot.pasar('tasa');
    };
    pintar(); mirar(); return { cerrar() { vivo = false; robot.trabajar(false); } };
  },
};
