// Quita fondos fuera del hilo principal, para que la página no se congele. Tres formas de hacerlo:
//   auto  · busca solo el motivo principal (ISNet; en teléfonos, U²-Netp, que pide menos memoria)
//   tocar · recorta el objeto que la persona toca (MobileSAM)
//   liso  · borra un fondo de un solo color, ideal para logos y capturas
import * as propio from '../vendor/ort.wasm.min.mjs';
propio.env.wasm.numThreads = 1; propio.env.wasm.wasmPaths = new URL('../vendor/', import.meta.url).href;
// Si hay tarjeta gráfica disponible se usa, porque es varias veces más rápida. Si algo falla, se sigue con el procesador.
const GPU = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/'; let ort = propio, conGpu = false, motor = null;
const elegirMotor = (chico) => (motor ??= (async () => { if (chico || !(await navigator.gpu?.requestAdapter().catch(() => null))) return; try { const m = await import(`${GPU}ort.webgpu.min.mjs`); m.env.wasm.numThreads = 1; m.env.wasm.wasmPaths = GPU; ort = m; conGpu = true; } catch (e) { console.warn('Sin aceleración gráfica', e); } })());
function dejarGpu(e) { if (!conGpu) throw e; console.warn('La tarjeta gráfica no pudo, sigo con el procesador', e); conGpu = false; ort = propio; mirada = null; for (const k in sesiones) delete sesiones[k]; }
const MODELOS = { fino: ['recorte-fino-0.onnx', 'recorte-fino-1.onnx'], liviano: ['recorte.onnx'], mirar: ['mirar.onnx'], tocar: ['tocar.onnx'] }, PESO = { fino: 46742831, liviano: 4574861, mirar: 11029203, tocar: 4428217 }, sesiones = {};
let avisar = () => {};
async function bajar(nombre) {
  const caja = await caches?.open?.('the-office-modelos-2').catch(() => null), datos = new Uint8Array(PESO[nombre]); let n = 0;
  for (const f of MODELOS[nombre]) {
    const u = new URL(`../modelos/${f}`, import.meta.url).href; let r = await caja?.match(u);
    if (!r) { r = await fetch(u); if (!r.ok) throw new Error('No pude cargar mis herramientas. Revisa tu conexión.'); caja?.put(u, r.clone()).catch(() => {}); }
    const l = r.body.getReader(); for (;;) { const { done, value } = await l.read(); if (done) break; datos.set(value, n); n += value.length; avisar(n / PESO[nombre]); }
  }
  return datos;
}
const sesion = (nombre) => (sesiones[nombre] ??= bajar(nombre).then((m) => ort.InferenceSession.create(m, { executionProviders: conGpu && nombre !== 'tocar' ? ['webgpu', 'wasm'] : ['wasm'], enableMemPattern: false })).catch((e) => { delete sesiones[nombre]; throw e; }));

