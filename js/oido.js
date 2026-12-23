// El dictado. Usa el reconocimiento del navegador cuando funciona; si no, escucha con un modelo propio (Whisper)
// que corre en este equipo y no envía el audio a ningún lado.
import { leer, guardar } from './datos.js';
const Nativo = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition, UA = navigator.userAgent ?? '';
const MOVIL = /android|iphone|ipad|mobile/i.test(UA), micro = !!navigator.mediaDevices?.getUserMedia;
// Brave y los navegadores dentro de otras aplicaciones muestran el reconocimiento, pero no traen el servicio que lo hace funcionar.
const SIN_SERVICIO = !!navigator.brave || /Electron|Claude\//.test(UA);
export const Rec = !!Nativo || micro;
export const usaPropio = () => micro && (leer().ajustes.oido === 'propio' || !Nativo || SIN_SERVICIO);
export const listoPropio = () => leer().ajustes.oidoListo === true;
export const puedePropio = micro;
export const FALLA = {
  'not-allowed': 'El micrófono está bloqueado. Permítelo en el candado de la barra de direcciones, o abre The Office en Chrome o Edge.',
  'service-not-allowed': 'Este navegador no trae dictado. Activa el dictado propio, o escribe.', 'audio-capture': 'No encontré un micrófono conectado. Puedes escribir.',
  network: 'Tu internet está bien: este navegador no trae el servicio de dictado. Activa el dictado propio.', modelo: 'No pude bajar el dictado propio. Revisa la conexión e intenta otra vez.',
};
export const seArregla = (e) => micro && ['network', 'service-not-allowed', 'language-not-supported', 'inicio', 'audio-capture'].includes(e);

