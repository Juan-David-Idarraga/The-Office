// Corre fuera del hilo principal para que la página no se congele mientras Pixel trabaja.
import * as ort from '../vendor/ort.wasm.min.mjs';
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('../vendor/', import.meta.url).href;
// Si el sitio no entrega archivos binarios, usa la copia en base64 (.txt).
async function modelo() {
  const u = new URL('../modelos/recorte.onnx', import.meta.url).href, a = await fetch(u).catch(() => null); if (a?.ok) return new Uint8Array(await a.arrayBuffer());
  const t = await fetch(u + '.txt'); if (!t.ok) throw new Error('No pude cargar mis herramientas. Revisa tu conexión.'); return Uint8Array.from(atob((await t.text()).trim()), (c) => c.charCodeAt(0));
}
const L = 320; let sesion;
self.onmessage = async ({ data: { id, pixeles } }) => {
  try {
    sesion ??= modelo().then((m) => ort.InferenceSession.create(m, { executionProviders: ['wasm'] }));
    const s = await sesion, n = L * L, x = new Float32Array(n * 3); let max = 1;
    for (let i = 0; i < n * 4; i++) if (i % 4 < 3 && pixeles[i] > max) max = pixeles[i];
    const m = [0.485, 0.456, 0.406], d = [0.229, 0.224, 0.225];
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (pixeles[i * 4 + c] / max - m[c]) / d[c];
    const r = await s.run({ [s.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, L, L]) });
    const o = r[s.outputNames[0]].data; let a = Infinity, b = -Infinity;
    for (let i = 0; i < n; i++) { if (o[i] < a) a = o[i]; if (o[i] > b) b = o[i]; }
    const mascara = new Float32Array(n); for (let i = 0; i < n; i++) mascara[i] = (o[i] - a) / (b - a || 1);
    self.postMessage({ id, mascara }, [mascara.buffer]);
  } catch (e) { sesion = undefined; self.postMessage({ id, error: String(e?.message ?? e) }); }
};
