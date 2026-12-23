import { leer, guardar, crearTarea, h } from '../datos.js';

const API = 'https://api.github.com'; let clave = ''; // la clave vive solo en memoria: se borra al cerrar la pestaña
async function pedir(ruta) {
  const r = await fetch(API + ruta, { headers: { Accept: 'application/vnd.github+json', ...(clave && { Authorization: `Bearer ${clave}` }) } });
  if (r.status === 404) return null; if (r.status === 401) throw new Error('GitHub no aceptó esa clave. Revisa que siga vigente.');
  if (r.status === 403 || r.status === 429) throw new Error('GitHub me pidió descansar. Vuelve a intentar en una hora o usa una clave de lectura.');
  if (!r.ok) throw new Error('GitHub no respondió bien. Prueba de nuevo.'); return r.json();
}
export const dias = (f) => Math.floor((Date.now() - new Date(f)) / 864e5);
// Cada consejo tiene un peso: el más alto va primero.
export function consejos(r) {
  const c = [], n = r.nombre;
  if (r.accion === 'failure') c.push([100, `Arreglar la última Action que falló en ${n}`, 'La última ejecución automática terminó con error.']);
  if (!r.leeme) c.push([80, `Escribir el README de ${n}`, 'Sin README nadie entiende qué hace ni cómo probarlo.']);
  if (!r.descripcion) c.push([60, `Agregar descripción a ${n}`, 'Es lo primero que se lee en tu perfil.']);
  if (r.abiertos) c.push([55, `Revisar ${r.abiertos} pendiente${r.abiertos > 1 ? 's' : ''} en ${n}`, 'Tiene issues o pull requests abiertos.']);
  if (dias(r.subido) > 90) c.push([45, `Decidir qué hacer con ${n}`, `Lleva ${dias(r.subido)} días sin cambios: retomarlo o archivarlo.`]);
  if (!r.sitio && !r.privado && r.leeme) c.push([35, `Poner un enlace de demo en ${n}`, 'Un proyecto que se puede abrir convence más.']);
  if (!r.temas && !r.privado) c.push([20, `Agregar temas a ${n}`, 'Ayudan a que lo encuentren al buscar.']);
  return c.map(([peso, tarea, porque]) => ({ peso, tarea, porque, repo: n })).sort((a, b) => b.peso - a.peso);
}
export const salud = (r) => Math.max(0.12, Math.min(1, 1 - Math.max(0, dias(r.subido) - 14) / 160)) * (r.accion === 'failure' ? 0.75 : 1);

export async function revisar(usuario, avisar = () => {}) {
  const lista = clave ? await pedir('/user/repos?affiliation=owner&sort=pushed&per_page=100') : await pedir(`/users/${encodeURIComponent(usuario)}/repos?sort=pushed&per_page=100`);
  if (!lista) throw new Error('No encontré a esa persona en GitHub.');
  const vivos = lista.filter((r) => !r.fork && !r.archived).slice(0, 12), out = [];
  for (const [i, r] of vivos.entries()) {
    avisar(i + 1, vivos.length); const base = `/repos/${r.full_name}`, [l, a] = await Promise.all([pedir(base + '/readme').catch(() => undefined), pedir(base + '/actions/runs?per_page=1').catch(() => null)]);
    out.push({ nombre: r.name, url: r.html_url, descripcion: r.description, sitio: r.homepage, temas: r.topics?.length ?? 0, privado: r.private, lenguaje: r.language, abiertos: r.open_issues_count, subido: r.pushed_at, leeme: l === undefined ? true : !!l && l.size > 150, accion: a?.workflow_runs?.[0]?.conclusion ?? null });
  }
  guardar((d) => { d.github = { usuario: clave && lista[0] ? lista[0].owner.login : usuario, repos: out, revisado: Date.now() }; }); return out;
}

