// Entrega un mensaje al dueño: por formulario si existe; si no, prepara WhatsApp, correo o copia.
import { CONFIG } from './config.js';
import { h, copiar } from './datos.js';
export async function mandar(caja, asunto, texto, alListo) {
  if (CONFIG.formulario) { try { const r = await fetch(CONFIG.formulario, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ asunto, mensaje: texto }) }); if (r.ok) { caja.innerHTML = `<p class="consejo">Enviado. ${h(CONFIG.dueno)} lo recibirá pronto.</p>`; alListo?.(); return; } } catch { /* se ofrece el camino manual */ } }
  caja.innerHTML = `<p class="consejo">Tu mensaje está listo. Elige por dónde enviarlo:</p><div class="fila fin"><a class="boton principal" target="_blank" rel="noreferrer" href="https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}">WhatsApp</a><a class="boton" target="_blank" rel="noreferrer" href="mailto:${CONFIG.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(texto)}">Correo</a><button type="button" data-cop>Copiar</button></div><details><summary>Ver el mensaje</summary><p class="previo">${h(texto)}</p></details>`;
  caja.querySelector('[data-cop]').onclick = (e) => copiar(texto, e.target); caja.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => alListo?.())); caja.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
