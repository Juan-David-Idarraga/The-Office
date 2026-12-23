// Música y efectos hechos con osciladores: no hay archivos de audio.
let ctx, salida, reloj, paso = 0, sig = 0, suena = false;
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
function nota(n, t, d, v, tipo = 'triangle', dest = ctx.destination) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = hz(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + 0.05); }
const listo = () => { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); return ctx.currentTime + 0.02; };
export function sonar(que) { try { const t = listo(); ({ hola: () => [76, 81].forEach((n, i) => nota(n, t + i * 0.08, 0.18, 0.05)), listo: () => [72, 76, 79, 84].forEach((n, i) => nota(n, t + i * 0.09, 0.35, 0.06)), moneda: () => [88, 93].forEach((n, i) => nota(n, t + i * 0.07, 0.4, 0.05, 'square')), gato: () => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(860, t + 0.14); o.frequency.exponentialRampToValueAtTime(430, t + 0.5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.07); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.6); for (let i = 0; i < 14; i++) nota(33, t + 0.6 + i * 0.075, 0.06, 0.05, 'sawtooth'); }, campana: () => [84, 91, 96].forEach((n) => nota(n, t, 1.2, 0.05, 'sine')), agua: () => [70, 77, 74, 82].forEach((n, i) => nota(n, t + i * 0.06, 0.14, 0.05, 'sine')) })[que]?.(); } catch { /* sin audio */ } }
// Bossa tranquila: acordes que rotan y una melodía de pentatónica que nunca se repite igual.
const ACORDES = [[48, 64, 67, 71], [45, 60, 64, 67], [50, 60, 65, 69], [43, 59, 65, 69]], MELODIA = [72, 74, 76, 79, 81, 84];
export function radio() {
  try {
    if (suena) { suena = false; clearInterval(reloj); salida.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4); return false; }
    sig = listo() + 0.1; paso = 0; salida = ctx.createGain(); salida.gain.value = 0.5; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1900; salida.connect(f).connect(ctx.destination); suena = true; let m = 2;
    reloj = setInterval(() => { while (sig < ctx.currentTime + 1.2) { const a = ACORDES[Math.floor(paso / 8) % 4], k = paso % 8; if (k === 0 || k === 5) nota(a[0], sig, 0.7, 0.16, 'sine', salida); if ([0, 3, 6].includes(k)) a.slice(1).forEach((n) => nota(n, sig, 0.45, 0.045, 'triangle', salida)); if (Math.random() < (k % 2 ? 0.28 : 0.5)) { m = Math.max(0, Math.min(5, m + Math.floor(Math.random() * 3) - 1)); nota(MELODIA[m], sig, 0.6, 0.06, 'triangle', salida); } sig += k % 2 ? 0.25 : 0.29; paso++; } }, 300); return true;
  } catch { return false; }
}
