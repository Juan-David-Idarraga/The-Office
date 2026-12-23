// El equipo de The Office y los dos personajes: cuerpo, cara y manera de moverse.
import * as THREE from 'three';
import { Lote, caja, cil, esf, cono, aro, media, textura } from './formas.js';

export const EQUIPO = {
  pixel: { nombre: 'Pixel', oficio: 'Estudio de diseño', color: '#f27d68', hondo: '#b8432f', tenue: '#ffe3dc', saluda: ['¿Qué diseñamos hoy?', 'Una buena portada abre puertas.', 'Pásame una captura y la visto de gala.'] },
  rama: { nombre: 'Rama', oficio: 'Huerto de proyectos', color: '#6fae52', hondo: '#3d7327', tenue: '#e4f3d8', saluda: ['¿Vamos a ver cómo crecen tus repositorios?', 'Un repo sin riego se marchita.', 'Aquí todo brota de a poco.'] },
  lupa: { nombre: 'Lupa', oficio: 'Lectura de documentos', color: '#9a86d6', hondo: '#5f49a3', tenue: '#ebe5fb', saluda: ['Si tiene letras, lo leo.', '¿Boleta, apunte o libro?', '¿Has visto mis lentes? Ah, los tengo puestos.'] },
  chaucha: { nombre: 'Chaucha', oficio: 'Finanzas', color: '#eab03d', hondo: '#8f6208', tenue: '#fff0cc', saluda: ['Moneda a moneda se llena la alcancía.', '¿Ordenamos las cuentas?', 'Hoy no gasto… casi nada.'] },
  birrete: { nombre: 'Birrete', oficio: 'Currículum Harvard', color: '#b04a58', hondo: '#7a2733', tenue: '#f8e1e4', saluda: ['Pégame la oferta y ajusto tu currículum.', 'Una página, bien contada.', 'Aquí se destaca, pero no se inventa.'] },
  byte: { nombre: 'Miss Byte', oficio: 'Entrevistas en inglés', color: '#5a6fd8', hondo: '#34439c', tenue: '#e2e6fc', saluda: ['Hello! Ready for your interview?', 'Speak slowly, think clearly.', 'Let’s practice. Yo te corrijo en español.'] },
  pudu: { nombre: 'Pudú', oficio: 'Guía del museo', color: '#8a9a4b', hondo: '#55632a', tenue: '#eef2d8', saluda: ['¡Hola! ¿Te muestro los proyectos?', 'Soy chico, pero me sé cada vitrina de memoria.', 'Sígueme, o mira a tu ritmo.'] },
  tasa: { nombre: 'Tasa', oficio: 'Cotizador rápido', color: '#42a5a8', hondo: '#1c6d70', tenue: '#d8f1f0', saluda: ['Tu tiempo vale. ¿Sacamos la cuenta?', 'Nunca regales la última hora.', 'Primero el alcance, después el precio.'] },
  pancha: { nombre: 'Pancha', oficio: 'Clientes de barrio', color: '#b565b0', hondo: '#76306f', tenue: '#f7e3f5', saluda: ['¡Caserito! ¿A quién visitamos hoy?', 'Yo conozco a todo el barrio.', 'Primero se saluda, después se vende.'] },
  lorenzo: { nombre: 'Lorenzo', oficio: 'Traductor de prompts', color: '#2b9fd6', hondo: '#0e6491', tenue: '#dbf0fb', saluda: ['Cuéntame tu idea y la paso a prompt.', 'Tú lo dices a tu manera, yo lo ordeno.', 'Hablo humano y hablo máquina.'] },
  catalejo: { nombre: 'Catalejo', oficio: 'Ofertas de trabajo', color: '#4b6fa8', hondo: '#274069', tenue: '#e0e9f6', saluda: ['¡Pega a la vista!', 'Déjame mirar el horizonte.', 'El que madruga, postula primero.'] },
};

