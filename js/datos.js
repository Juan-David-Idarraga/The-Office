// Memoria de la oficina. Todo queda en este navegador; nada se envía a ningún servidor.
const CLAVE = 'the-office-v1', ANTES = 'villa-pega-v1';
const VACIO = {
  tareas: [], entregadas: 0, riegos: 0,
  github: { usuario: '', repos: [], revisado: null },
  ahorro: { ingreso: 0, gastos: [], metas: [], movimientos: [] },
  tarifa: {}, ajustes: { hora: 'real' }, dolar: 950,
  suscripciones: [], tarjetas: [], curriculum: null, ingles: { sesiones: [] }, persona: '', dueno: false, recordatorios: [], vistos: {}, rutina: [], wilson: { mimos: 0 }, ultimoDia: '', postulaciones: [], descartadas: [], clientes: [], contactos: {}, zona: null, prompts: [], promptBorrador: null,
};
let datos = structuredClone(VACIO);
// La primera vez trae una copia de lo que había en Villa Pega; desde ahí cada proyecto guarda lo suyo.
try { const g = JSON.parse(localStorage.getItem(CLAVE) ?? localStorage.getItem(ANTES)); if (g) datos = { ...datos, ...g, ahorro: { ...datos.ahorro, ...g.ahorro }, github: { ...datos.github, ...g.github } }; } catch { /* sin almacenamiento */ }

delete datos.visita; delete datos.ideas;
const oyentes = new Set();
export const leer = () => datos;
export function guardar(cambio) {
  cambio?.(datos);
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* modo privado */ }
  oyentes.forEach((f) => f(datos));
}
export const alCambiar = (f) => { oyentes.add(f); return () => oyentes.delete(f); };
export const respaldo = () => JSON.stringify(datos, null, 2);
export function restaurar(texto) {
  const g = JSON.parse(texto);
  if (!Array.isArray(g?.tareas) || !g.ahorro) throw new Error('Ese archivo no es un respaldo de The Office.');
  datos = { ...structuredClone(VACIO), ...g }; guardar();
}

export const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export function crearTarea(texto, extra = {}) {
  if (datos.tareas.some((t) => !t.hecha && t.texto === texto)) return false;
  guardar((d) => d.tareas.unshift({ id: id(), texto, proyecto: '', fecha: '', hecha: false, creada: Date.now(), ...extra }));
  return true;
}
export const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

// Entregas de esta visita: viven en memoria y se pueden volver a bajar desde el archivador.
export const entregas = [];
export function entregar(nombre, blob) {
  entregas.unshift({ nombre, blob, url: URL.createObjectURL(blob), hora: new Date() });
  if (entregas.length > 30) URL.revokeObjectURL(entregas.pop().url);
  guardar((d) => d.entregadas++);
}
// En la vista previa de Claude las descargas pasan por su propio permiso; en la web normal, por un enlace.
let descargas = null; globalThis.claude?.use?.('downloads').then((d) => { descargas = d; }, () => {});
export async function bajar(nombre, blob) {
  if (descargas) { try { await descargas.save({ filename: nombre, data: blob }); } catch { /* la persona prefirió no guardar */ } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}

// --- Utilidades de interfaz compartidas ---
// El último recorte queda en la mesa, para ponerle fondo o usarlo en una portada.
export const mesa = { recorte: null, nombre: '' };
export const pesos = (n) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-CL');
export const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const numero = (v) => Number(String(v).replace(/[^\d-]/g, '')) || 0;
export async function copiar(texto, boton) { try { await navigator.clipboard.writeText(texto); const a = boton.textContent; boton.textContent = 'Copiado'; setTimeout(() => { boton.textContent = a; }, 1500); } catch { boton.textContent = 'Selecciona y copia a mano'; } }
// Los campos de dinero muestran puntos de miles mientras se escribe.
export function dinero(raiz) { raiz.addEventListener('input', (e) => { const i = e.target; if (!i.matches?.('[data-dinero]')) return; const n = numero(i.value); i.value = n ? n.toLocaleString('es-CL') : ''; }); }
