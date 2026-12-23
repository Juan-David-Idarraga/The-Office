// Quitar fondos: automático, tocando el objeto o borrando un fondo de un solo color. Todo pasa en este equipo.
import { entregar, bajar, h, mesa } from '../datos.js';
const MOVIL = /android|iphone|ipad|mobile/i.test(navigator.userAgent ?? '') || (/Mac/.test(navigator.platform ?? '') && navigator.maxTouchPoints > 1);
let obrero, cuenta = 0, enMano = null; const espera = new Map();
function pedir(m, pasa = [], avance) {
  if (!obrero) {
    obrero = new Worker(new URL('../cortador.worker.js', import.meta.url), { type: 'module' }); enMano = null;
    obrero.onmessage = ({ data }) => { const p = espera.get(data.id); if (data.avance !== undefined) { p?.avance?.(data.avance); return; } espera.delete(data.id); data.error ? p?.no(new Error(data.error)) : p?.si(data); };
    obrero.onerror = (e) => { for (const p of espera.values()) p.no(new Error(e.message || 'No pude abrir mis herramientas.')); espera.clear(); obrero = null; };
  }
  return new Promise((si, no) => { const id = ++cuenta; espera.set(id, { si, no, avance }); obrero.postMessage({ id, ...m }, pasa); });
}
export const lienzo = (w, alto) => { const c = document.createElement('canvas'); c.width = w; c.height = alto; return c; };
const aLienzo = (d, w, alto) => { const c = lienzo(w, alto); c.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(d, w, alto), 0, 0); return c; };
async function abrir(archivo) {
  const bmp = await createImageBitmap(archivo, { imageOrientation: 'from-image' }).catch(() => { throw new Error('No pude abrir esa imagen. Prueba con JPG, PNG o WebP.'); });
  const k = Math.min(1, (MOVIL ? 1600 : 2400) / Math.max(bmp.width, bmp.height)), foto = lienzo(Math.max(1, Math.round(bmp.width * k)), Math.max(1, Math.round(bmp.height * k))), x = foto.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, foto.width, foto.height); bmp.close(); return { foto, clave: ++cuenta };
}
// La foto viaja una vez al ayudante; después basta con su clave.
async function cortar(p, m, avance) { let extra = {}, pasa = []; if (enMano !== p.clave || !obrero) { const imagen = await createImageBitmap(p.foto); extra = { imagen }; pasa = [imagen]; } const t = pedir({ ...m, ...extra, clave: p.clave, chico: MOVIL }, pasa, avance); enMano = p.clave; const r = await t; if (r.nada) return null; const w = p.foto.width, a = p.foto.height; return { mascara: aLienzo(r.alfa, w, a), limpia: aLienzo(r.color, w, a), cubre: r.cubre, parejo: r.parejo }; }
export async function recortar(archivo, avance) { const p = await abrir(archivo), r = await cortar(p, { que: 'auto' }, avance); return { ...p, ...r }; }
export function silueta({ foto, limpia, mascara }) { const c = lienzo(foto.width, foto.height), x = c.getContext('2d'); x.drawImage(limpia ?? foto, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(mascara, 0, 0); return c; }
export function limites(c) {
  const k = Math.min(1, 300 / Math.max(c.width, c.height)), w = Math.ceil(c.width * k), alto = Math.ceil(c.height * k), m = lienzo(w, alto), x = m.getContext('2d'); x.drawImage(c, 0, 0, w, alto);
  const d = x.getImageData(0, 0, w, alto).data; let a = w, b = alto, e = 0, f = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const px = ((i - 3) / 4) % w, py = Math.floor((i - 3) / 4 / w); if (px < a) a = px; if (px > e) e = px; if (py < b) b = py; if (py > f) f = py; }
  return e < a ? null : { x: a / k, y: b / k, w: (e - a + 1) / k, h: (f - b + 1) / k };
}
export const aPng = (c) => new Promise((si) => c.toBlob(si, 'image/png'));
const calco = (c) => { const n = lienzo(c.width, c.height); n.getContext('2d').drawImage(c, 0, 0); return n; };