// --- Motor propio ---
let obrero = null, cuenta = 0, cargado = null; const espera = new Map(), avance = new Set();
function mandar(m, pasa) { obrero ??= Object.assign(new Worker(new URL('./oido.worker.js', import.meta.url), { type: 'module' }), { onmessage: ({ data }) => { if (data.avance !== undefined) { avance.forEach((f) => f(data.avance)); return; } const p = espera.get(data.id); espera.delete(data.id); data.error ? p?.no(new Error(data.error)) : p?.si(data); }, onerror: (e) => { for (const p of espera.values()) p.no(new Error(e.message || 'modelo')); espera.clear(); obrero = null; cargado = null; } }); return new Promise((si, no) => { const id = ++cuenta; espera.set(id, { si, no }); obrero.postMessage({ id, ...m }, pasa ?? []); }); }
export function prepararPropio(alAvanzar) {
  if (alAvanzar) avance.add(alAvanzar);
  cargado ??= mandar({ que: 'cargar', chico: MOVIL }).then((r) => { guardar((d) => { d.ajustes.oido = 'propio'; d.ajustes.oidoListo = true; }); return r; }, (e) => { cargado = null; console.error(e); throw e; });
  return cargado.finally(() => avance.delete(alAvanzar));
}
const ARREGLOS = [[/\bsu ?(?:pa|ba)[vbs]a?[sc]e\b/gi, 'Supabase'], [/\b(?:git|jit|yit) ?(?:hub|jab|ab)\b/gi, 'GitHub'], [/\b(?:guasap|wasap|watsap|whats app)\b/gi, 'WhatsApp'], [/\bnext ?(?:yes|jotaese|js)\b/gi, 'Next.js'], [/\btai?ps?cript\b/gi, 'TypeScript']];
// Con silencio, el modelo a veces inventa créditos de subtítulos.
const INVENTO = /^(?:[\s.…¡!]*|.*(?:amara\.org|subt[ií]tulos|gracias por ver|thanks for watching|suscr[ií]bete).*|\[.*\]|\(.*\)|you|thank you\.?)$/i;
const pulir = (t, es) => { let s = t.trim(); if (s.length < 3 || INVENTO.test(s)) return ''; if (es) for (const [r, v] of ARREGLOS) s = s.replace(r, v); return s; };
function propio({ alTexto, alFin, alError, alEstado, silencio, idioma }) {
  let vivo = true, cortado = false, cx, flujo, nodo, piso = 0.004, hablo = false, calla = 0, trozo = [], largo = 0, voz = 0, cola = Promise.resolve(), partes = []; const ini = Date.now(), previo = [], es = idioma.startsWith('es');
  const cerrar = () => { try { nodo?.disconnect(); flujo?.getTracks().forEach((t) => t.stop()); cx?.close(); } catch { /* ya cerrado */ } };
  function enviar() {
    if (voz < 0.25 || !trozo.length) { trozo = []; largo = voz = 0; return; } const a = new Float32Array(largo); let i = 0; for (const t of trozo) { a.set(t, i); i += t.length; } trozo = []; largo = voz = 0; const n = partes.push('…') - 1; avisa(); const hz = cx.sampleRate;
    cola = cola.then(() => mandar({ que: 'oir', audio: a, hz, idioma: idioma.slice(0, 2) }, [a.buffer])).then((r) => { partes[n] = pulir(r.texto, es); if (!cortado) avisa(); }, () => { partes[n] = ''; });
  }
  const junta = () => partes.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(), avisa = () => alTexto(junta());
  function fin(e) { if (!vivo) return; vivo = false; const seg = Math.max(1, (Date.now() - ini - (e ? 0 : calla * 1000)) / 1000); if (!e) enviar(); cerrar(); if (e) { alError(e); alFin({ texto: '', seg, conf: null }); return; } alEstado?.('escribe'); cola.then(() => { if (!cortado) alFin({ texto: junta(), seg, conf: null }); }); }
  prepararPropio().catch(() => fin('modelo'));
  (async () => {
    try { flujo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch (e) { fin(e.name === 'NotFoundError' ? 'audio-capture' : 'not-allowed'); return; }
    if (!vivo) { flujo.getTracks().forEach((t) => t.stop()); return; }
    try { cx = new AudioContext({ sampleRate: 16000 }); await cx.resume(); const u = URL.createObjectURL(new Blob(["registerProcessor('oido',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1600);this.n=0}process(e){const x=e[0][0];if(x)for(let i=0;i<x.length;i++){this.b[this.n++]=x[i];if(this.n===1600){this.port.postMessage(this.b.slice());this.n=0}}return true}})"], { type: 'text/javascript' })); await cx.audioWorklet.addModule(u); URL.revokeObjectURL(u); nodo = new AudioWorkletNode(cx, 'oido'); cx.createMediaStreamSource(flujo).connect(nodo); } catch (e) { console.error(e); fin('audio-capture'); return; }
    alEstado?.('oye'); nodo.port.onmessage = ({ data: x }) => {
      if (!vivo) return; let s = 0; for (const v of x) s += v * v; const r = Math.sqrt(s / x.length), seg = x.length / cx.sampleRate, suena = r > Math.max(0.006, piso * 2.6); if (!suena) piso += (r - piso) * 0.08;
      if (suena) { if (!trozo.length) for (const p of previo) { trozo.push(p); largo += p.length; } hablo = true; calla = 0; voz += seg; } else calla += seg;
      if (trozo.length || suena) { trozo.push(x); largo += x.length; } previo.push(x); if (previo.length > 3) previo.shift();
      if (trozo.length && ((calla > 0.75 && voz > 0.25) || largo / cx.sampleRate > 25)) enviar(); else if (calla > 1.5) { trozo = []; largo = voz = 0; }
      if (calla * 1000 > (hablo ? silencio : 14000)) fin();
    };
  })();
  return { fin: () => fin(), corta() { vivo = false; cortado = true; cerrar(); } };
}

// --- Motor del navegador: en teléfonos se corta solo, así que se reanuda sin repetir frases ---
function nativo({ alTexto, alFin, alError, silencio, idioma }) {
  let vivo = true, firme = '', aire = '', r, reloj, conf = [], fallas = 0; const ini = Date.now(), avisa = () => alTexto((firme + ' ' + aire).replace(/\s+/g, ' ').trim()), pausa = () => { clearTimeout(reloj); reloj = setTimeout(() => fin(), silencio); };
  function fin(e) { if (!vivo) return; vivo = false; clearTimeout(reloj); if (aire) { firme += ' ' + aire; aire = ''; } try { r.stop(); } catch { /* ya paró */ } if (e) alError(e); alFin({ texto: firme.replace(/\s+/g, ' ').trim(), seg: Math.max(1, (Date.now() - ini - (e ? 0 : Math.min(silencio, 1500))) / 1000), conf: conf.length ? conf.reduce((a, b) => a + b, 0) / conf.length : null }); }
  function abre() { r = new Nativo(); r.lang = idioma; r.continuous = !MOVIL; r.interimResults = true; let hechos = 0; r.onresult = (e) => { fallas = 0; aire = ''; for (let i = 0; i < e.results.length; i++) { const q = e.results[i]; if (q.isFinal) { if (i >= hechos) { firme += ' ' + q[0].transcript.trim(); if (q[0].confidence) conf.push(q[0].confidence); hechos = i + 1; } } else aire += ' ' + q[0].transcript; } avisa(); pausa(); }; r.onerror = (e) => { if (['not-allowed', 'service-not-allowed', 'audio-capture', 'network', 'language-not-supported'].includes(e.error)) fin(e.error); }; r.onend = () => { if (!vivo) return; if (aire) { firme += ' ' + aire; aire = ''; avisa(); } if (++fallas > 6) return fin(); setTimeout(() => { if (vivo) try { abre(); } catch { fin(); } }, 120); }; r.start(); }
  try { abre(); clearTimeout(reloj); reloj = setTimeout(() => fin(), 14000); } catch { vivo = false; alError('inicio'); } return { fin: () => fin(), corta() { vivo = false; clearTimeout(reloj); try { r.abort(); } catch { /* nada */ } } };
}
export function escucha(o) { const c = { silencio: 4500, idioma: 'en-US', ...o }; return usaPropio() ? propio(c) : nativo(c); }

// Botón para bajar el dictado propio, con su avance. Al terminar avisa para volver a intentar.
export function ofrecer(caja, alListo) {
  const mb = MOVIL || !navigator.gpu ? 80 : 200;
  caja.innerHTML = `<div class="consejo"><p><b>Dictado propio</b></p><p>Escucha en este equipo, sin enviar tu voz a ningún lado. Se baja una sola vez, unos ${mb} MB.</p><button type="button" class="principal">Activarlo</button></div>`; const b = caja.querySelector('button');
  b.onclick = async (e) => { e.stopPropagation(); b.disabled = true;
    // Primero el permiso: no vale la pena bajar nada si el micrófono está bloqueado.
    try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop()); } catch (x) { b.disabled = false; b.previousElementSibling.textContent = FALLA[x.name === 'NotFoundError' ? 'audio-capture' : 'not-allowed']; b.textContent = 'Intentar de nuevo'; return; }
    b.textContent = 'Bajando…'; try { await prepararPropio((v) => { b.textContent = v < 1 ? `Bajando, ${Math.round(v * 100)}%` : 'Preparándolo…'; }); caja.replaceChildren(); alListo(); } catch { b.disabled = false; b.textContent = 'Intentar de nuevo'; } };
}