// La cara es un lienzo: parpadea, sonríe y se concentra.
function cara(fondo, tinta, lente, rubor, liso, pico) {
  const est = { animo: 'normal', cerrado: false };
  const dibujar = (x, w, h) => {
    if (!liso) { x.fillStyle = fondo; x.fillRect(0, 0, w, h); } x.fillStyle = x.strokeStyle = tinta; x.lineCap = 'round'; x.lineWidth = 9; const y = h * 0.44, d = w * 0.2;
    if (lente) return;
    for (const s of [-1, 1]) {
      const cx = w / 2 + s * d;
      if (est.animo === 'feliz') { x.beginPath(); x.arc(cx, y + 8, 14, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
      else if (est.cerrado || est.animo === 'sueno') { x.beginPath(); x.moveTo(cx - 12, y); x.lineTo(cx + 12, y); x.stroke(); }
      else { const alto = est.animo === 'trabajo' ? 13 : 19; x.beginPath(); x.ellipse(cx, y, 12, alto, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 4, y - alto * 0.4, 4.5, 0, 7); x.fill(); x.fillStyle = tinta; }
    }
    x.globalAlpha = rubor ? 0.62 : 0.35; x.fillStyle = '#ff6f6f'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(w / 2 + s * w * 0.33, h * 0.64, rubor ? 17 : 12, rubor ? 12 : 8, 0, 0, 7); x.fill(); } x.globalAlpha = 1; if (rubor) { x.fillStyle = '#c47a52'; for (const s of [-1, 1]) for (const [a, b] of [[34, 0], [46, 7], [40, -9], [55, -3], [26, 9]]) { x.beginPath(); x.arc(w / 2 + s * a, h * 0.6 + b, 2.6, 0, 7); x.fill(); } } 
    if (pico) return; // la boca es el pico
    x.lineWidth = 7; x.beginPath(); if (est.animo === 'trabajo') { x.moveTo(w / 2 - 8, h * 0.68); x.lineTo(w / 2 + 8, h * 0.68); } else if (est.animo === 'feliz') { x.fillStyle = tinta; x.arc(w / 2, h * 0.6, 14, 0, Math.PI); x.fill(); } else x.arc(w / 2, h * 0.58, 12, Math.PI * 0.15, Math.PI * 0.85); x.stroke();
  };
  const t = textura(192, 128, dibujar, 2); return { t, poner(c) { Object.assign(est, c); t.redibujar(); }, est };
}
const pantalla = (c, w, h, curva = 0.16) => { const g = new THREE.PlaneGeometry(w, h, 12, 8), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) / (w / 2), y = a.getY(i) / (h / 2); a.setZ(i, -curva * (x * x + y * y * 0.6)); } g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: c.t, roughness: 0.45, transparent: true , transparent: true, alphaTest: 0.02 })); };

// Quien recorre el piso: dos personajes.
const PERSONAS = { hombre: { nombre: 'Él', color: '#2f7f86', hondo: '#24646a', piel: '#c58a5e' }, mujer: { nombre: 'Ella', color: '#e9a53a', hondo: '#c98520', piel: '#ffe1cf' } };

