import { entregar, bajar, h, mesa } from '../datos.js';

const L = 320; let obrero, cuenta = 0; const espera = new Map();
function cortar(pixeles) {
  if (!obrero) {
    obrero = new Worker(new URL('../cortador.worker.js', import.meta.url), { type: 'module' });
    obrero.onmessage = ({ data }) => { const p = espera.get(data.id); espera.delete(data.id); data.error ? p?.no(new Error(data.error)) : p?.si(data.mascara); };
    obrero.onerror = (e) => { for (const p of espera.values()) p.no(new Error(e.message || 'No pude abrir mis herramientas.')); espera.clear(); obrero = null; };
  }
  return new Promise((si, no) => { const id = ++cuenta; espera.set(id, { si, no }); obrero.postMessage({ id, pixeles }); });
}

// Suaviza por cajas en tiempo constante; base del filtro guiado.
function caja(s, w, alto, r) {
  const t = new Float32Array(s.length), o = new Float32Array(s.length);
  for (let y = 0; y < alto; y++) { let a = 0, n = 0; for (let x = 0; x < Math.min(r, w); x++) { a += s[y * w + x]; n++; } for (let x = 0; x < w; x++) { if (x + r < w) { a += s[y * w + x + r]; n++; } if (x - r - 1 >= 0) { a -= s[y * w + x - r - 1]; n--; } t[y * w + x] = a / n; } }
  for (let x = 0; x < w; x++) { let a = 0, n = 0; for (let y = 0; y < Math.min(r, alto); y++) { a += t[y * w + x]; n++; } for (let y = 0; y < alto; y++) { if (y + r < alto) { a += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { a -= t[(y - r - 1) * w + x]; n--; } o[y * w + x] = a / n; } }
  return o;
}
// Ajusta la máscara gruesa a los bordes reales de la foto.
function afinar(gris, p, w, alto) {
  const r = Math.max(3, Math.round(Math.max(w, alto) / 110)), por = (a, b) => a.map((v, i) => v * b[i]);
  const mI = caja(gris, w, alto, r), mP = caja(p, w, alto, r), mIP = caja(por(gris, p), w, alto, r), mII = caja(por(gris, gris), w, alto, r);
  const a = new Float32Array(p.length), b = new Float32Array(p.length);
  for (let i = 0; i < p.length; i++) { a[i] = (mIP[i] - mI[i] * mP[i]) / (mII[i] - mI[i] * mI[i] + 0.0012); b[i] = mP[i] - a[i] * mI[i]; }
  const A = caja(a, w, alto, r), B = caja(b, w, alto, r);
  return p.map((_, i) => { const v = Math.min(1, Math.max(0, (A[i] * gris[i] + B[i] - 0.14) / 0.72)); return v * v * (3 - 2 * v); });
}
export const lienzo = (w, alto) => { const c = document.createElement('canvas'); c.width = w; c.height = alto; return c; };

export async function recortar(archivo) {
  const bmp = await createImageBitmap(archivo, { imageOrientation: 'from-image' }).catch(() => { throw new Error('No pude abrir esa imagen. Prueba con JPG, PNG o WebP.'); });
  const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), alto = Math.max(1, Math.round(bmp.height * k));
  const foto = lienzo(w, alto); foto.getContext('2d', { willReadFrequently: true }).drawImage(bmp, 0, 0, w, alto);
  const chica = lienzo(L, L), cc = chica.getContext('2d', { willReadFrequently: true }); cc.imageSmoothingQuality = 'high'; cc.drawImage(foto, 0, 0, L, L);
  const m = await cortar(cc.getImageData(0, 0, L, L).data);
  // El borde se afina a tamaño medio y después se lleva al tamaño final.
  const q = Math.min(1, 1000 / Math.max(w, alto)), mw = Math.max(1, Math.round(w * q)), mh = Math.max(1, Math.round(alto * q));
  const gruesa = lienzo(L, L), gi = new ImageData(L, L); for (let i = 0; i < L * L; i++) { gi.data[i * 4 + 3] = m[i] * 255; } gruesa.getContext('2d').putImageData(gi, 0, 0);
  const media = lienzo(mw, mh), mc = media.getContext('2d', { willReadFrequently: true }); mc.imageSmoothingQuality = 'high'; mc.drawImage(gruesa, 0, 0, mw, mh);
  const pm = mc.getImageData(0, 0, mw, mh), p = new Float32Array(mw * mh), g = new Float32Array(mw * mh);
  mc.globalCompositeOperation = 'copy'; mc.drawImage(foto, 0, 0, mw, mh); const f = mc.getImageData(0, 0, mw, mh).data;
  for (let i = 0; i < p.length; i++) { p[i] = pm.data[i * 4 + 3] / 255; g[i] = (f[i * 4] * 0.3 + f[i * 4 + 1] * 0.59 + f[i * 4 + 2] * 0.11) / 255; }
  const fina = afinar(g, p, mw, mh); for (let i = 0; i < p.length; i++) pm.data[i * 4 + 3] = fina[i] * 255; mc.putImageData(pm, 0, 0);
  const mascara = lienzo(w, alto), x = mascara.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(media, 0, 0, w, alto);
  return { foto, mascara };
}
export function silueta({ foto, mascara }) { const c = lienzo(foto.width, foto.height), x = c.getContext('2d'); x.drawImage(foto, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(mascara, 0, 0); return c; }
export function limites(c) {
  const k = Math.min(1, 300 / Math.max(c.width, c.height)), w = Math.ceil(c.width * k), alto = Math.ceil(c.height * k), m = lienzo(w, alto), x = m.getContext('2d'); x.drawImage(c, 0, 0, w, alto);
  const d = x.getImageData(0, 0, w, alto).data; let a = w, b = alto, e = 0, f = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const px = ((i - 3) / 4) % w, py = Math.floor((i - 3) / 4 / w); if (px < a) a = px; if (px > e) e = px; if (py < b) b = py; if (py > f) f = py; }
  return e < a ? null : { x: a / k, y: b / k, w: (e - a + 1) / k, h: (f - b + 1) / k };
}
export const aPng = (c) => new Promise((si) => c.toBlob(si, 'image/png'));