export default {
  abrir(raiz, robot, { repo } = {}) {
    raiz.innerHTML = `
      <form class="linea" id="g-f"><input name="u" placeholder="Tu usuario de GitHub" aria-label="Usuario de GitHub" autocomplete="off" autocapitalize="off" spellcheck="false" value="${h(leer().github.usuario)}"><button class="principal" type="submit">Revisar</button></form>
      <details><summary>Incluir mis repositorios privados</summary><p>Crea una clave <b>de solo lectura</b> en GitHub: Settings → Developer settings → Fine-grained tokens. Dale permiso <b>Read-only</b> a Metadata, Contents, Issues, Pull requests y Actions, con vencimiento corto.</p><label class="campo">Clave de lectura<input id="g-c" type="password" autocomplete="off" placeholder="github_pat_…"></label><p class="nota">No la guardo: se borra al cerrar esta pestaña y solo viaja a GitHub.</p></details>
      <div id="g-res"></div>`;
    const $ = (s) => raiz.querySelector(s);
    function pintar() {
      const g = leer().github; if (!g.repos.length) { $('#g-res').innerHTML = ''; return; }
      const todos = g.repos.flatMap(consejos).sort((a, b) => b.peso - a.peso), vistos = new Set(), guia = todos.filter((c) => !vistos.has(c.repo) && vistos.add(c.repo)).slice(0, 4), orden = repo ? [...g.repos].sort((a, b) => (b.nombre === repo) - (a.nombre === repo)) : g.repos;
      const boton = (c) => `<button type="button" data-t="${h(c.tarea)}" data-r="${h(c.repo)}">Al tablón</button>`;
      $('#g-res').innerHTML = `${guia.length ? `<h3>Por dónde seguir</h3><ol class="guia">${guia.map((c) => `<li><div><b>${h(c.tarea)}</b><span>${h(c.porque)}</span></div>${boton(c)}</li>`).join('')}</ol>` : '<p class="consejo">Todo en orden. Tu huerto está precioso.</p>'}
        <h3>Tu huerto</h3>${orden.map((r) => { const cs = consejos(r), d = dias(r.subido); return `<details class="repo" ${r.nombre === repo ? 'open' : ''}><summary><i style="--v:${salud(r)}"></i><b>${h(r.nombre)}</b><span>${d < 1 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`}</span></summary><p>${h(r.descripcion ?? 'Sin descripción.')}</p><p class="nota">${[r.privado ? 'Privado' : 'Público', r.lenguaje, r.abiertos ? `${r.abiertos} abiertos` : '', r.accion === 'success' ? 'Action correcta' : r.accion === 'failure' ? 'Action fallida' : ''].filter(Boolean).map(h).join(' · ')}</p>${cs.slice(0, 3).map((c) => `<div class="consejo-repo"><span>${h(c.tarea)}</span>${boton(c)}</div>`).join('')}<a href="${h(r.url)}" target="_blank" rel="noreferrer">Abrir en GitHub</a></details>`; }).join('')}
        <p class="nota">Revisado ${new Date(g.revisado).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' })}</p>`;
    }
    $('#g-f').onsubmit = async (e) => {
      e.preventDefault(); const u = e.target.u.value.trim().replace(/^@|^https?:\/\/github\.com\//g, '').replace(/\/.*$/, ''); clave = $('#g-c').value.trim(); if (!u && !clave) { robot.decir('Dime tu usuario y salgo a mirar el huerto.'); return; }
      const b = e.target.querySelector('button'); b.disabled = true; robot.trabajar(true); robot.decir('Voy al huerto, dame un momento.');
      try { const r = await revisar(u, (i, n) => { b.textContent = `${i} de ${n}`; }); const mal = r.filter((x) => consejos(x)[0]?.peso >= 80).length; robot.decir(!r.length ? 'No vi repositorios públicos por ahí.' : mal ? `${mal} planta${mal > 1 ? 's necesitan' : ' necesita'} cuidado. Te digo por dónde partir.` : '¡Qué huerto más sano!'); pintar(); }
      catch (x) { robot.decir(x instanceof TypeError ? 'No pude salir a internet desde aquí. En la versión publicada en GitHub Pages sí funciona.' : x.message); }
      b.disabled = false; b.textContent = 'Revisar'; robot.trabajar(false);
    };
    $('#g-res').onclick = (e) => { const b = e.target.closest('[data-t]'); if (b) { robot.decir(crearTarea(b.dataset.t, { proyecto: b.dataset.r }) ? 'Anotado en tu tablón.' : 'Eso ya está en tu tablón.'); b.textContent = 'Anotado'; b.disabled = true; } };
    pintar(); return {};
  },
};