const MODELOS = {
  hombre(c) { // rulos, lentes y camisa abierta
    const cu = new Lote().pon(caja(0.6, 0.62, 0.42, 0.16), '#fffaf0', [0, 0.74, 0]).pon(caja(0.6, 0.24, 0.4, 0.08), '#38507a', [0, 0.41, 0]); for (const s of [-1, 1]) cu.pon(caja(0.24, 0.64, 0.46, 0.09), c.color, [s * 0.22, 0.75, 0]).pon(caja(0.1, 0.2, 0.06, 0.02), c.hondo, [s * 0.13, 0.97, 0.21], [0, 0, s * 0.5]); cu.pon(caja(0.56, 0.6, 0.1, 0.05), c.color, [0, 0.75, -0.19]);
    const ca = new Lote().pon(esf(0.45, 26), c.piel, [0, 0.4, 0], [0, 0, 0], [1, 0.95, 0.94]); for (const x of [-1, 1]) ca.pon(esf(0.09, 10), c.piel, [x * 0.45, 0.36, 0]); const N = ['#2a1b14', '#3a261b', '#22150f'];
    ca.pon(media(0.47), N[0], [0, 0.45, -0.05], [-0.4, 0, 0]); for (let f = 0; f < 5; f++) { const n = [15, 14, 11, 7, 2][f], y = 0.5 + [0, 0.13, 0.25, 0.34, 0.39][f], r = [0.44, 0.42, 0.33, 0.2, 0.07][f]; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + f * 0.4, z = Math.sin(a) * r - 0.03; if (f < 1 && z > 0.2) continue; ca.pon(esf(0.115 + ((i * 7 + f) % 3) * 0.014, 9), N[(i + f) % 3], [Math.cos(a) * r, y + ((i * 5) % 3) * 0.02, z]); } } for (let i = 0; i < 8; i++) { const a = Math.PI * (1.08 + i * 0.12); ca.pon(esf(0.11, 9), N[i % 3], [Math.cos(a) * 0.42, 0.36 - (i % 2) * 0.05, Math.sin(a) * 0.4]); }
    for (const x of [-1, 1]) ca.pon(aro(0.125, 0.018), '#1f1c22', [x * 0.135, 0.405, 0.475], [0, x * 0.16, 0]).pon(caja(0.02, 0.025, 0.42, 0.005), '#1f1c22', [x * 0.38, 0.42, 0.24], [0, x * 0.42, 0]); ca.pon(caja(0.05, 0.02, 0.02, 0.005), '#1f1c22', [0, 0.42, 0.49]); return { cu, ca, alto: 1.0, fondo: c.piel, cara: [0.6, 0.38, 0.36, 0.39, 0.13], tinta: '#2a1b14' };
  },
  mujer(c) { // pelo largo, pecas y mejillas coloradas
    const cu = new Lote().pon(caja(0.56, 0.58, 0.4, 0.17), c.color, [0, 0.76, 0]).pon(caja(0.58, 0.07, 0.42, 0.03), c.hondo, [0, 0.52, 0]).pon(cil(0.16, 0.2, 0.09, 18), c.color, [0, 1.03, 0.01]).pon(caja(0.54, 0.22, 0.38, 0.08), '#4a6a9c', [0, 0.4, 0]);
    const P = '#7a4526', Q = '#8d5431', ca = new Lote().pon(esf(0.45, 26), c.piel, [0, 0.4, 0], [0, 0, 0], [1, 0.95, 0.94]).pon(media(0.48), P, [0, 0.42, -0.04], [-0.36, 0, 0], [1.02, 1.02, 1]).pon(esf(0.4, 20), P, [0, 0.16, -0.23], [0, 0, 0], [1.12, 1.3, 0.62]).pon(esf(0.34, 18), Q, [0, -0.16, -0.27], [0, 0, 0], [1.12, 1.15, 0.6]); for (const x of [-1, 1]) ca.pon(esf(0.16, 14), Q, [x * 0.41, 0.3, 0.04], [0, 0, x * 0.1], [0.62, 1.7, 0.85]).pon(esf(0.15, 14), P, [x * 0.4, 0.02, -0.02], [0, 0, x * 0.06], [0.66, 1.6, 0.8]).pon(esf(0.17, 14), P, [x * 0.2, 0.72, 0.25], [0.5, 0, x * -0.75], [1.15, 0.5, 0.62]);
    ca.pon(cil(0.055, 0.055, 0.03, 12), '#e4604e', [0.36, 0.62, 0.25], [0.9, 0, -0.5]); return { cu, ca, alto: 1.0, fondo: c.piel, cara: [0.6, 0.38, 0.36, 0.39, 0.13], tinta: '#5a3420', rubor: true };
  },
  pixel(c) { // cabeza de cámara con boina
    const cu = new Lote().pon(caja(0.72, 0.66, 0.54, 0.2), c.color, [0, 0.66, 0]).pon(caja(0.42, 0.3, 0.06, 0.05), '#fff4ea', [0, 0.62, 0.27]).pon(aro(0.3, 0.05), '#5a3a34', [0, 0.95, 0.02], [Math.PI / 2, 0, 0]);
    const ca = new Lote().pon(caja(1.02, 0.76, 0.66, 0.18), '#fff4ea', [0, 0.38, 0]).pon(caja(1.04, 0.2, 0.68, 0.09), c.color, [0, 0.16, 0]).pon(cil(0.29, 0.31, 0.2, 28), '#4a3b3b', [0, 0.42, 0.38], [Math.PI / 2, 0, 0]).pon(cil(0.22, 0.22, 0.06, 28), '#22303f', [0, 0.42, 0.48], [Math.PI / 2, 0, 0]).pon(esf(0.07), '#bfe9ff', [0.08, 0.5, 0.5]).pon(esf(0.035), '#ffffff', [-0.07, 0.36, 0.51])
      .pon(caja(0.2, 0.12, 0.1, 0.04), '#ffe08a', [-0.36, 0.64, 0.32]).pon(cil(0.06, 0.06, 0.08), '#e04f3a', [0.36, 0.79, 0.05]).pon(esf(0.42), c.hondo, [-0.08, 0.8, -0.02], [0, 0, 0.14], [1, 0.34, 0.95]).pon(cil(0.03, 0.03, 0.1), c.hondo, [-0.1, 0.96, 0]);
    return { cu, ca, alto: 0.98, lente: true };
  },
  rama(c) { // macetero con hojas
    const cu = new Lote().pon(cil(0.46, 0.34, 0.66, 24), '#d98a57', [0, 0.62, 0]).pon(cil(0.51, 0.51, 0.14, 24), '#e79c68', [0, 0.95, 0]).pon(caja(0.36, 0.26, 0.06, 0.06), '#f4d9b4', [0, 0.62, 0.4]).pon(esf(0.07), c.color, [0, 0.62, 0.44], [0, 0, 0], [1, 1.4, 0.4]);
    const ca = new Lote().pon(esf(0.5, 24), '#8fca6b', [0, 0.42, 0], [0, 0, 0], [1, 0.92, 0.94]).pon(cil(0.035, 0.05, 0.3), c.hondo, [0, 0.96, 0]);
    for (const [r, x] of [[0.9, 0.2], [-0.9, -0.2]]) ca.pon(esf(0.22), c.color, [x, 1.13, 0], [0, 0, r], [0.55, 1.15, 0.28]);
    ca.pon(esf(0.1), '#ffd1dc', [-0.38, 0.72, 0.2]).pon(esf(0.045), '#ffc83d', [-0.41, 0.74, 0.28]); return { cu, ca, alto: 1.0, fondo: '#fbf7dd', cara: [0.62, 0.42, 0.44, 0.47] };
  },
  lupa(c) { // alta, con lentes enormes y pila de libros
    const cu = new Lote().pon(cil(0.27, 0.42, 0.86, 24), c.color, [0, 0.72, 0]).pon(cil(0.3, 0.3, 0.1, 24), '#fff4ea', [0, 1.13, 0]).pon(caja(0.46, 0.13, 0.32, 0.04), '#e77c6b', [0, 0.62, -0.42]).pon(caja(0.42, 0.13, 0.3, 0.04), '#f2c14e', [0.02, 0.76, -0.42]).pon(caja(0.45, 0.13, 0.31, 0.04), '#5aa9a3', [-0.01, 0.9, -0.42]);
    const ca = new Lote().pon(caja(0.86, 0.74, 0.68, 0.3), '#f3edff', [0, 0.37, 0]).pon(caja(0.88, 0.22, 0.7, 0.1), c.color, [0, 0.68, -0.01]).pon(esf(0.17), c.hondo, [0, 0.86, -0.12]);
    for (const x of [-0.21, 0.21]) ca.pon(aro(0.19, 0.038), '#4a3b6b', [x, 0.41, 0.41]); ca.pon(caja(0.08, 0.04, 0.04, 0.02), '#4a3b6b', [0, 0.43, 0.42]); return { cu, ca, alto: 1.16, fondo: '#f3edff', cara: [0.72, 0.5, 0.38, 0.36] };
  },
  chaucha(c) { // monedero con broche
    const cu = new Lote().pon(esf(0.52, 26), c.color, [0, 0.72, 0], [0, 0, 0], [1.08, 0.92, 0.86]).pon(caja(0.34, 0.05, 0.06, 0.02), '#6b4a10', [0, 0.92, 0.38], [-0.35, 0, 0]).pon(cil(0.15, 0.15, 0.05), '#fff0b8', [0, 0.62, 0.45], [Math.PI / 2, 0, 0]).pon(caja(0.035, 0.16, 0.03, 0.01), c.hondo, [0, 0.62, 0.48]);
    const ca = new Lote().pon(esf(0.52, 26), '#f6cf6f', [0, 0.36, 0], [0, 0, 0], [1.02, 0.8, 0.88]).pon(aro(0.5, 0.05, Math.PI), '#b8842a', [0, 0.45, 0]).pon(esf(0.11), '#fff0b8', [-0.1, 1.02, 0]).pon(esf(0.11), '#fff0b8', [0.1, 1.02, 0]); return { cu, ca, alto: 1.05, fondo: '#fff3d0', cara: [0.66, 0.42, 0.42, 0.425, 0.13] };
  },
  pancha(c) { // casera de feria con pañuelo, delantal y canasto
    const cu = new Lote().pon(esf(0.47, 24), c.color, [0, 0.66, 0], [0, 0, 0], [1.02, 0.98, 0.9]).pon(caja(0.52, 0.46, 0.08, 0.06), '#fffaf0', [0, 0.6, 0.38], [-0.08, 0, 0]).pon(caja(0.3, 0.16, 0.05, 0.03), '#ffd7f2', [0, 0.52, 0.44]).pon(aro(0.27, 0.05), '#fffaf0', [0, 0.99, 0.02], [Math.PI / 2, 0, 0]);
    cu.pon(cil(0.25, 0.18, 0.2, 14), '#c98f52', [0.62, 0.5, 0.16]).pon(aro(0.21, 0.022, Math.PI), '#a9703a', [0.62, 0.6, 0.16]); [['#e4604e', 0.54, 0.1], ['#ffb84d', 0.7, 0.12], ['#8ccc6d', 0.61, 0.27]].forEach(([k, x, z]) => cu.pon(esf(0.095, 10), k, [x, 0.62, z]));
    const ca = new Lote().pon(esf(0.47, 26), '#ffe6d3', [0, 0.38, 0], [0, 0, 0], [1.04, 0.92, 0.94]).pon(esf(0.5, 26), c.color, [0, 0.5, -0.09], [-0.22, 0, 0], [1.03, 0.86, 0.94]).pon(esf(0.13, 12), c.hondo, [0, 0.2, -0.5]).pon(cono(0.13, 0.26, 8), c.hondo, [-0.11, 0.06, -0.52], [Math.PI, 0, 0.4]).pon(cono(0.13, 0.26, 8), c.hondo, [0.11, 0.06, -0.52], [Math.PI, 0, -0.4]);
    for (const [x, y, z] of [[-0.24, 0.83, 0.16], [0.02, 0.92, 0.06], [0.27, 0.82, 0.14], [-0.4, 0.66, -0.02], [0.41, 0.64, -0.04]]) ca.pon(esf(0.045, 8), '#fffaf0', [x, y, z]); for (const s of [-1, 1]) ca.pon(aro(0.06, 0.02), '#ffd766', [s * 0.48, 0.2, 0.08], [0, 0.4 * s, 0]); return { cu, ca, alto: 1.03, fondo: '#fff3e8', liso: true, cara: [0.62, 0.4, 0.33, 0.43, 0.13] };
  },
  catalejo(c) { // vigía de faro con gorra y catalejo de bronce
    const cu = new Lote().pon(caja(0.7, 0.76, 0.5, 0.18), c.hondo, [0, 0.7, 0]).pon(caja(0.26, 0.4, 0.05, 0.03), '#fffaf0', [0, 0.86, 0.24]).pon(caja(0.26, 0.07, 0.06, 0.02), '#5b93dc', [0, 0.82, 0.245]).pon(caja(0.26, 0.07, 0.06, 0.02), '#5b93dc', [0, 0.96, 0.245]); for (const x of [-0.2, 0.2]) for (let i = 0; i < 3; i++) cu.pon(esf(0.04, 8), '#ffd766', [x, 0.5 + i * 0.15, 0.255]);
    cu.pon(cil(0.075, 0.075, 0.3, 14), '#c98d16', [0.5, 0.66, 0.24], [0.9, 0, -0.35]).pon(cil(0.1, 0.1, 0.22, 14), '#f2b92f', [0.57, 0.8, 0.43], [0.9, 0, -0.35]).pon(cil(0.12, 0.12, 0.05, 14), '#c98d16', [0.61, 0.87, 0.52], [0.9, 0, -0.35]);
    const ca = new Lote().pon(caja(0.88, 0.76, 0.7, 0.3), '#e6eef8', [0, 0.38, 0]).pon(cil(0.47, 0.42, 0.16, 26), '#fffaf0', [0, 0.86, -0.02], [-0.06, 0, 0]).pon(cil(0.4, 0.4, 0.14, 26), c.hondo, [0, 0.74, 0]).pon(caja(0.6, 0.045, 0.3, 0.02), '#26232a', [0, 0.69, 0.4], [0.2, 0, 0]).pon(aro(0.075, 0.022), '#ffd766', [0, 0.76, 0.41]).pon(esf(0.05, 8), '#ffd766', [0, 0.76, 0.42]).pon(esf(0.07, 8), '#fffaf0', [-0.26, 0.24, 0.35], [0, 0, 0], [1.4, 0.7, 0.4]).pon(esf(0.07, 8), '#fffaf0', [0.26, 0.24, 0.35], [0, 0, 0], [1.4, 0.7, 0.4]); return { cu, ca, alto: 1.08, fondo: '#f2f7fd', cara: [0.66, 0.44, 0.35, 0.36, 0.05] };
  },
  birrete(c) { // profesor con toga y birrete
    const cu = new Lote().pon(cil(0.24, 0.48, 0.84, 24), c.color, [0, 0.66, 0]).pon(caja(0.12, 0.6, 0.06, 0.02), '#ffd766', [-0.1, 0.7, 0.34], [-0.26, 0, 0.05]).pon(caja(0.12, 0.6, 0.06, 0.02), '#ffd766', [0.1, 0.7, 0.34], [-0.26, 0, -0.05]).pon(cil(0.06, 0.06, 0.5, 12), '#fffaf0', [0.5, 0.72, 0.18], [0, 0, 0.9]);
    const ca = new Lote().pon(esf(0.46, 26), '#f8ead9', [0, 0.38, 0], [0, 0, 0], [1.04, 0.92, 0.94]).pon(cil(0.38, 0.42, 0.2, 24), '#3a2a33', [0, 0.72, -0.02]).pon(caja(1.04, 0.07, 1.04, 0.03), '#3a2a33', [0, 0.86, -0.02], [0, Math.PI / 4, 0]).pon(cil(0.014, 0.014, 0.36, 6), '#ffd766', [0.5, 0.7, 0.18]).pon(cono(0.06, 0.16, 8), '#ffd766', [0.5, 0.5, 0.18]).pon(esf(0.05, 8), '#ffd766', [0, 0.92, 0]); return { cu, ca, alto: 1.1, fondo: '#fff8ec', cara: [0.62, 0.4, 0.36, 0.42, 0.13] };
  },
  byte(c) { // periodista con audífonos y micrófono
    const cu = new Lote().pon(caja(0.68, 0.76, 0.48, 0.18), c.color, [0, 0.7, 0]).pon(caja(0.24, 0.34, 0.05, 0.03), '#fffaf0', [0, 0.88, 0.235]).pon(caja(0.1, 0.3, 0.05, 0.02), '#ffb84d', [0, 0.84, 0.265]).pon(caja(0.22, 0.14, 0.04, 0.02), '#ffd766', [0.18, 0.58, 0.25]);
    const ca = new Lote().pon(esf(0.47, 26), '#e6e9ff', [0, 0.4, 0], [0, 0, 0], [1.04, 0.9, 0.94]).pon(aro(0.5, 0.055, Math.PI), '#2c3568', [0, 0.4, 0]).pon(esf(0.15, 14), '#ffb84d', [-0.5, 0.38, 0], [0, 0, 0], [0.6, 1.1, 1]).pon(esf(0.15, 14), '#ffb84d', [0.5, 0.38, 0], [0, 0, 0], [0.6, 1.1, 1]).pon(cil(0.02, 0.02, 0.34, 6), '#2c3568', [-0.4, 0.2, 0.22], [Math.PI / 2.3, 0, 0.6]).pon(esf(0.055, 10), '#2c3568', [-0.28, 0.13, 0.4]); return { cu, ca, alto: 1.06, fondo: '#f6f7ff', cara: [0.64, 0.42, 0.42, 0.43, 0.13] };
  },
  pudu(c) { // ciervo chico del sur de Chile, con pañuelo de guía
    const cu = new Lote().pon(esf(0.44, 24), '#a8683f', [0, 0.64, 0], [0, 0, 0], [0.98, 1, 0.88]).pon(esf(0.3, 20), '#e8c49c', [0, 0.6, 0.17], [0, 0, 0], [0.9, 1.05, 0.8]).pon(aro(0.27, 0.075), c.color, [0, 0.98, 0.03], [Math.PI / 2, 0, 0]).pon(cono(0.16, 0.24, 3), c.color, [0, 0.86, 0.34], [Math.PI - 0.3, 0, 0], [1, 1, 0.3]).pon(caja(0.4, 0.4, 0.2, 0.08), '#6b8f5a', [0, 0.7, -0.42]).pon(cil(0.08, 0.08, 0.5, 12), '#f2c14e', [0, 0.95, -0.42], [0, 0, Math.PI / 2]);
    const ca = new Lote().pon(esf(0.47, 26), '#b8774a', [0, 0.4, 0], [0, 0, 0], [1.02, 0.92, 0.94]).pon(esf(0.12, 14), '#5b3522', [0, 0.27, 0.5], [0, 0, 0], [1.1, 0.75, 0.6]); for (const x of [-1, 1]) ca.pon(esf(0.2, 14), '#a8683f', [x * 0.44, 0.72, -0.05], [0, 0, -x * 0.7], [0.55, 1.2, 0.35]).pon(esf(0.13, 12), '#f0c9ac', [x * 0.43, 0.71, 0.0], [0, 0, -x * 0.7], [0.5, 1.2, 0.3]).pon(cono(0.055, 0.24, 8), '#e9dcc4', [x * 0.15, 0.93, 0.02], [0, 0, -x * 0.12]); return { cu, ca, alto: 1.0, fondo: '#e8c49c', liso: true, cara: [0.62, 0.34, 0.47, 0.405, 0.14] };
  },
  lorenzo(c) { // guacamaya azul y amarilla, con cresta, cola larga y micrófono de intérprete
    const cu = new Lote().pon(esf(0.45, 26), c.color, [0, 0.68, 0], [0, 0, 0], [0.98, 1.12, 0.88]).pon(esf(0.36, 22), '#ffc93c', [0, 0.66, 0.14], [0, 0, 0], [0.92, 1.16, 0.82]).pon(cil(0.27, 0.27, 0.05, 20), '#fffaf0', [0, 1.05, 0.02]);
    for (const [k, x, l] of [[c.hondo, 0, 0.62], ['#ffc93c', -0.11, 0.5], ['#e8503a', 0.11, 0.5]]) cu.pon(caja(0.13, l, 0.05, 0.02), k, [x, 0.46 - l * 0.12, -0.46], [0.55, 0, x * -0.9]);
    const ca = new Lote().pon(esf(0.47, 26), c.color, [0, 0.4, 0], [0, 0, 0], [1.02, 0.94, 0.94]).pon(esf(0.3, 18), '#5cb85c', [0, 0.68, 0.08], [0, 0, 0], [1.1, 0.62, 0.95]);
    ca.pon(esf(0.15, 16), '#2f2b33', [0, 0.27, 0.49], [0, 0, 0], [0.9, 0.85, 0.95]).pon(cono(0.105, 0.24, 14), '#2f2b33', [0, 0.15, 0.575], [Math.PI - 0.32, 0, 0]); // pico
    for (const [k, x, y, a, l] of [['#ffc93c', 0, 0.98, -0.25, 0.34], ['#e8503a', -0.13, 0.94, -0.3, 0.28], [c.hondo, 0.13, 0.94, -0.3, 0.28]]) ca.pon(esf(l / 2, 12), k, [x, y, -0.06], [a, 0, x * -2.4], [0.36, 1.1, 0.3]);
    return { cu, ca, alto: 1.07, fondo: '#fffaf0', cara: [0.64, 0.36, 0.43, 0.425, 0.13], pico: true };
  },
  tasa(c) { // calculadora con corbata y lápiz
    const cu = new Lote().pon(caja(0.74, 0.8, 0.5, 0.12), c.color, [0, 0.72, 0]).pon(caja(0.1, 0.36, 0.04, 0.03), '#e4604e', [0, 0.78, 0.27]).pon(caja(0.14, 0.09, 0.06, 0.03), '#c44435', [0, 0.99, 0.27]);
    for (let i = 0; i < 4; i++) cu.pon(caja(0.11, 0.09, 0.04, 0.03), i % 2 ? '#ffe08a' : '#fff4ea', [i < 2 ? -0.22 : 0.22, 0.6 + (i % 2) * 0.17, 0.26]);
    const ca = new Lote().pon(caja(0.98, 0.7, 0.62, 0.15), '#e8f7f5', [0, 0.36, 0]).pon(caja(1.0, 0.14, 0.64, 0.06), c.hondo, [0, 0.7, 0]).pon(cil(0.035, 0.035, 0.56, 8), '#ffc83d', [0.53, 0.5, 0.05], [Math.PI / 2.4, 0, 0]).pon(cono(0.035, 0.1, 8), '#f4d9b4', [0.53, 0.58, 0.34], [Math.PI / 2.4, 0, 0]).pon(cil(0.02, 0.02, 0.22), '#54706f', [-0.3, 0.86, 0]).pon(esf(0.07), '#ff7d6b', [-0.3, 1.0, 0]); return { cu, ca, alto: 1.14, fondo: '#cdeee4', cara: [0.8, 0.46, 0.33, 0.33, 0.02] };
  },
};

