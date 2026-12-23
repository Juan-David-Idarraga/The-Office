// La campana: reúne lo que necesita atención hoy, venga de donde venga.
import { leer, guardar, hoy, pesos } from './datos.js';
import { orden } from './oficios/tareas.js';
import { vencidos } from './oficios/recordatorios.js';
import { pendientes } from './oficios/seguimiento.js';
import { plata } from './oficios/dia.js';
import { mejores } from './oficios/ofertas.js';
export function avisos(d = leer()) {
  const H = hoy(), l = [];
  vencidos(d).forEach((r) => l.push({ id: 'r-' + r.id, grave: true, t: r.texto, s: 'Recordatorio', ir: ['tablon', 'recordatorios'] }));
  orden(d.tareas).filter((t) => t.fecha && t.fecha < H).forEach((t) => l.push({ id: 't-' + t.id, grave: true, t: t.texto, s: 'Tarea con fecha pasada', ir: ['tablon', 'tareas'] }));
  pendientes(d).forEach((x) => l.push({ id: 's-' + x.k, t: x.t, s: x.tipo === 'cliente' ? 'Toca escribirle a este cliente' : 'Toca preguntar por esta postulación', ir: ['tablon', 'seguimiento'] }));
  plata(d).filter((p) => p.n <= (p.fuerte ? 5 : 2)).forEach((p) => l.push({ id: 'p-' + p.t, t: `${p.t}: ${pesos(p.m)}`, s: p.n === 0 ? 'Se cobra hoy' : p.n === 1 ? 'Se cobra mañana' : `Se cobra en ${p.n} días`, ir: ['chaucha', p.fuerte ? 'tarjeta' : 'subs'] }));
  const m = mejores(); if (m.length) l.push({ id: 'ofertas', t: m.length === 1 ? 'Una oferta te calza bien' : `${m.length} ofertas te calzan bien`, s: m[0].t, ir: ['catalejo'] });
  return l.filter((a) => d.vistos[a.id] !== H);
}
export const visto = (ids) => guardar((d) => { const H = hoy(); d.vistos = Object.fromEntries(Object.entries(d.vistos).filter(([, f]) => f === H)); [].concat(ids).forEach((i) => { d.vistos[i] = H; }); });
