// Piezas redondeadas y un "lote" que une muchas en una sola malla para que el piso corra liviano.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const cache = new Map(), guarda = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const caja = (w, h, d, r = 0.08) => guarda(`c${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) < 0.7 ? 1 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
export const cil = (a, b, h, s = 20) => guarda(`l${a},${b},${h},${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
export const esf = (r, s = 18) => guarda(`e${r},${s}`, () => new THREE.SphereGeometry(r, s, Math.ceil(s * 0.7)));
export const cono = (r, h, s = 16) => guarda(`o${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
export const aro = (r, t, arco = Math.PI * 2) => guarda(`t${r},${t},${arco}`, () => new THREE.TorusGeometry(r, t, 10, 28, arco));
export const media = (r) => guarda(`m${r}`, () => new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2));

const MATE = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
export class Lote {
  constructor() { this.partes = []; }
  // pon(geometría, color, [x, y, z], [rx, ry, rz], escala)
  pon(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], esc = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.deleteAttribute('uv');
    m4.compose(p.set(...pos), q.setFromEuler(e.set(...rot)), Array.isArray(esc) ? s.set(...esc) : s.setScalar(esc)); g.applyMatrix4(m4);
    const n = g.attributes.position.count, c = new Float32Array(n * 3); col.set(color); for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.partes.push(g); return this;
  }
  // Agrega una geometría que ya trae sus propios colores.
  crudo(g) { this.partes.push(g); return this; }
  malla({ sombra = true, material = MATE } = {}) { const m = new THREE.Mesh(mergeGeometries(this.partes), material); m.castShadow = sombra; m.receiveShadow = true; this.partes = []; return m; }
}
// La densidad agranda el lienzo sin cambiar las medidas con que se dibuja: 2 se lee nítido de cerca.
export function textura(w, h, dibujar, densidad = 1) { const c = document.createElement('canvas'); c.width = w * densidad; c.height = h * densidad; const x = c.getContext('2d'); x.scale(densidad, densidad); dibujar(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.redibujar = (f) => { x.clearRect(0, 0, w, h); (f ?? dibujar)(x, w, h); t.needsUpdate = true; }; return t; }

// Triángulos sueltos con color propio: sirve para techos y calles hechas a medida.
export class Tejido { constructor() { this.p = []; this.c = []; } tri(a, b, c, color) { const k = new THREE.Color(color); this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b); return this; } cara(a, b, c, d, color) { return this.tri(a, b, c, color).tri(a, c, d, color); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; } }