const V = new THREE.Vector3();
export class Robot {
  constructor(id) {
    const c = EQUIPO[id] ?? PERSONAS[id]; Object.assign(this, { id, c, ruta: [], espera: 1 + Math.random() * 5, t: Math.random() * 9, salto: 0, saluda: 0, labor: 0, trabaja: false, mirada: null, vel: 1.75, alLlegar: null, parp: 2, alza: 0 });
    const m = MODELOS[id](c), g = this.grupo = new THREE.Group(); this.interior = new THREE.Group(); g.add(this.interior);
    this.cuerpo = m.cu.malla(); this.cabeza = new THREE.Group(); this.cabeza.add(m.ca.malla()); this.cabeza.position.y = m.alto; this.interior.add(this.cuerpo, this.cabeza);
    if (!m.lente) { this.cara = cara(m.fondo, m.tinta ?? '#4a3b32', false, m.rubor, m.liso ?? !!c.piel, m.pico); const [w, h, y, z, k] = m.cara, p = pantalla(this.cara, w, h, k ?? 0.09); p.position.set(0, y, z + 0.055); this.cabeza.add(p); }
    const brazo = (s) => { const b = new THREE.Group(), l = new Lote().pon(caja(0.15, 0.46, 0.16, 0.07), c.hondo, [0, -0.19, 0]).pon(esf(0.105), c.piel ?? '#fff4ea', [0, -0.42, 0]); b.add(l.malla()); b.position.set(s * ({ lupa: 0.4, tilin: 0.36, birrete: 0.4, hombre: 0.36, mujer: 0.33 }[id] ?? 0.49), m.alto - 0.14, 0.02); b.rotation.z = s * 0.2; this.interior.add(b); return b; };
    const pierna = (s) => { const b = new THREE.Group(); b.add(new Lote().pon(cil(0.075, 0.075, 0.26, 10), '#7a675c', [0, -0.12, 0]).pon(caja(0.24, 0.13, 0.33, 0.06), c.piel ? '#fffaf0' : c.hondo, [0, -0.26, 0.05]).malla()); b.position.set(s * 0.19, 0.33, 0); this.interior.add(b); return b; };
    this.bi = brazo(-1); this.bd = brazo(1); this.pi = pierna(-1); this.pd = pierna(1);
    this.alto = m.alto + ({ rama: 1.35 }[id] ?? 1.05);
    const som = new THREE.Mesh(new THREE.CircleGeometry(0.56, 24), new THREE.MeshBasicMaterial({ color: '#2b2117', transparent: true, opacity: 0.2, depthWrite: false })); som.rotation.x = -Math.PI / 2; som.position.y = 0.025; g.add(som); this.sombra = som;
    // Carta que muestra cuando termina un encargo.
    this.sobre = new Lote().pon(caja(0.46, 0.32, 0.05, 0.03), '#fffaf0').pon(cono(0.2, 0.18, 3), c.color, [0, 0.05, 0.03], [Math.PI, 0, 0], [1.1, 1, 0.12]).malla(); this.sobre.position.set(0, m.alto - 0.2, 0.72); this.sobre.visible = false; this.interior.add(this.sobre);
    this.taza = new Lote().pon(cil(0.1, 0.08, 0.17, 14), '#fffaf0', [0, -0.45, 0.12]).pon(cil(0.085, 0.085, 0.02, 14), '#5b3522', [0, -0.37, 0.12]).malla({ sombra: false }); this.taza.rotation.x = 1.1; this.taza.visible = false; this.bd.add(this.taza);
    g.traverse((o) => { o.userData.robot = id; o.castShadow = false; });
  }
  get x() { return this.grupo.position.x; } get z() { return this.grupo.position.z; }
  ir(ruta, alLlegar) { this.ruta = ruta.map(([x, z]) => ({ x, z })); this.alLlegar = alLlegar; this.mirada = null; }
  animo(a) { this.cara?.poner({ animo: a }); }
  celebrar() { this.salto = 1.5; this.animo('feliz'); clearTimeout(this.tf); this.tf = setTimeout(() => this.animo(this.trabaja ? 'trabajo' : 'normal'), 2600); }
  entregar() { this.sobre.visible = true; this.celebrar(); clearTimeout(this.ts); this.ts = setTimeout(() => { this.sobre.visible = false; }, 3200); }
  trabajar(si) { this.trabaja = si; this.animo(si ? 'trabajo' : 'normal'); }
  paso(dt) {
    this.t += dt; const g = this.grupo, k = Math.min(1, dt * 9); let anda = 0;
    if (this.libre !== undefined && this.libre !== null) { anda = 1; this.girar(this.libre, k); } else if (this.ruta.length) {
      const d = this.ruta[0], dx = d.x - g.position.x, dz = d.z - g.position.z, l = Math.hypot(dx, dz), v = this.vel * dt;
      if (l <= v) { g.position.x = d.x; g.position.z = d.z; this.ruta.shift(); if (!this.ruta.length) { const f = this.alLlegar; this.alLlegar = null; f?.(); } }
      else { g.position.x += (dx / l) * v; g.position.z += (dz / l) * v; anda = 1; this.girar(Math.atan2(dx, dz), k); }
    } else if (this.mirada !== null) this.girar(this.mirada, k);
    this.labor += ((this.trabaja && !anda ? 1 : 0) - this.labor) * k; this.saluda = Math.max(0, this.saluda - dt); this.salto = Math.max(0, this.salto - dt);
    const f = this.t * (this.ritmo ?? 9.5), o = Math.sin(f) * anda, rep = Math.sin(this.t * 2), tec = Math.sin(this.t * 17), fest = this.salto > 0 ? 1 : 0;
    this.pi.rotation.x = o * 0.75; this.pd.rotation.x = -o * 0.75;
    this.bi.rotation.x = -o * 0.7 - this.labor * (1.15 + tec * 0.18); this.bd.rotation.x = o * 0.7 - this.labor * (1.15 - tec * 0.18);
    this.bi.rotation.z = -0.2 - fest * 2.3; this.bd.rotation.z = 0.2 + fest * 2.3 + (this.saluda > 0 ? 2.35 + Math.sin(this.t * 13) * 0.35 : 0); if (this.sobre.visible) { this.bi.rotation.set(-1.25, 0, 0.35); this.bd.rotation.set(-1.25, 0, -0.35); }
    if (this.taza.visible && !anda) { this.bd.rotation.x = -1.15 - Math.max(0, Math.sin(this.t * 0.9)) * 0.55; this.bd.rotation.z = 0.05; }
    const br = Math.abs(Math.sin(this.t * 7.5)) * 0.42 * fest; this.interior.position.y = Math.abs(o) * 0.055 + br; this.interior.rotation.z = Math.sin(f) * 0.035 * anda;
    this.cuerpo.scale.set(1, 1 + rep * 0.014, 1); this.cabeza.rotation.z = Math.sin(this.t * 0.9) * 0.05; this.cabeza.rotation.x = this.labor * 0.16 + Math.sin(this.t * 1.3) * 0.025 - (this.alza += ((this.lugar === 'frente' && !anda && !this.labor ? 0.36 : anda ? 0 : 0.16) - this.alza) * k); this.cabeza.rotation.y = anda ? 0 : Math.sin(this.t * 0.55) * 0.2 * (1 - this.labor);
    this.sombra.scale.setScalar(1 - br * 0.6);
    if (this.cara && (this.parp -= dt) < 0) { const c = !this.cara.est.cerrado; this.cara.poner({ cerrado: c }); this.parp = c ? 0.12 : 2 + Math.random() * 4; }
  }
  girar(a, k) { const g = this.grupo; let d = a - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * k; }
  cabezaEn(cam, w, h) { V.set(this.x, this.alto + 0.15 + this.interior.position.y, this.z).project(cam); return { x: ((V.x + 1) / 2) * w, y: ((1 - V.y) / 2) * h, ve: V.z < 1 }; }
}
