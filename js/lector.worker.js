// Prepara el lector de textos. Si el sitio no entrega archivos binarios, usa la copia en base64 (.txt).
const pedir = self.fetch.bind(self);
self.fetch = async (r, o) => {
  const u = String(r?.url ?? r); if (!u.includes('/modelos/')) return pedir(r, o);
  const a = await pedir(r, o).catch(() => null); if (a?.ok) return a;
  const t = await pedir(u + '.txt'); if (!t.ok) return t;
  return new Response(Uint8Array.from(atob((await t.text()).trim()), (c) => c.charCodeAt(0)));
};
importScripts(new URL('../vendor/worker.min.js', self.location.href).href);
