import { entregar, bajar, copiar, crearTarea, h } from '../datos.js';

let motor, avance = () => {};
const url = (r) => new URL('../../' + r, import.meta.url).href;
async function preparar() {
  motor ??= (async () => {
    const T = (await import('../../vendor/tesseract.esm.min.js')).default;
    return T.createWorker('spa', 1, { workerPath: url('js/lector.worker.js'), workerBlobURL: false, corePath: url('vendor'), langPath: url('modelos'), logger: (m) => m.status === 'recognizing text' && avance(m.progress) });
  })();
  try { return await motor; } catch (e) { motor = undefined; throw e; }
}
// Deja la hoja en grises, con buen tamaño y contraste, para que las letras se lean mejor.
function limpiar(fuente, w, alto) {
  const k = Math.min(3, Math.max(1, 1900 / Math.max(w, alto))) * Math.min(1, 2800 / Math.max(w, alto)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(alto * k);
  const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(fuente, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, hist = new Uint32Array(256);
  for (let i = 0; i < p.length; i += 4) { const g = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) | 0; p[i] = g; hist[g]++; }
  const n = p.length / 4; let a = 0, b = 255, s = 0; while (s < n * 0.01) s += hist[a++]; s = 0; while (s < n * 0.05) s += hist[b--];
  const media = hist.reduce((t, v, i) => t + v * i, 0) / n, inv = media < 95;
  for (let i = 0; i < p.length; i += 4) { let g = Math.max(0, Math.min(255, ((p[i] - a) / Math.max(1, b - a)) * 255)); if (inv) g = 255 - g; p[i] = p[i + 1] = p[i + 2] = g; }
  x.putImageData(d, 0, 0); return c;
}
async function paginas(archivo) {
  if (archivo.type === 'application/pdf' || /\.pdf$/i.test(archivo.name)) {
    const pdf = await import('../../vendor/pdf.min.mjs'); pdf.GlobalWorkerOptions.workerSrc = url('vendor/pdf.worker.min.mjs');
    const doc = await pdf.getDocument({ data: await archivo.arrayBuffer() }).promise, out = [];
    for (let i = 1; i <= Math.min(doc.numPages, 15); i++) out.push(async () => {
      const pag = await doc.getPage(i), t = (await pag.getTextContent()).items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('').trim(); if (t.length > 40) return { texto: t };
      const v = pag.getViewport({ scale: 2.2 }), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; await pag.render({ canvasContext: c.getContext('2d'), canvas: c, viewport: v }).promise; return { lienzo: limpiar(c, c.width, c.height) };
    });
    out.total = doc.numPages; return out;
  }
  const b = await createImageBitmap(archivo, { imageOrientation: 'from-image' }).catch(() => { throw new Error('No pude abrir ese archivo. Leo JPG, PNG, WebP y PDF.'); }); return [async () => ({ lienzo: limpiar(b, b.width, b.height) })];
}
// Quita manchas que el lector confunde con letras y arregla arrobas mal leídas.
export function ordenar(d) {
  const bs = d.blocks?.map((b) => b.paragraphs.map((p) => p.lines.filter((l) => { const n = (l.text.match(/[\p{L}\d]/gu) ?? []).length; if (n < l.text.replace(/\s/g, '').length * 0.55) return false; return n > 7 || (n > 1 && l.confidence > 60); }).map((l) => l.text.trim()).join('\n')).filter(Boolean).join('\n')).filter(Boolean);
  return (bs?.length ? bs.join('\n\n') : d.text.trim()).replace(/([a-z\d._-]+)[Q©€](?=[a-z\d-]+\.(?:cl|com|net|org|es)\b)/g, '$1@');
}
// Lee una sola imagen y devuelve su texto. La usa el estudio para pasar en limpio la carta de un local.
export async function leerFoto(archivo, alAvanzar) { const m = await preparar(); avance = alAvanzar ?? (() => {}); const [p] = await paginas(archivo), r = await p(); if (r.texto) return r.texto; return ordenar((await m.recognize(r.lienzo, {}, { text: true, blocks: true })).data); }
const PISTAS = [['Montos', /\$\s?\d{1,3}(?:[.\s]\d{3})+|\$\s?\d+/g], ['Fechas', /\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{1,2} de [a-záéíóú]+(?: de(?:l)? \d{4})?/gi], ['RUT', /\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b/g], ['Correos', /[\w.+-]+@[\w-]+\.[\w.]+/g], ['Teléfonos', /\+?56\s?9\s?\d{4}\s?\d{4}|\b9\s?\d{4}\s?\d{4}\b/g]];

export default {
  abrir(raiz, robot) {
    let ocupado = false, base = 'texto';
    raiz.innerHTML = `
      <label class="soltar"><input type="file" accept="image/*,application/pdf"><b>Pásame el documento</b><span>Foto, escaneo o PDF</span></label>
      <div class="avance oculto"><i></i><span></span></div>
      <div class="oculto" id="t-listo">
        <label class="campo">Texto encontrado<textarea rows="11" spellcheck="false"></textarea></label>
        <div id="t-pistas"></div>
        <div class="fila fin"><button class="principal" id="t-copiar" type="button">Copiar texto</button><button id="t-bajar" type="button">Bajar .txt</button><button id="t-tarea" type="button">Crear tarea</button></div>
      </div>
      <p class="nota">Leo letra impresa en español. Con letra manuscrita me equivoco bastante, así que revisa siempre montos y nombres.</p>`;
    const $ = (s) => raiz.querySelector(s), area = $('textarea');
    const pistas = () => { $('#t-pistas').innerHTML = PISTAS.map(([n, r]) => [n, [...new Set(area.value.match(r) ?? [])].slice(0, 8)]).filter(([, v]) => v.length).map(([n, v]) => `<p class="pista"><b>${n}</b>${v.map((x) => `<button type="button" data-copia="${h(x)}">${h(x)}</button>`).join('')}</p>`).join(''); };
    async function recibir(lista) {
      const a = lista[0]; if (!a || ocupado) return; ocupado = true; base = a.name.replace(/\.[^.]+$/, ''); robot.trabajar(true); robot.decir('A ver qué dice aquí…'); $('#t-listo').classList.add('oculto'); $('.avance').classList.remove('oculto');
      const barra = (v, t) => { $('.avance i').style.width = v * 100 + '%'; $('.avance span').textContent = t; };
      try {
        barra(0.04, 'Abriendo el documento'); const ps = await paginas(a), textos = []; let certeza = [];
        for (let i = 0; i < ps.length; i++) {
          const etiqueta = ps.length > 1 ? `Página ${i + 1} de ${ps.length}` : 'Leyendo', p = await ps[i](); if (p.texto) { textos.push(p.texto); certeza.push(100); continue; }
          barra((i + 0.05) / ps.length, 'Buscando mis lentes'); const m = await preparar(); avance = (v) => barra((i + v) / ps.length, etiqueta); const r = await m.recognize(p.lienzo, {}, { text: true, blocks: true }); textos.push(ordenar(r.data)); certeza.push(r.data.confidence);
        }
        area.value = textos.filter(Boolean).join('\n\n'); const c = certeza.reduce((x, y) => x + y, 0) / (certeza.length || 1);
        if (!area.value) robot.decir('No encontré letras. ¿Pruebas con más luz o más cerca?');
        else { $('#t-listo').classList.remove('oculto'); pistas(); robot.decir(c > 80 ? 'Se leía clarito. Aquí está.' : 'Hay partes borrosas. Revísalo antes de usarlo.'); robot.celebrar(); if (ps.total > 15) robot.decir('Leí las primeras 15 páginas.'); }
      } catch (e) { robot.decir(e.message?.startsWith('No pude') ? e.message : 'Algo falló al leerlo. Inténtalo otra vez.'); console.error(e); }
      $('.avance').classList.add('oculto'); robot.trabajar(false); ocupado = false;
    }
    $('input').onchange = (e) => { recibir(e.target.files); e.target.value = ''; }; area.oninput = pistas;
    const pegar = (e) => { if (e.clipboardData?.files.length) recibir(e.clipboardData.files); }; document.addEventListener('paste', pegar);
    $('#t-copiar').onclick = (e) => copiar(area.value, e.target);
    $('#t-bajar').onclick = () => { const b = new Blob([area.value], { type: 'text/plain;charset=utf-8' }); entregar(base + '.txt', b); bajar(base + '.txt', b); robot.entregar(); };
    $('#t-tarea').onclick = () => { const l = area.value.split('\n').find((x) => x.trim().length > 3)?.trim().slice(0, 80) ?? base; robot.decir(crearTarea(`Revisar documento: ${l}`) ? 'Anotado en tu tablón.' : 'Eso ya estaba en tu tablón.'); };
    $('#t-pistas').onclick = (e) => { const b = e.target.closest('[data-copia]'); if (b) copiar(b.dataset.copia, b); };
    return { soltar: recibir, cerrar: () => document.removeEventListener('paste', pegar) };
  },
};