// --- Imagen a tensor y de vuelta ---
const lienzo = (w, h) => new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
function encoger(foto, w, h, W = w, H = h) { const c = lienzo(W, H); c.imageSmoothingQuality = 'high'; c.drawImage(foto, 0, 0, w, h); return c.getImageData(0, 0, W, H).data; }
function tensor(p, w, h, media, desvio, tope = 255) { const n = w * h, x = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (p[i * 4 + c] / tope - media[c]) / desvio[c]; return new ort.Tensor('float32', x, [1, 3, h, w]); }
function estirar(m, w, h, W, H, aw = w, ah = h) { // bilineal; aw y ah son la parte útil de la máscara
  const o = new Float32Array(W * H), X = new Int32Array(W), FX = new Float32Array(W); for (let x = 0; x < W; x++) { const q = Math.max(0, Math.min(aw - 1.001, ((x + 0.5) * aw) / W - 0.5)); X[x] = q; FX[x] = q - X[x]; }
  for (let y = 0; y < H; y++) { const q = Math.max(0, Math.min(ah - 1.001, ((y + 0.5) * ah) / H - 0.5)), j = q | 0, f = q - j, a = j * w, b = a + w; for (let x = 0; x < W; x++) { const i = X[x], g = FX[x]; o[y * W + x] = (m[a + i] * (1 - g) + m[a + i + 1] * g) * (1 - f) + (m[b + i] * (1 - g) + m[b + i + 1] * g) * f; } } return o;
}
// Suaviza por cajas en tiempo constante.
function caja(s, w, h, r) {
  const t = new Float32Array(s.length), o = new Float32Array(s.length);
  for (let y = 0; y < h; y++) { let a = 0, n = 0; const b = y * w; for (let x = 0; x < Math.min(r, w); x++) { a += s[b + x]; n++; } for (let x = 0; x < w; x++) { if (x + r < w) { a += s[b + x + r]; n++; } if (x - r - 1 >= 0) { a -= s[b + x - r - 1]; n--; } t[b + x] = a / n; } }
  const A = new Float64Array(w); let n = 0; for (let y = 0; y < Math.min(r, h); y++) { n++; for (let x = 0; x < w; x++) A[x] += t[y * w + x]; }
  for (let y = 0; y < h; y++) { if (y + r < h) { n++; const b = (y + r) * w; for (let x = 0; x < w; x++) A[x] += t[b + x]; } if (y - r - 1 >= 0) { n--; const b = (y - r - 1) * w; for (let x = 0; x < w; x++) A[x] -= t[b + x]; } const b = y * w; for (let x = 0; x < w; x++) o[b + x] = A[x] / n; } return o;
}
// Pega una máscara gruesa a los bordes reales de la foto (filtro guiado).
function ajustar(p, rgba, w, h, r, eps) {
  const n = w * h, I = new Float32Array(n), a = new Float32Array(n), b = new Float32Array(n), q = new Float32Array(n), z = new Float32Array(n); for (let i = 0; i < n; i++) { I[i] = (rgba[i * 4] * 0.3 + rgba[i * 4 + 1] * 0.59 + rgba[i * 4 + 2] * 0.11) / 255; q[i] = I[i] * p[i]; z[i] = I[i] * I[i]; }
  const mI = caja(I, w, h, r), mP = caja(p, w, h, r), mQ = caja(q, w, h, r), mZ = caja(z, w, h, r); for (let i = 0; i < n; i++) { a[i] = (mQ[i] - mI[i] * mP[i]) / (mZ[i] - mI[i] * mI[i] + eps); b[i] = mP[i] - a[i] * mI[i]; }
  const A = caja(a, w, h, r), B = caja(b, w, h, r); for (let i = 0; i < n; i++) q[i] = Math.min(1, Math.max(0, A[i] * I[i] + B[i])); return q;
}
const nivel = (m, a, b) => { for (let i = 0; i < m.length; i++) m[i] = Math.min(1, Math.max(0, (m[i] - a) / (b - a))); return m; };
// Borra islas sueltas muy chicas comparadas con el motivo.
function sinRestos(m, w, h, parte = 0.004) {
  const g = new Int32Array(w * h), pila = new Int32Array(w * h), t = [0]; for (let s = 0; s < m.length; s++) { if (g[s] || m[s] < 0.08) continue; const id = t.length; let n = 0, k = 0; pila[k++] = s; g[s] = id; while (k) { const i = pila[--k], x = i % w; n++; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < m.length && !g[j] && m[j] >= 0.08) { g[j] = id; pila[k++] = j; } } t.push(n); }
  const tope = Math.max(...t) * parte; for (let i = 0; i < m.length; i++) if (!g[i] || t[g[i]] < tope) m[i] = 0; return m;
}
// Limpia el color del fondo que se cuela en pelo y bordes.
function limpiar(rgba, m, w, h) {
  const n = w * h, o = new Uint8ClampedArray(rgba), r = Math.max(4, Math.round(Math.max(w, h) / 160)), u = new Float32Array(n), v = new Float32Array(n), mA = caja(m, w, h, r); for (let c = 0; c < 3; c++) {
    for (let i = 0; i < n; i++) { u[i] = rgba[i * 4 + c] * m[i]; v[i] = rgba[i * 4 + c] * (1 - m[i]); } const F = caja(u, w, h, r), B = caja(v, w, h, r);
    for (let i = 0; i < n; i++) { const a = m[i]; if (a > 0.985 || a < 0.004) continue; const f = F[i] / (mA[i] + 1e-4), b = B[i] / (1 - mA[i] + 1e-4); o[i * 4 + c] = f + a * (rgba[i * 4 + c] - a * f - (1 - a) * b); }
  } return o;
}

