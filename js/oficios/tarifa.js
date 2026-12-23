import { leer, guardar, pesos, numero, dinero, copiar, crearTarea, h } from '../datos.js';

// Retención chilena de boletas de honorarios (SII). Desde 2028 queda fija.
export const retencion = (anio) => (anio <= 2026 ? 0.1525 : anio === 2027 ? 0.16 : 0.17);
export const PLATAFORMAS = { directo: 'Cliente directo', workana: 'Workana', upwork: 'Upwork (10% referencial)', fiverr: 'Fiverr' };
export function comision(bruto, plataforma, usd) {
  if (plataforma === 'upwork') return bruto * 0.1; if (plataforma === 'fiverr') return bruto * 0.2; if (plataforma !== 'workana') return 0;
  const d = bruto / usd; return (Math.min(d, 300) * 0.2 + Math.max(0, Math.min(d, 3000) - 300) * 0.1 + Math.max(0, d - 3000) * 0.05) * usd; // tramos por cliente nuevo
}
// Busca el precio que, después de la comisión, deja lo que necesitas.
export function subir(neto, plataforma, usd) { let a = neto, b = neto * 1.4 + 1; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; m - comision(m, plataforma, usd) < neto ? (a = m) : (b = m); } return b; }
const red = (n) => { const p = n >= 1e6 ? 10000 : n >= 1e5 ? 5000 : 1000; return Math.ceil(n / p - 1e-9) * p; };
export function calcular(o) {
  const ret = o.boleta ? retencion(o.anio) : 0, hora = (o.sueldo / (1 - ret) + o.costos) / Math.max(1, o.horasMes);
  const base = hora * o.horas * o.dificultad * o.urgencia, precio = (holgura) => red(subir(base * (1 + holgura), o.plataforma, o.usd));
  const minimo = precio(0), justo = precio(o.duda), comodo = precio(o.duda + 0.25), com = comision(justo, o.plataforma, o.usd);
  return { hora, minimo, justo, comodo, comision: com, retenido: (justo - com) * ret, recibes: (justo - com) * (1 - ret), ret };
}
// Referencias rápidas de tamaño, para partir de algo cuando no hay estimación.
const TAMANOS = [['Página simple', 20], ['Sitio con varias secciones', 45], ['Carta o catálogo digital', 60], ['Reservas o pedidos', 110], ['Punto de venta', 220], ['App móvil', 260]];
const INICIO = { proyecto: '', sueldo: 900000, costos: 80000, horasMes: 100, horas: 40, dificultad: 1, duda: 0.2, urgencia: 1, plataforma: 'directo', boleta: true, usd: 950 };

