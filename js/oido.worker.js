// Pasa la voz a texto en este equipo. El motor y el modelo se bajan una vez y quedan guardados en el navegador.
const MOTOR = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
let tubo = null, listo = null;
async function cargar(chico) {
  const { pipeline, env } = await import(MOTOR); env.allowLocalModels = false; const gpu = chico ? null : await navigator.gpu?.requestAdapter().catch(() => null), pesos = {};
  const paso = (p) => { if (p.status === 'progress' && p.total) { pesos[p.file] = [p.loaded, p.total]; const v = Object.values(pesos), t = v.reduce((s, x) => s + x[1], 0); if (t > 2e7) self.postMessage({ avance: Math.min(1, v.reduce((s, x) => s + x[0], 0) / Math.max(t, chico || !gpu ? 7.8e7 : 1.98e8)) }); } };
  const abrir = (modelo, device, dtype) => pipeline('automatic-speech-recognition', modelo, { device, dtype, progress_callback: paso });
  if (gpu?.features.has('shader-f16')) { try { tubo = await abrir('Xenova/whisper-small', 'webgpu', { encoder_model: 'q4f16', decoder_model_merged: 'q4f16' }); await tubo(new Float32Array(16000), { max_new_tokens: 2 }); return 'gpu'; } catch (e) { console.warn('Sin aceleración gráfica para el dictado', e); } }
  tubo = await abrir('onnx-community/whisper-base', 'wasm', { encoder_model: 'q8', decoder_model_merged: 'q8' }); return 'wasm';
}
const a16k = (x, hz) => { if (hz === 16000) return x; const n = Math.floor((x.length * 16000) / hz), y = new Float32Array(n), k = hz / 16000; for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p), f = p - j; y[i] = x[j] * (1 - f) + (x[j + 1] ?? x[j]) * f; } return y; };
self.onmessage = async ({ data: { id, que, chico, audio, hz, idioma } }) => {
  try {
    const modo = await (listo ??= cargar(chico ?? false)); if (que === 'cargar') { self.postMessage({ id, modo }); return; }
    const x = a16k(audio, hz), r = await tubo(x, { language: idioma === 'en' ? 'english' : 'spanish', task: 'transcribe', max_new_tokens: Math.min(400, 24 + Math.round((x.length / 16000) * 9)) }); self.postMessage({ id, texto: r.text });
  } catch (e) { if (!tubo) listo = null; self.postMessage({ id, error: String(e?.message ?? e) }); }
};
