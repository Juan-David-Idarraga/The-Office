import { entregar, bajar, mesa } from '../datos.js';
import { recortar, silueta, limites, aPng, lienzo } from './foto.js';

const TAM = { cuadrado: ['Cuadrado', 1200, 1200], historia: ['Historia', 1080, 1920], retrato: ['Publicación', 1080, 1350], ancho: ['Horizontal', 1600, 900] };
const COLORES = ['#ffffff', '#000000', '#f3efe6', '#ffd9cf', '#ffe08a', '#bfe3c0', '#bcdcf5', '#d9ccf5', '#e4604e', '#1f3a5f'];
const MEZCLAS = [['#ffd3a5', '#fd6585'], ['#a8e6cf', '#3d8bd4'], ['#fbc2eb', '#8f7ff0'], ['#fff1b8', '#ff9f5a'], ['#4b5b8c', '#141a33'], ['#e8ecef', '#aab4bd']];
const azar = (n) => { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const lin = (x, x0, y0, x1, y1, ...c) => { const g = x.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => g.addColorStop(i / (c.length - 1), k)); return g; };
// Escenas dibujadas con código. Cada una indica dónde queda el piso para apoyar el producto.
const ESCENAS = {
  estudio: ['Estudio', (x, w, h) => { x.fillStyle = lin(x, 0, 0, 0, h, '#dfe5ea', '#f7f9fa', '#c9d1d8'); x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, w * 0.7); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }],
  madera: ['Mesa de madera', (x, w, h) => { x.fillStyle = lin(x, 0, 0, 0, h * 0.62, '#cfd9d2', '#eef0e6'); x.fillRect(0, 0, w, h); const r = azar(7); for (let i = 0; i < 14; i++) { const g = x.createRadialGradient(r() * w, r() * h * 0.5, 0, r() * w, r() * h * 0.5, 60 + r() * 130); g.addColorStop(0, 'rgba(255,250,225,.5)'); g.addColorStop(1, 'rgba(255,250,225,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h * 0.7); } const y0 = h * 0.62; x.fillStyle = lin(x, 0, y0, 0, h, '#9c6a43', '#c58f5f'); x.fillRect(0, y0, w, h - y0); for (let i = 0; i < 5; i++) { const y = y0 + ((h - y0) * i * i) / 22; x.fillStyle = 'rgba(70,40,20,.35)'; x.fillRect(0, y, w, 3); } x.strokeStyle = 'rgba(80,45,22,.16)'; x.lineWidth = 2; for (let i = 0; i < 90; i++) { const y = y0 + r() * (h - y0), a = r() * w; x.beginPath(); x.moveTo(a, y); x.bezierCurveTo(a + 60, y + r() * 8, a + 140, y - r() * 8, a + 120 + r() * 260, y); x.stroke(); } }],
  playa: ['Playa', (x, w, h) => { x.fillStyle = lin(x, 0, 0, 0, h * 0.5, '#7fc8ee', '#d8f1fb'); x.fillRect(0, 0, w, h); x.fillStyle = '#fff6cf'; x.beginPath(); x.arc(w * 0.8, h * 0.16, w * 0.07, 0, 7); x.fill(); x.fillStyle = lin(x, 0, h * 0.48, 0, h * 0.68, '#2f9fc4', '#8fdfe0'); x.fillRect(0, h * 0.48, w, h * 0.2); x.fillStyle = '#f7e3b5'; x.beginPath(); x.moveTo(0, h * 0.66); for (let i = 0; i <= 12; i++) x.lineTo((w * i) / 12, h * (0.665 + Math.sin(i * 1.3) * 0.008)); x.lineTo(w, h); x.lineTo(0, h); x.fill(); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = h * 0.008; x.beginPath(); for (let i = 0; i <= 12; i++) x.lineTo((w * i) / 12, h * (0.662 + Math.sin(i * 1.3) * 0.008)); x.stroke(); const r = azar(3); x.fillStyle = 'rgba(190,150,90,.35)'; for (let i = 0; i < 500; i++) x.fillRect(r() * w, h * (0.7 + r() * 0.3), 3, 2); }],
  noche: ['Ciudad de noche', (x, w, h) => { x.fillStyle = lin(x, 0, 0, 0, h, '#141a3a', '#3d3a72', '#e58a6a'); x.fillRect(0, 0, w, h); const r = azar(19); for (const [c, b, a] of [['#25264f', 0.5, 0.16], ['#171936', 0.62, 0.2]]) { let px = 0; while (px < w) { const bw = w * (0.05 + r() * 0.07), y = h * (b - r() * a); x.fillStyle = c; x.fillRect(px, y, bw, h); x.fillStyle = 'rgba(255,214,120,.75)'; for (let j = y + 14; j < h * 0.8; j += 24) for (let i = px + 8; i < px + bw - 10; i += 18) if (r() > 0.6) x.fillRect(i, j, 7, 10); px += bw + 3; } } x.fillStyle = lin(x, 0, h * 0.8, 0, h, '#2a2545', '#100f22'); x.fillRect(0, h * 0.8, w, h); }],
  fiesta: ['Fiesta', (x, w, h) => { x.fillStyle = lin(x, 0, 0, w, h, '#ff9fb2', '#ffd27a'); x.fillRect(0, 0, w, h); const r = azar(5); for (let i = 0; i < 130; i++) { x.save(); x.translate(r() * w, r() * h); x.rotate(r() * 6); x.fillStyle = ['#fff', '#42a5a8', '#5b93dc', '#e4604e', '#ffe08a'][i % 5]; i % 3 ? x.fillRect(-9, -4, 20, 9) : (x.beginPath(), x.arc(0, 0, 7, 0, 7), x.fill()); x.restore(); } }],
  bosque: ['Bosque', (x, w, h) => { x.fillStyle = lin(x, 0, 0, 0, h, '#dff0d0', '#8fbf82', '#4b7a4c'); x.fillRect(0, 0, w, h); const r = azar(13); for (const [n, c, b] of [[14, '#a9cf9c', 0.66], [12, '#7fb279', 0.72], [9, '#55885a', 0.8]]) for (let i = 0; i < n; i++) { const px = r() * w, a = h * (0.2 + r() * 0.14), y = h * b; x.fillStyle = c; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(px, y - a + k * a * 0.22); x.lineTo(px + a * (0.17 + k * 0.07), y - a * 0.55 + k * a * 0.24); x.lineTo(px - a * (0.17 + k * 0.07), y - a * 0.55 + k * a * 0.24); x.fill(); } } x.fillStyle = lin(x, 0, h * 0.78, 0, h, '#6fa361', '#3f6b40'); x.fillRect(0, h * 0.78, w, h); }],
};
const cubrir = (x, img, w, h, borroso) => { const k = Math.max(w / img.width, h / img.height) * (borroso ? 1.08 : 1); if (borroso) x.filter = `blur(${Math.round(w / 90)}px)`; x.drawImage(img, (w - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k); x.filter = 'none'; };
export function pintarFondo(x, w, h, f) {
  if (f.tipo === 'color') { x.fillStyle = f.valor; x.fillRect(0, 0, w, h); } else if (f.tipo === 'mezcla') { x.fillStyle = lin(x, 0, 0, w * 0.4, h, ...MEZCLAS[f.valor]); x.fillRect(0, 0, w, h); }
  else if (f.tipo === 'escena') ESCENAS[f.valor][1](x, w, h); else if (f.tipo === 'foto' && f.imagen) cubrir(x, f.imagen, w, h, f.borroso);
}
export function armar(pieza, o) {
  const [, w, h] = TAM[o.tam], c = lienzo(w, h), x = c.getContext('2d'); pintarFondo(x, w, h, o.fondo); const l = limites(pieza); if (!l) return c;
  const k = Math.min(w / l.w, h / l.h) * o.escala, pw = l.w * k, ph = l.h * k, px = w * o.x - pw / 2, py = h * o.y - ph / 2;
  if (o.sombra) { x.save(); x.translate(px + pw / 2, py + ph - h * 0.003); x.scale(1, 0.1); const g = x.createRadialGradient(0, 0, pw * 0.06, 0, 0, pw * 0.56); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(0.6, 'rgba(0,0,0,.15)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-w, -w, w * 2, w * 2); x.restore(); }
  x.imageSmoothingQuality = 'high'; x.drawImage(pieza, l.x, l.y, l.w, l.h, px, py, pw, ph); return c;
}
const transparente = (c) => { const m = lienzo(60, 60), x = m.getContext('2d'); x.drawImage(c, 0, 0, 60, 60); const d = x.getImageData(0, 0, 60, 60).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 20) n++; return n > 90; };

export default {
  abrir(raiz, robot) {
    let pieza = mesa.recorte, nombre = mesa.nombre || 'imagen', o = { tam: 'cuadrado', fondo: { tipo: 'color', valor: '#ffffff' }, escala: 0.78, x: 0.5, y: 0.5, sombra: true }, mia = null, pedido = 0;
    const muestra = (c) => `<button type="button" class="muestra" data-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>`;
    raiz.innerHTML = `
      <label class="soltar"><input type="file" accept="image/*"><b>Pásame una imagen</b><span>PNG sin fondo o una foto normal</span></label>
      <div class="oculto" id="n-t">
        <div class="visor"><canvas></canvas><p></p></div><p class="nota">Arrastra la imagen para moverla.</p>
        <label class="fila">Tamaño<input type="range" id="n-e" min="20" max="130" value="78"></label>
        <h3>Color</h3><div class="muestras">${COLORES.map(muestra).join('')}<label class="muestra otra" title="Otro color"><input type="color" value="#ff8f6b" aria-label="Elegir otro color"></label></div>
        <h3>Degradado</h3><div class="muestras">${MEZCLAS.map((m, i) => `<button type="button" class="muestra" data-mezcla="${i}" style="background:linear-gradient(150deg,${m})" aria-label="Degradado ${i + 1}"></button>`).join('')}</div>
        <h3>Escena</h3><div class="escenas">${Object.entries(ESCENAS).map(([k, [n]]) => `<button type="button" data-escena="${k}"><canvas width="132" height="96"></canvas>${n}</button>`).join('')}</div>
        <div class="fila"><label class="boton">Usar mi foto<input type="file" accept="image/*" id="n-f"></label><label class="marca oculto" id="n-b"><input type="checkbox"> Desenfocar</label></div>
        <h3>Formato</h3><div class="grupo">${Object.entries(TAM).map(([k, [n]]) => `<button type="button" data-tam="${k}">${n}</button>`).join('')}</div>
        <label class="marca"><input type="checkbox" id="n-s" checked> Sombra bajo la imagen</label>
        <div class="fila fin"><button class="principal" type="button" id="n-g">Bajar PNG</button></div>
      </div>`;
    const $ = (s) => raiz.querySelector(s), lona = $('.visor canvas'), aviso = $('.visor p');
    raiz.querySelectorAll('[data-escena] canvas').forEach((c) => { const g = lienzo(660, 480); ESCENAS[c.parentElement.dataset.escena][1](g.getContext('2d'), 660, 480); c.getContext('2d').drawImage(g, 0, 0, 132, 96); });
    const pintar = () => { cancelAnimationFrame(pedido); pedido = requestAnimationFrame(() => { $('#n-t').classList.toggle('oculto', !pieza && !aviso.textContent); if (!pieza) return; const c = armar(pieza, o); lona.width = c.width; lona.height = c.height; lona.getContext('2d').drawImage(c, 0, 0); const f = o.fondo; raiz.querySelectorAll('[data-color],[data-mezcla],[data-escena],[data-tam]').forEach((b) => b.setAttribute('aria-pressed', (f.tipo === 'color' && b.dataset.color === f.valor) || (f.tipo === 'mezcla' && b.dataset.mezcla === String(f.valor)) || (f.tipo === 'escena' && b.dataset.escena === f.valor) || b.dataset.tam === o.tam)); $('#n-b').classList.toggle('oculto', f.tipo !== 'foto'); }); };
    async function recibir(l) {
      const a = [...l].find((f) => f.type.startsWith('image/')); if (!a) return; nombre = a.name.replace(/\.[^.]+$/, '').replace(/-sin-fondo$/, ''); pieza = null; aviso.textContent = 'Preparando la imagen…'; $('#n-t').classList.remove('oculto'); robot.trabajar(true);
      try { const b = await createImageBitmap(a, { imageOrientation: 'from-image' }).catch(() => { throw new Error('No pude abrir esa imagen.'); }), c = lienzo(b.width, b.height); c.getContext('2d').drawImage(b, 0, 0); if (transparente(c)) pieza = c; else { robot.decir('Tiene fondo. Se lo saco primero.'); pieza = silueta(await recortar(a)); } aviso.textContent = ''; robot.decir('Lista. Ahora elige el escenario.'); } catch (e) { aviso.textContent = e.message; robot.decir('Esa no me resultó. ¿Probamos otra?'); }
      robot.trabajar(false); pintar();
    }
    $('.soltar input').onchange = (e) => { recibir(e.target.files); e.target.value = ''; };
    raiz.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.color) o.fondo = { tipo: 'color', valor: d.color }; if (d.mezcla) o.fondo = { tipo: 'mezcla', valor: +d.mezcla }; if (d.escena) { o.fondo = { tipo: 'escena', valor: d.escena }; if (d.escena === 'madera' || d.escena === 'playa') { o.y = 0.6; o.escala = Math.min(o.escala, 0.6); $('#n-e').value = o.escala * 100; } } if (d.tam) o.tam = d.tam; pintar(); };
    $('input[type=color]').oninput = (e) => { o.fondo = { tipo: 'color', valor: e.target.value }; pintar(); };
    $('#n-f').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { mia = await createImageBitmap(f, { imageOrientation: 'from-image' }); o.fondo = { tipo: 'foto', imagen: mia, borroso: $('#n-b input').checked }; pintar(); } catch { robot.decir('No pude abrir esa foto.'); } };
    $('#n-b input').onchange = (e) => { if (o.fondo.tipo === 'foto') { o.fondo.borroso = e.target.checked; pintar(); } }; $('#n-e').oninput = (e) => { o.escala = e.target.value / 100; pintar(); }; $('#n-s').onchange = (e) => { o.sombra = e.target.checked; pintar(); };
    let ag = null; lona.style.touchAction = 'none'; lona.style.cursor = 'move'; lona.onpointerdown = (e) => { ag = [e.clientX, e.clientY]; lona.setPointerCapture(e.pointerId); }; lona.onpointermove = (e) => { if (!ag) return; const r = lona.getBoundingClientRect(); o.x += (e.clientX - ag[0]) / r.width; o.y += (e.clientY - ag[1]) / r.height; ag = [e.clientX, e.clientY]; pintar(); }; lona.onpointerup = lona.onpointercancel = () => { ag = null; };
    $('#n-g').onclick = async () => { const b = await aPng(armar(pieza, o)), n = `${nombre}-con-fondo.png`; entregar(n, b); bajar(n, b); robot.entregar(); robot.decir('Quedó de portada.'); };
    pintar(); if (pieza) setTimeout(() => robot.decir('Aquí está, recién cortada. ¿Qué fondo le ponemos?'), 60); return { soltar: recibir };
  },
};