export default {
  abrir(raiz, robot) {
    let piezas = [], actual = 0, modo = 'auto', pincel = null, quita = false, ocupado = false, vivo = true, fondo = 'cuadros';
    raiz.innerHTML = `
      <label class="soltar"><input type="file" accept="image/*" multiple><b>Pásame tus fotos</b><span>Arrástralas, pégalas o toca aquí</span></label>
      <div class="oculto" id="f-trabajo">
        <div class="visor"><canvas></canvas><p aria-live="polite"></p></div><div class="tira"></div>
        <div class="grupo" id="f-modo"><button type="button" data-modo="auto">Automático</button><button type="button" data-modo="tocar">Tocar objeto</button><button type="button" data-modo="liso">Fondo liso</button></div>
        <p class="nota corta" id="f-guia"></p>
        <div class="fila oculto" id="f-toca"><button type="button" data-quita="0">Conservar</button><button type="button" data-quita="1">Quitar</button><button type="button" data-cero="1">Partir de cero</button></div>
        <div class="oculto" id="f-liso"><label class="campo">Cuánto borrar<input type="range" min="8" max="110" value="34" id="f-tol"></label><label class="marca"><input type="checkbox" id="f-hue" checked> Borrar también los huecos de adentro</label></div>
        <h3>Retoque</h3><div class="fila" id="f-pincel"><button data-pincel="borrar" type="button">Borrar</button><button data-pincel="recuperar" type="button">Recuperar</button><button data-des="1" type="button">Deshacer</button><input type="range" min="6" max="120" value="34" aria-label="Tamaño del pincel"></div>
        <div class="fila"><span>Ver sobre:</span>${[['cuadros', 'Cuadros'], ['blanco', 'Blanco'], ['negro', 'Negro']].map(([k, t]) => `<button type="button" data-ver="${k}">${t}</button>`).join('')}</div>
        <div class="fila fin"><button class="principal" id="f-bajar" type="button">Bajar PNG</button><button id="f-fondo" type="button">Ponerle fondo</button><button id="f-todas" type="button">Bajar todas</button></div>
      </div>
      <p class="nota">Tus fotos no salen de este equipo. La primera vez bajo mis herramientas y tardo un poco más.</p>`;
    const $ = (s) => raiz.querySelector(s), lona = $('.visor canvas'), aviso = $('.visor p'), pieza = () => piezas[actual], nombre = (p) => p.archivo.name.replace(/\.[^.]+$/, '') + '-sin-fondo.png';
    const GUIA = { auto: 'Busco solo el motivo principal.', tocar: 'Toca en la foto lo que quieres conservar. Si toma de más o de menos, toca otra vez el mismo punto.', liso: 'Para logos, capturas y productos sobre un color parejo.' };
    function pintar() {
      const p = pieza(); $('#f-trabajo').classList.toggle('oculto', !piezas.length); if (!p) return; const m = !!p.mascara;
      const marca = (s, f) => raiz.querySelectorAll(s).forEach((b) => b.setAttribute('aria-pressed', f(b.dataset))); marca('[data-pincel]', (d) => d.pincel === pincel); marca('[data-modo]', (d) => d.modo === modo); marca('[data-quita]', (d) => (d.quita === '1') === quita); marca('[data-ver]', (d) => d.ver === fondo);
      $('#f-guia').textContent = p.consejo && modo === 'auto' ? p.consejo : GUIA[modo]; $('#f-toca').classList.toggle('oculto', modo !== 'tocar'); $('#f-liso').classList.toggle('oculto', modo !== 'liso'); $('#f-bajar').disabled = $('#f-fondo').disabled = !m; $('[data-des]').disabled = !p.pasos?.length; $('#f-todas').classList.toggle('oculto', piezas.filter((x) => x.mascara).length < 2);
      $('.tira').innerHTML = piezas.length > 1 ? piezas.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === actual}" aria-label="${h(x.archivo.name)}"><img src="${x.mini}" alt=""></button>`).join('') : '';
      aviso.textContent = p.error ?? p.estado ?? ''; aviso.hidden = !aviso.textContent; lona.className = `${fondo} ${pincel || modo === 'tocar' ? 'pinta' : ''}`; dibujar();
    }
    function dibujar() {
      const p = pieza(); if (!p?.foto) { lona.width = 4; lona.height = 3; return; } if (lona.width !== p.foto.width || lona.height !== p.foto.height) { lona.width = p.foto.width; lona.height = p.foto.height; } const c = lona.getContext('2d'); c.clearRect(0, 0, lona.width, lona.height);
      // Al tocar objetos se ve la foto completa, con lo descartado apagado, para poder señalar lo que falta.
      if (modo === 'tocar' && !pincel) { c.drawImage(p.foto, 0, 0); c.fillStyle = 'rgba(20,24,36,.72)'; c.fillRect(0, 0, lona.width, lona.height); } else if (!p.mascara) { c.globalAlpha = 0.5; c.drawImage(p.foto, 0, 0); c.globalAlpha = 1; } if (p.mascara) c.drawImage(silueta(p), 0, 0);
    }
    const guardarPaso = (p) => { (p.pasos ??= []).push([p.mascara && calco(p.mascara), p.limpia]); if (p.pasos.length > 8) p.pasos.shift(); };
    const progreso = (p, t) => (v) => { const n = v < 1 ? `Bajando herramientas, ${Math.round(v * 100)}%` : t; if (p.estado !== n) { p.estado = n; if (p === pieza()) { aviso.textContent = n; aviso.hidden = false; } } };
    async function hacer(p, m, texto) { p.estado = texto; p.error = null; robot.trabajar(true); pintar(); try { const r = await cortar(p, m, progreso(p, texto)); p.estado = null; return r; } catch (e) { p.estado = null; p.error = e.message; return null; } finally { robot.trabajar(false); if (vivo) pintar(); } }
    async function automatico(p) {
      const r = await hacer(p, { que: 'auto' }, 'Buscando el motivo…'); if (!r) return false; guardarPaso(p); Object.assign(p, { mascara: r.mascara, limpia: r.limpia }); const raro = r.cubre < 0.006 || r.cubre > 0.96;
      p.consejo = raro ? 'No distinguí un motivo claro. Prueba "Tocar objeto" y señálalo.' : r.parejo > 0.93 ? 'El fondo es de un solo color. Si quedó algún resto, prueba "Fondo liso".' : 'Si faltó o sobró algo, usa "Tocar objeto" para señalarlo.'; if (raro && p === pieza()) modo = 'tocar'; if (vivo) pintar(); return !raro;
    }
    async function borrarLiso(p) { if (!p || p.estado) return; const r = await hacer(p, { que: 'liso', tol: +$('#f-tol').value, huecos: $('#f-hue').checked }, 'Borrando el color…'); if (r) { guardarPaso(p); Object.assign(p, { mascara: r.mascara, limpia: r.limpia }); pintar(); } }
    async function señalar(p, x, y) {
      if (p.estado) return; const u = p.toque, cerca = u && Math.hypot(u.x - x, u.y - y) < p.foto.width * 0.035 && u.quita === quita; p.toque = { x, y, quita, n: cerca ? u.n + 1 : 0, base: cerca ? u.base : p.mascara && calco(p.mascara) };
      const r = await hacer(p, { que: 'tocar', punto: [x, y], cual: p.toque.n }, 'Mirando ese objeto…'); if (!r) { if (!p.error) robot.decir('Ahí no distinguí un objeto. Prueba en otro punto.'); return; }
      guardarPaso(p); const m = lienzo(p.foto.width, p.foto.height), c = m.getContext('2d'); if (p.toque.base) c.drawImage(p.toque.base, 0, 0); c.globalCompositeOperation = quita ? 'destination-out' : 'source-over'; c.drawImage(r.mascara, 0, 0); if (quita) { const e = Math.max(2, m.width * 0.007); for (let i = 0; i < 12; i++) c.drawImage(r.mascara, Math.cos(i * 0.524) * e, Math.sin(i * 0.524) * e); } /* se lleva también el borde */  if (!quita) { const l = calco(p.limpia ?? p.foto), k = l.getContext('2d'), s = silueta({ foto: p.foto, limpia: r.limpia, mascara: r.mascara }); k.drawImage(s, 0, 0); p.limpia = l; } p.mascara = m; pintar(); robot.decir(quita ? 'Fuera.' : 'Lo tengo.');
    }
    async function recibir(lista) {
      const nuevas = [...lista].filter((a) => a.type.startsWith('image/')).slice(0, 20).map((archivo) => ({ archivo, mini: URL.createObjectURL(archivo), estado: 'En la fila…' })); if (!nuevas.length) { robot.decir('Necesito una imagen: JPG, PNG o WebP.'); return; }
      actual = piezas.length; modo = 'auto'; pincel = null; piezas.push(...nuevas); pintar(); if (ocupado) return; ocupado = true; let bien = 0;
      for (let i = 0; i < piezas.length && vivo; i++) { const p = piezas[i]; if (p.foto || p.error) continue; robot.decir(piezas.length > 1 ? `Voy en la foto ${i + 1} de ${piezas.length}.` : 'Déjame ver… ya casi.'); try { Object.assign(p, await abrir(p.archivo)); if (await automatico(p)) bien++; } catch (e) { p.error = e.message; p.estado = null; pintar(); } }
      ocupado = false; if (!vivo) return; robot.decir(bien ? '¡Listo! Acércate a mirar los bordes.' : 'Señálame tú el objeto y lo recorto.'); if (bien) robot.celebrar();
    }
    raiz.querySelector('input[type=file]').onchange = (e) => { recibir(e.target.files); e.target.value = ''; };
    const pegar = (e) => { if (e.clipboardData?.files.length) recibir(e.clipboardData.files); }; document.addEventListener('paste', pegar);
    raiz.onclick = (e) => {
      const b = e.target.closest('button'), p = pieza(); if (!b) return; const d = b.dataset;
      if (d.modo) { modo = d.modo; pincel = null; pintar(); if (modo === 'liso') borrarLiso(p); if (modo === 'auto' && !p.estado) automatico(p); } if (d.pincel) { pincel = pincel === d.pincel ? null : d.pincel; pintar(); } if (d.i) { actual = +d.i; pintar(); } if (d.ver) { fondo = d.ver; pintar(); } if (d.quita) { quita = d.quita === '1'; pintar(); }
      if (d.cero) { guardarPaso(p); p.mascara = lienzo(p.foto.width, p.foto.height); p.limpia = null; p.toque = null; quita = false; pintar(); } if (d.des && p.pasos?.length) { const [m, l] = p.pasos.pop(); p.mascara = m; p.limpia = l; p.toque = null; pintar(); }
    };
    $('#f-tol').onchange = $('#f-hue').onchange = () => borrarLiso(pieza());
    $('#f-fondo').onclick = () => { const p = pieza(); mesa.recorte = silueta(p); mesa.nombre = p.archivo.name.replace(/\.[^.]+$/, ''); robot.pasar('poner'); };
    $('#f-bajar').onclick = async () => { const p = pieza(), b = await aPng(silueta(p)); entregar(nombre(p), b); bajar(nombre(p), b); robot.entregar(); robot.decir('Aquí tienes. También quedó en el archivador.'); };
    $('#f-todas').onclick = async () => { for (const p of piezas.filter((x) => x.mascara)) { const b = await aPng(silueta(p)); entregar(nombre(p), b); bajar(nombre(p), b); await new Promise((r) => setTimeout(r, 350)); } robot.entregar(); robot.decir('Van todas. También están en el archivador.'); };
    // Pincel sobre la máscara. Se dibuja una vez por cuadro aunque el mouse avise más seguido.
    let ultimo = null, pedido = 0; const en = (e) => { const r = lona.getBoundingClientRect(), k = lona.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k, k]; };
    const trazo = (e) => { const p = pieza(); if (!pincel || !p?.mascara) return; const [x, y, k] = en(e), c = p.mascara.getContext('2d'); c.save(); c.globalCompositeOperation = pincel === 'borrar' ? 'destination-out' : 'source-over'; c.lineCap = 'round'; c.lineWidth = $('#f-pincel input').value * k; c.beginPath(); c.moveTo(ultimo?.x ?? x, ultimo?.y ?? y); c.lineTo(x + 0.01, y); c.stroke(); c.restore(); ultimo = { x, y }; pedido ||= requestAnimationFrame(() => { pedido = 0; dibujar(); }); };
    lona.onpointerdown = (e) => { const p = pieza(); if (!p?.foto) return; if (pincel) { if (!p.mascara) return; guardarPaso(p); lona.setPointerCapture(e.pointerId); ultimo = null; trazo(e); } else if (modo === 'tocar') { const [x, y] = en(e); señalar(p, x, y); } }; lona.onpointermove = (e) => { if (e.buttons && pincel) trazo(e); }; lona.onpointerup = () => { if (ultimo) { ultimo = null; pintar(); } };
    return { soltar: recibir, cerrar: () => { vivo = false; document.removeEventListener('paste', pegar); piezas.forEach((p) => URL.revokeObjectURL(p.mini)); } };
  },
};