// --- Las tres formas ---
async function auto(foto, w, h, chico) {
  const correr = async (nombre, L, media, desvio) => { const s = await sesion(nombre), p = encoger(foto, L, L); let tope = 255; if (nombre === 'liviano') { tope = 1; for (let i = 0; i < p.length; i++) if (i % 4 < 3 && p[i] > tope) tope = p[i]; } const r = await s.run({ [s.inputNames[0]]: tensor(p, L, L, media, desvio, tope) }, [s.outputNames[0]]), o = r[s.outputNames[0]].data; let a = Infinity, b = -Infinity; for (const v of o) { if (v < a) a = v; if (v > b) b = v; } const m = new Float32Array(L * L); for (let i = 0; i < m.length; i++) m[i] = (o[i] - a) / (b - a || 1); return [m, L]; };
  let r, fino = !chico; if (fino) try { r = await correr('fino', 1024, [0.5, 0.5, 0.5], [1, 1, 1]); } catch (e) { if (conGpu) throw e; console.warn(e); fino = false; } r ??= await correr('liviano', 320, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]);
  if (fino) return estirar(sinRestos(nivel(r[0], 0.05, 0.94), r[1], r[1]), r[1], r[1], w, h); return grueso(foto, r[0], r[1], r[1], r[1], r[1], w, h, 0.14, 0.86);
}
// Máscara de poca resolución: se afina a tamaño medio y se lleva al final.
function grueso(foto, m, mw, mh, aw, ah, w, h, a, b) { const k = Math.min(1, 1200 / Math.max(w, h)), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), q = ajustar(estirar(m, mw, mh, W, H, aw, ah), encoger(foto, W, H), W, H, Math.max(2, Math.round(Math.max(W, H) / 200)), 0.0008); return estirar(nivel(q, a, b), W, H, w, h); }
let mirada = null;
async function tocar(foto, clave, w, h, [x, y], cual) {
  const k = 1024 / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k);
  if (mirada?.clave !== clave) { const s = await sesion('mirar'), p = encoger(foto, W, H, 1024, 1024), t = tensor(p, 1024, 1024, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]); for (let j = 0; j < 1024; j++) for (let i = j < H ? W : 0; i < 1024; i++) for (let c = 0; c < 3; c++) t.data[c * 1048576 + j * 1024 + i] = 0; const e = (await s.run({ x: t })).emb; mirada = { clave, datos: Float32Array.from(e.data), dims: e.dims }; }
  const s = await sesion('tocar'), r = await s.run({ emb: new ort.Tensor('float32', mirada.datos, mirada.dims), pts: new ort.Tensor('float32', [x * k, y * k], [1, 1, 2]), lab: new ort.Tensor('float32', [1], [1, 1]) }), n = 65536, op = [1, 2, 3].map((i) => { const m = r.masks.data.subarray(i * n, (i + 1) * n); let area = 0; for (const v of m) if (v > 0) area++; return { m, area, iou: r.iou.data[i] }; }).filter((q) => q.area > 12).sort((a, b) => b.area - a.area);
  if (!op.length) return null; const buenas = op.filter((q) => q.iou > Math.max(...op.map((z) => z.iou)) - 0.22 && q.area < n * 0.9), l = buenas.length ? buenas : op, e = l[cual % l.length], g = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = 1 / (1 + Math.exp(-e.m[i] * 1.2)); return grueso(foto, g, 256, 256, W / 4, H / 4, w, h, 0.22, 0.8);
}
function borde(p, w, h) { const l = []; const pon = (i) => l.push([p[i * 4], p[i * 4 + 1], p[i * 4 + 2], p[i * 4 + 3]]), px = Math.max(1, Math.floor(w / 300)), py = Math.max(1, Math.floor(h / 300)); for (let x = 0; x < w; x += px) { pon(x); pon((h - 1) * w + x); } for (let y = 0; y < h; y += py) { pon(y * w); pon(y * w + w - 1); } const med = [0, 1, 2].map((c) => l.map((q) => q[c]).sort((a, b) => a - b)[l.length >> 1]), cerca = l.filter((q) => Math.hypot(q[0] - med[0], q[1] - med[1], q[2] - med[2]) < 22).length / l.length; return { color: med, parejo: cerca }; }
function liso(p, w, h, tol, huecos) {
  const { color: [R, G, B] } = borde(p, w, h), n = w * h, d = new Float32Array(n); for (let i = 0; i < n; i++) d[i] = Math.hypot(p[i * 4] - R, p[i * 4 + 1] - G, p[i * 4 + 2] - B); const fuera = new Uint8Array(n), pila = new Int32Array(n); let k = 0; const mete = (i) => { if (!fuera[i] && d[i] < tol) { fuera[i] = 1; pila[k++] = i; } };
  for (let x = 0; x < w; x++) { mete(x); mete((h - 1) * w + x); } for (let y = 0; y < h; y++) { mete(y * w); mete(y * w + w - 1); } while (k) { const i = pila[--k], x = i % w; if (x) mete(i - 1); if (x < w - 1) mete(i + 1); if (i >= w) mete(i - w); if (i < n - w) mete(i + w); } if (huecos) for (let i = 0; i < n; i++) if (d[i] < tol * 0.6) fuera[i] = 1;
  const m = new Float32Array(n).fill(1), o = new Uint8ClampedArray(p); for (let i = 0; i < n; i++) if (fuera[i]) m[i] = 0; const duro = m.slice(); for (let i = 0; i < n; i++) { if (!duro[i]) continue; const x = i % w; let roza = false; for (let b = -1; b <= 1 && !roza; b++) for (let a = -1; a <= 1; a++) { const j = i + b * w + a; if (x + a >= 0 && x + a < w && j >= 0 && j < n && !duro[j]) { roza = true; break; } } if (roza) { const a = Math.min(1, Math.max(0.08, d[i] / Math.max(60, tol * 3.2))); m[i] = a; [R, G, B].forEach((q, c) => { o[i * 4 + c] = (p[i * 4 + c] - (1 - a) * q) / a; }); } } return [m, o];
}

