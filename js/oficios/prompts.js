// Lorenzo: se le habla o escribe una idea y la devuelve como prompt para el área elegida.
import { leer, guardar, id, h, copiar, entregar, bajar } from '../datos.js';
import { AREAS, traducir, sugerir, respuestas, afinar } from './traducir.js';
import { Rec, FALLA, escucha, usaPropio, listoPropio, seArregla, ofrecer } from '../oido.js';
const palabras = (t) => t.trim().split(/\s+/).filter(Boolean).length;
const IAS = { claude: ['Claude', 'https://claude.ai/new?q='], chatgpt: ['ChatGPT', 'https://chatgpt.com/?q='] };

export default {
  abrir(raiz, robot, extra = {}) {
    const b = leer().promptBorrador ?? {}, o = { idea: '', area: '', dadas: {}, corto: false, idioma: 'español', preguntar: true, ...b, ...(extra.idea ? { idea: extra.idea, area: '', dadas: {} } : {}) };
    let elegida = !!o.area, amano = false, oido = null, texto = '', reloj;
    if (!AREAS[o.area]) o.area = '';
    raiz.innerHTML = `<label class="campo">Tu idea, como te salga<textarea id="l-i" rows="5" maxlength="6000" placeholder="Quiero una app para que los clientes de una cafetería pidan desde el celular, moderna, con fotos, y no quiero que tengan que registrarse…">${h(o.idea)}</textarea></label>
      ${Rec ? '<button type="button" class="micro" id="l-m"><i></i><span>Decirla en voz alta</span></button><div id="l-o"></div>' : '<p class="nota corta">Este navegador no permite usar el micrófono aquí. Ábrelo en Chrome, Edge o Safari para dictar.</p>'}
      <h3>¿Para qué área?</h3><div class="chips" id="l-a">${Object.entries(AREAS).map(([k, a]) => `<button type="button" data-area="${k}">${a.t}</button>`).join('')}</div>
      <div id="l-r"></div><h3>Mis prompts guardados</h3><div id="l-g"></div>`;
    const $ = (s) => raiz.querySelector(s), campo = $('#l-i'), recordar = () => { clearTimeout(reloj); reloj = setTimeout(() => guardar((d) => { d.promptBorrador = { ...o, area: elegida ? o.area : '' }; }), 500); };

    // Las preguntas se rellenan con lo que ya se entendió; al cambiar de área se conserva la idea.
    function preguntas() {
      const A = AREAS[o.area], r = respuestas(o.area, o.idea, o.dadas[o.area]);
      return A.pregunta.map(([k, t, ops], i) => {
        const v = r[k], leido = v && o.dadas[o.area]?.[k] === undefined;
        const c = Array.isArray(ops) ? `<select data-k="${k}"><option value="">Sin definir</option>${ops.map((x) => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>` : `<input data-k="${k}" id="l-k${i}" maxlength="160" value="${h(v)}" placeholder="${h(ops)}">`;
        return `<label class="campo">${t}${leido ? ' <small class="leido">lo saqué de tu idea</small>' : ''}${c}</label>`;
      }).join('');
    }
    const faltan = () => { const r = respuestas(o.area, o.idea, o.dadas[o.area]); return AREAS[o.area].pregunta.filter(([k]) => !r[k]).length; };
    function armar() { if (amano) return; texto = traducir(o.area, o.idea, o.dadas[o.area], o); const s = $('#l-s'); if (s) { s.value = texto; s.style.height = 'auto'; s.style.height = `${Math.min(520, s.scrollHeight + 4)}px`; } estado(); }
    function estado() { const e = $('#l-e'); if (!e) return; const f = faltan(); e.textContent = amano ? 'Lo editaste a mano. Tus cambios se mantienen.' : f ? `Está listo para usar. Responde ${f === 1 ? 'la pregunta que falta' : `las ${f} que faltan`} y saldrá más preciso.` : 'Completo. No le falta nada.'; $('#l-v').classList.toggle('oculto', !amano); }
    function marcar() { raiz.querySelectorAll('[data-area]').forEach((x) => { x.setAttribute('aria-pressed', x.dataset.area === o.area); }); }
    function pintar() {
      const hay = palabras(o.idea) >= 4; if (!elegida) o.area = hay ? sugerir(o.idea) ?? 'otra' : ''; marcar(); amano = false; const c = $('#l-r');
      if (!hay || !o.area) { c.innerHTML = `<p class="consejo">${hay ? 'Elige un área.' : 'Cuéntame un poco más, con unas cuatro palabras ya puedo empezar.'} Después cambias de área y ves la misma idea escrita para cada una.</p>`; return; }
      c.innerHTML = `${elegida ? '' : `<p class="nota corta">Me sonó a <b>${AREAS[o.area].t}</b>. Si no es, toca otra.</p>`}<h3>Afina la idea</h3>${preguntas()}
        <h3>Tu prompt</h3><div class="grupo"><button type="button" data-l="0" aria-pressed="${!o.corto}">Completo</button><button type="button" data-l="1" aria-pressed="${o.corto}">Corto</button></div>
        <textarea id="l-s" class="salida" rows="12" spellcheck="false" aria-label="Prompt listo"></textarea><p class="nota corta" id="l-e" aria-live="polite"></p>
        <div class="fila fin"><button type="button" class="principal" data-h="copiar">Copiar prompt</button><button type="button" data-h="guardar">Guardar</button><button type="button" class="oculto" id="l-v" data-h="volver">Volver a armarlo</button></div>
        <h3>Llevarlo a una IA</h3><div class="dos">${Object.entries(IAS).map(([k, [n]]) => `<button type="button" data-ia="${k}">Usar en ${n}</button>`).join('')}</div><button type="button" class="ancho" data-h="afinar" style="margin-top:8px">Pedirle a Claude que lo mejore</button><p class="nota corta">Se abre en otra pestaña con el prompt escrito, y también queda copiado.</p>
        <details><summary>Opciones</summary>${o.area === 'imagen' ? '' : `<label class="campo">Que responda en<select id="l-d">${['español', 'inglés', 'portugués'].map((x) => `<option ${x === o.idioma ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label class="marca"><input type="checkbox" id="l-q" ${o.preguntar ? 'checked' : ''}> Que me pregunte si le falta algo</label>`}<button type="button" data-h="bajar">Bajar como archivo .md</button></details>`;
      armar();
    }
    function guardados() { const l = leer().prompts; $('#l-g').innerHTML = l.length ? `<ul class="lista">${l.map((p) => `<li><button type="button" class="abre" data-abre="${p.id}"><b>${h(p.titulo)}</b><small>${AREAS[p.area]?.t ?? 'Prompt'}</small></button><button type="button" data-cop="${p.id}">Copiar</button><button type="button" data-quita="${p.id}" aria-label="Borrar ${h(p.titulo)}">×</button></li>`).join('')}</ul>` : '<p class="nota corta">Los que guardes quedan aquí para usarlos otra vez.</p>'; }
    const valor = () => $('#l-s')?.value.trim() ?? '';
    const llevar = (ia, t) => { navigator.clipboard?.writeText(t).catch(() => {}); const [n, u] = IAS[ia], q = encodeURIComponent(t); open(q.length < 7000 ? u + q : u.replace(/\?q=$/, ''), '_blank', 'noopener'); robot.decir(q.length < 7000 ? `Se abre en ${n}. ¡Suerte!` : `Es largo: quedó copiado. Pégalo en ${n}.`); };
    function dictar() {
      const m = $('#l-m'), pone = (s) => { m.classList.toggle('vivo', s); m.lastElementChild.textContent = s ? 'Te escucho. Toca para terminar' : 'Decirla en voz alta'; robot.trabajar(s); };
      if (oido) { oido.fin(); return; } const activar = () => ofrecer($('#l-o'), () => { robot.decir('Listo. Ahora sí te escucho.'); dictar(); }); if (usaPropio() && !listoPropio()) { activar(); return; } $('#l-o').replaceChildren(); const antes = campo.value.trim(); pone(true); robot.decir('Dale, te escucho.');
      oido = escucha({ idioma: 'es-CL', silencio: 7000, alTexto: (t) => { campo.value = [antes, t].filter(Boolean).join(antes ? '. ' : ''); }, alError: (e) => { robot.decir(FALLA[e] ?? 'No pude escucharte. Puedes escribirla.'); if (seArregla(e)) activar(); }, alEstado: (x) => { if (x === 'escribe') m.lastElementChild.textContent = 'Escribiendo lo que dijiste…'; }, alFin: ({ texto: t }) => { oido = null; pone(false); if (t) { o.idea = campo.value; pintar(); recordar(); robot.decir('Listo. Así te entendí.'); robot.celebrar(); } } });
    }
    let espera; campo.oninput = () => { o.idea = campo.value; recordar(); clearTimeout(espera); espera = setTimeout(pintar, 450); };
    raiz.onclick = (e) => {
      const x = e.target.closest('button'); if (!x) return; const { area, l, h: que, ia, abre, cop, quita } = x.dataset; if (x.id === 'l-m') dictar();
      if (area) { o.area = area; elegida = true; pintar(); recordar(); robot.decir(palabras(o.idea) >= 4 ? `Así suena para ${AREAS[area].t}.` : 'Buena. Ahora cuéntame la idea.'); }
      if (l !== undefined) { o.corto = l === '1'; amano = false; raiz.querySelectorAll('[data-l]').forEach((q) => q.setAttribute('aria-pressed', q === x)); armar(); recordar(); }
      if (que === 'copiar') { copiar(valor(), x); robot.entregar(); } if (que === 'volver') { amano = false; armar(); } if (ia) llevar(ia, valor()); if (que === 'afinar') llevar('claude', afinar(valor()));
      if (que === 'guardar' && valor()) { const t = traducirTitulo(o.idea); guardar((d) => { d.prompts = [{ id: id(), titulo: t, area: o.area, idea: o.idea, dadas: o.dadas[o.area] ?? {}, texto: valor() }, ...d.prompts].slice(0, 60); }); guardados(); robot.entregar(); robot.decir('Guardado. Lo tienes abajo.'); }
      if (que === 'bajar') { const f = new Blob([valor()], { type: 'text/markdown;charset=utf-8' }); entregar(`prompt-${o.area}.md`, f); bajar(`prompt-${o.area}.md`, f); }
      const g = leer().prompts.find((p) => p.id === (abre ?? cop)); if (cop && g) copiar(g.texto, x);
      if (abre && g) { o.idea = campo.value = g.idea; o.area = g.area; elegida = true; o.dadas = { ...o.dadas, [g.area]: { ...g.dadas } }; pintar(); $('#l-s').value = g.texto; if (g.texto !== texto) { amano = true; estado(); } raiz.parentElement.scrollTop = 0; recordar(); }
      if (quita) { guardar((d) => { d.prompts = d.prompts.filter((p) => p.id !== quita); }); guardados(); }
    };
    raiz.addEventListener('input', (e) => { const t = e.target; if (t.dataset.k) { (o.dadas[o.area] ??= {})[t.dataset.k] = t.value; t.closest('label').querySelector('.leido')?.remove(); amano = false; armar(); recordar(); } if (t.id === 'l-s') { amano = true; estado(); } if (t.id === 'l-d') { o.idioma = t.value; amano = false; armar(); recordar(); } if (t.id === 'l-q') { o.preguntar = t.checked; amano = false; armar(); recordar(); } });
    pintar(); guardados(); return { cerrar: () => { oido?.corta(); clearTimeout(espera); robot.trabajar(false); } };
  },
};
const traducirTitulo = (t) => { const s = t.replace(/\s+/g, ' ').trim().replace(/^(?:eh |bueno |pues )*(?:quiero|necesito|me gustaría)(?: que| hacer| crear)? /i, ''); return (s.charAt(0).toUpperCase() + s.slice(1)).slice(0, 60) + (s.length > 60 ? '…' : ''); };