export default {
  abrir(raiz, robot) {
    let piezas = [], actual = 0, pincel = null, ocupado = false, vista;
    raiz.innerHTML = `
      <label class="soltar"><input type="file" accept="image/*" multiple><b>Pásame tus fotos</b><span>Arrástralas, pégalas o toca aquí</span></label>
      <div class="oculto" id="f-trabajo">
        <div class="visor"><canvas></canvas><p></p></div>
        <div class="tira"></div>
        <div class="fila" id="f-pincel"><span>Retocar:</span><button data-pincel="borrar" type="button">Borrar</button><button data-pincel="recuperar" type="button">Recuperar</button><input type="range" min="8" max="120" value="36" aria-label="Tamaño del pincel"></div>
        <div class="fila fin"><button class="principal" id="f-bajar" type="button">Bajar PNG</button><button id="f-fondo" type="button">Ponerle fondo</button><button id="f-todas" type="button">Bajar todas</button></div>
      </div>
      <p class="nota">Tus fotos no salen de este equipo. La primera vez cargo mis herramientas y tardo un poco más.</p>`;
    const $ = (s) => raiz.querySelector(s), lona = $('.visor canvas'), aviso = $('.visor p');
    const pieza = () => piezas[actual];
    const nombre = (p) => p.archivo.name.replace(/\.[^.]+$/, '') + '-sin-fondo.png';
    function pintar() {
      const p = pieza(); $('#f-trabajo').classList.toggle('oculto', !piezas.length); if (!p) return;
      raiz.querySelectorAll('[data-pincel]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pincel === pincel));
      $('#f-pincel').classList.toggle('oculto', !p.datos); $('#f-fondo').disabled = !p.datos;
      $('#f-todas').classList.toggle('oculto', piezas.filter((x) => x.datos).length < 2); $('#f-bajar').disabled = !p.datos;
      $('.tira').innerHTML = piezas.length > 1 ? piezas.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === actual}" aria-label="${h(x.archivo.name)}"><img src="${x.mini}" alt=""></button>`).join('') : '';
      aviso.textContent = p.error ?? (p.datos ? '' : 'Pixel está recortando…'); lona.classList.add('cuadros'); lona.classList.toggle('pinta', !!pincel);
      if (p.datos) { vista = silueta(p.datos); lona.width = vista.width; lona.height = vista.height; lona.getContext('2d').drawImage(vista, 0, 0); } else { lona.width = 4; lona.height = 3; }
    }
    async function recibir(lista) {
      const nuevas = [...lista].filter((a) => a.type.startsWith('image/')).slice(0, 20).map((archivo) => ({ archivo, mini: URL.createObjectURL(archivo) }));
      if (!nuevas.length) { robot.decir('Necesito una imagen: JPG, PNG o WebP.'); return; }
      actual = piezas.length; piezas.push(...nuevas); pintar(); if (ocupado) return; ocupado = true; robot.trabajar(true);
      for (let i = 0; i < piezas.length; i++) { const p = piezas[i]; if (p.datos || p.error) continue; robot.decir(piezas.length > 1 ? `Voy en la foto ${i + 1} de ${piezas.length}.` : 'Déjame ver… ya casi.'); try { p.datos = await recortar(p.archivo); } catch (e) { p.error = e.message; } pintar(); }
      ocupado = false; robot.trabajar(false); const bien = piezas.filter((p) => p.datos).length;
      robot.decir(bien ? '¡Listo! Si quedó algún resto, usa Borrar.' : 'Esta vez no pude. Prueba con otra foto.'); if (bien) robot.celebrar();
    }
    raiz.querySelector('input[type=file]').onchange = (e) => { recibir(e.target.files); e.target.value = ''; };
    const pegar = (e) => { if (e.clipboardData?.files.length) recibir(e.clipboardData.files); }; document.addEventListener('paste', pegar);
    raiz.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pincel) { pincel = pincel === b.dataset.pincel ? null : b.dataset.pincel; pintar(); }
      if (b.dataset.i) { actual = +b.dataset.i; pintar(); }
    };
    $('#f-fondo').onclick = () => { const p = pieza(); mesa.recorte = silueta(p.datos); mesa.nombre = p.archivo.name.replace(/\.[^.]+$/, ''); robot.pasar('poner'); };
    $('#f-bajar').onclick = async () => { const p = pieza(), b = await aPng(silueta(p.datos)); entregar(nombre(p), b); bajar(nombre(p), b); robot.entregar(); robot.decir('Aquí tienes. También quedó en el archivador.'); };
    $('#f-todas').onclick = async () => { for (const p of piezas.filter((x) => x.datos)) { const b = await aPng(silueta(p.datos)); entregar(nombre(p), b); bajar(nombre(p), b); await new Promise((r) => setTimeout(r, 350)); } robot.entregar(); robot.decir('Van todas. Revisa también el buzón.'); };
    // Pincel sobre la máscara
    let ultimo = null;
    const trazo = (e) => {
      const p = pieza(); if (!pincel || !p?.datos) return; const r = lona.getBoundingClientRect(), k = lona.width / r.width, x = (e.clientX - r.left) * k, y = (e.clientY - r.top) * k, c = p.datos.mascara.getContext('2d');
      c.save(); c.globalCompositeOperation = pincel === 'borrar' ? 'destination-out' : 'source-over'; c.lineCap = 'round'; c.lineWidth = $('#f-pincel input').value * k; c.beginPath(); c.moveTo(ultimo?.x ?? x, ultimo?.y ?? y); c.lineTo(x + 0.01, y); c.stroke(); c.restore(); ultimo = { x, y }; pintarRapido(p);
    };
    const pintarRapido = (p) => { vista = silueta(p.datos); const c = lona.getContext('2d'); c.clearRect(0, 0, lona.width, lona.height); c.drawImage(vista, 0, 0); };
    lona.onpointerdown = (e) => { if (!pincel) return; lona.setPointerCapture(e.pointerId); ultimo = null; trazo(e); }; lona.onpointermove = (e) => { if (e.buttons) trazo(e); }; lona.onpointerup = () => { ultimo = null; };
    return { soltar: recibir, cerrar: () => { document.removeEventListener('paste', pegar); piezas.forEach((p) => URL.revokeObjectURL(p.mini)); } };
  },
};