let foto = null, claveFoto = null, puntos = null, W = 0, H = 0, turno = Promise.resolve();
async function atender({ id, que, clave, imagen, chico, punto, cual, tol, huecos }) {
  avisar = (v) => self.postMessage({ id, avance: v });
  try {
    if (imagen) { foto?.close(); foto = imagen; claveFoto = clave; W = imagen.width; H = imagen.height; puntos = encoger(imagen, W, H); }
    if (clave !== claveFoto) throw new Error('Perdí esa foto. Súbela otra vez.');
    let m, color; const correr = () => (que === 'tocar' ? tocar(foto, clave, W, H, punto, cual) : auto(foto, W, H, chico));
    if (que === 'liso') [m, color] = liso(puntos, W, H, tol, huecos); else { await elegirMotor(chico); try { m = await correr(); } catch (e) { dejarGpu(e); m = await correr(); } }
    if (!m) { self.postMessage({ id, nada: true }); return; } color ??= limpiar(puntos, m, W, H); let s = 0; const alfa = new Uint8ClampedArray(m.length * 4); for (let i = 0; i < m.length; i++) { alfa[i * 4 + 3] = m[i] * 255 + 0.5; s += m[i]; }
    self.postMessage({ id, alfa, color, cubre: s / m.length, parejo: borde(puntos, W, H).parejo }, [alfa.buffer, color.buffer]);
  } catch (e) { self.postMessage({ id, error: String(e?.message ?? e) }); }
}
self.onmessage = ({ data }) => { turno = turno.then(() => atender(data)); };