export default {
  abrir(raiz, robot, extra = {}) {
    const o = { ...INICIO, usd: leer().dolar, ...leer().tarifa, ...(extra.proyecto ? { proyecto: extra.proyecto } : {}), anio: new Date().getFullYear() }, sel = (n, ops) => `<select name="${n}">${ops.map(([v, t]) => `<option value="${v}" ${String(o[n]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`, din = (n) => `<input name="${n}" data-dinero inputmode="numeric" value="${o[n].toLocaleString('es-CL')}">`;
    raiz.innerHTML = `<form>
      <section><h3>Tu mes</h3><div class="dos">
        <label class="campo">Quiero ganar líquido${din('sueldo')}</label><label class="campo">Gastos de trabajo${din('costos')}</label>
        <label class="campo">Horas que puedo cobrar<input name="horasMes" type="number" min="1" max="250" value="${o.horasMes}"></label>
        <label class="marca"><input name="boleta" type="checkbox" ${o.boleta ? 'checked' : ''}> Emito boleta de honorarios</label></div></section>
      <section><h3>El proyecto</h3>
        <label class="campo">Nombre<input name="proyecto" value="${h(o.proyecto)}" placeholder="Sitio web para…" maxlength="60"></label><div class="dos">
        <label class="campo" id="p-h">Horas estimadas<input name="horas" type="number" min="1" max="3000" value="${o.horas}"></label>
        <label class="campo">Dificultad${sel('dificultad', [[1, 'Ya lo he hecho'], [1.15, 'Tiene algo nuevo'], [1.35, 'Es un desafío']])}</label>
        <label class="campo">¿Qué tan claro está?${sel('duda', [[0.1, 'Muy claro'], [0.2, 'Más o menos'], [0.4, 'Hay muchas dudas']])}</label>
        <label class="campo">Plazo${sel('urgencia', [[1, 'Normal'], [1.2, 'Apurado'], [1.4, 'Para ayer']])}</label>
        <label class="campo">Dónde lo vendo${sel('plataforma', Object.entries(PLATAFORMAS))}</label>
        <label class="campo" id="p-usd">Dólar a usar${din('usd')}</label></div></section></form>
      <details><summary>No sé cuántas horas son</summary><div class="chips">${TAMANOS.map(([t, n]) => `<button type="button" data-h="${n}">${t}<small>${n} h</small></button>`).join('')}</div></details><div id="p-res" aria-live="polite"></div>`; raiz.onclick = (e) => { const n = e.target.closest('[data-h]')?.dataset.h; if (!n) return; f.horas.value = n; pintar(); robot.decir('Es un punto de partida. Ajústalo a lo que conoces de ti.'); };
    const f = raiz.querySelector('form'), res = raiz.querySelector('#p-res'); dinero(raiz); let r;
    const texto = () => { const mitad = pesos(r.justo / 2); return `Hola, gracias por contarme sobre ${o.proyecto || 'tu proyecto'}.\n\nEl valor es de ${pesos(r.justo)} e incluye ${o.horas} horas estimadas de trabajo, con dos rondas de ajustes.\n\nForma de pago: ${mitad} para comenzar y ${mitad} al entregar.\n\nLos cambios fuera de lo acordado se cotizan aparte, a ${pesos(red(r.hora))} por hora.\n\n¿Te parece si conversamos los detalles?`; };
    function pintar() {
      for (const e of f.elements) { if (!e.name) continue; o[e.name] = e.type === 'checkbox' ? e.checked : e.name === 'proyecto' || e.name === 'plataforma' ? e.value : e.matches('[data-dinero]') ? numero(e.value) : Number(e.value) || 0; }
      o.usd ||= 950; raiz.querySelector('#p-usd').classList.toggle('oculto', o.plataforma !== 'workana'); const { anio, ...g } = o; guardar((d) => { d.tarifa = g; }); r = calcular(o);
      if (!o.sueldo || !o.horas || !o.horasMes) { res.innerHTML = ''; return; }
      const carga = o.horas / o.horasMes;
      res.innerHTML = `<p class="cifra"><span>Precio recomendado</span><b>${pesos(r.justo)}</b></p>
        <ul class="cuentas"><li><span>Tu hora vale</span><b>${pesos(r.hora)}</b></li>${r.comision ? `<li><span>Comisión de ${PLATAFORMAS[o.plataforma].split(' ')[0]}</span><b>−${pesos(r.comision)}</b></li>` : ''}${r.ret ? `<li><span>Retención SII ${(r.ret * 100).toLocaleString('es-CL')}% (${o.anio})</span><b>−${pesos(r.retenido)}</b></li>` : ''}<li><span>Recibes al cobrar</span><b>${pesos(r.recibes)}</b></li></ul>
        <div class="rango"><span>Bajo <b>${pesos(r.minimo)}</b> pierdes plata</span><span>Con holgura: <b>${pesos(r.comodo)}</b></span></div>
        <p class="consejo">${carga > 1 ? `Son ${carga.toLocaleString('es-CL', { maximumFractionDigits: 1 })} meses de trabajo. Cobra por etapas y pide un anticipo.` : o.duda >= 0.4 ? 'Con tantas dudas, ofrece primero una etapa corta y pagada para definir el alcance.' : o.horas < 8 ? 'Es un encargo chico: considera un cobro mínimo de medio día.' : 'Pide la mitad antes de partir y deja por escrito qué incluye.'}</p>
        <label class="campo">Mensaje para el cliente<textarea rows="9">${h(texto())}</textarea></label>
        <div class="fila fin"><button class="principal" type="button" id="p-copiar">Copiar mensaje</button><button type="button" id="p-tarea">Recordarme enviarlo</button></div>
        <p class="nota">Comisiones consultadas en diciembre de 2026: confirma en cada plataforma. La retención es un anticipo de tus impuestos y cotizaciones; un contador puede ajustar tu caso.</p>`;
    }
    f.oninput = pintar; f.onsubmit = (e) => e.preventDefault();
    res.onclick = (e) => { if (e.target.id === 'p-copiar') { copiar(res.querySelector('textarea').value, e.target); robot.celebrar(); } if (e.target.id === 'p-tarea') robot.decir(crearTarea(`Enviar cotización${o.proyecto ? ` de ${o.proyecto}` : ''}: ${pesos(r.justo)}`, { proyecto: o.proyecto || 'Clientes' }) ? 'Quedó en tu tablón.' : 'Ya lo habíamos anotado.'); };
    pintar(); return {};
  },
};
