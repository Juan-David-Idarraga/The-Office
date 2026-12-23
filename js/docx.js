// Word mínimo y limpio: texto real en una sola columna, sin tablas ni cuadros, para que los filtros lo lean.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tabla = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = tabla[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(archivos) {
  const t = new TextEncoder(), partes = [], indice = []; let pos = 0;
  const cab = (firma, n, b, extra) => { const v = new DataView(new ArrayBuffer(extra ? 46 : 30)); let i = 0; const u4 = (x) => { v.setUint32(i, x, true); i += 4; }, u2 = (x) => { v.setUint16(i, x, true); i += 2; }; u4(firma); if (extra) u2(20); u2(20); u2(0x800); u2(0); u2(0); u2(0x5a21); u4(crc(b)); u4(b.length); u4(b.length); u2(n.length); u2(0); if (extra) { u2(0); u2(0); u2(0); u4(0); u4(pos); } return new Uint8Array(v.buffer); };
  for (const [nombre, texto] of archivos) { const n = t.encode(nombre), b = t.encode(texto), c = cab(0x04034b50, n, b); indice.push(cab(0x02014b50, n, b, true), n); partes.push(c, n, b); pos += c.length + n.length + b.length; }
  const largo = indice.reduce((s, x) => s + x.length, 0), f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, archivos.length, true); f.setUint16(10, archivos.length, true); f.setUint32(12, largo, true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...indice, f.buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
const tramo = (t, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}<w:sz w:val="${(o.t ?? 11) * 2}"/></w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
export function docx(lineas) {
  const cuerpo = lineas.map((l) => {
    if (l.tipo === 'nombre') return `<w:p><w:pPr><w:pStyle w:val="Title"/><w:jc w:val="center"/><w:spacing w:after="20"/></w:pPr>${tramo(l.t, { b: 1, t: 18 })}</w:p>`;
    if (l.tipo === 'contacto') return `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="60"/></w:pPr>${tramo(l.t, { t: 10.5 })}</w:p>`;
    if (l.tipo === 'seccion') return `<w:p><w:pPr><w:pStyle w:val="Heading1"/><w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="000000"/></w:pBdr><w:spacing w:before="140" w:after="50"/></w:pPr>${tramo(l.t, { b: 1 })}</w:p>`;
    if (l.tipo === 'fila') return `<w:p><w:pPr><w:keepNext/><w:tabs><w:tab w:val="right" w:pos="10080"/></w:tabs><w:spacing w:before="${l.i ? 0 : 60}" w:after="0"/></w:pPr>${tramo(l.t, { b: !l.i, i: l.i })}${l.d ? `<w:r><w:tab/></w:r>${tramo(l.d)}` : ''}</w:p>`;
    if (l.tipo === 'punto') return `<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="10"/></w:pPr>${tramo(l.t)}</w:p>`;
    return `<w:p><w:pPr><w:spacing w:after="30"/></w:pPr>${l.k ? tramo(l.k + ': ', { b: 1 }) : ''}${tramo(l.t)}</w:p>`;
  }).join('');
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', T = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  return zip([
    ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${T}document.main+xml"/><Override PartName="/word/numbering.xml" ContentType="${T}numbering+xml"/><Override PartName="/word/styles.xml" ContentType="${T}styles+xml"/></Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${R}/officeDocument" Target="word/document.xml"/></Relationships>`],
    ['word/_rels/document.xml.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="r1" Type="${R}/numbering" Target="numbering.xml"/><Relationship Id="r2" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['word/styles.xml', `${X}<w:styles ${W}><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style></w:styles>`],
    ['word/numbering.xml', `${X}<w:numbering ${W}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="320" w:hanging="220"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
    ['word/document.xml', `${X}<w:document ${W}><w:body>${cuerpo}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="900" w:right="1080" w:bottom="900" w:left="1080" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`],
  ]);
}
