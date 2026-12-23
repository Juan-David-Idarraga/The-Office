// El traductor de ideas: ordena lo que la persona dijo y lo escribe como un prompt para el área que elija.
// Son reglas, no una IA: nada sale del navegador y siempre se ve de dónde salió cada parte.
const sin = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const May = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// --- 1. Limpiar lo hablado ---
const MULETILLAS = /(^|[\s,.;:¿¡])(?:eh+|em+|ehm+|mmm+|o sea|osea|básicamente|basicamente|digamos|como te digo|no sé si me explico|no se si me explico|si me entiendes|me entiendes|cachái|cachai|¿?verdad\?|¿?cierto\?|¿?no\?|bueno pues|bueno|pues|entonces|a ver|mira|oye|la verdad|en plan|tipo así|obviamente|prácticamente)(?=[\s,.;:?!]|$),?/gi;
export function limpiar(t) {
  let s = ` ${t} `.replace(/\s+/g, ' '); for (let i = 0; i < 3; i++) s = s.replace(MULETILLAS, '$1');
  return s.replace(/\b([\wáéíóúñ]+)( \1\b)+/gi, '$1').replace(/\s+([,.;:?!])/g, '$1').replace(/([,.;:])[,;:]+/g, '$1').replace(/^[\s,.;:]+/, '').replace(/\s+/g, ' ').trim();
}

// --- 2. Separar en ideas y decir qué es cada una ---
const CORTES = /[.!?;\n]+\s*|,?\s+(?=porque\b)|,?\s+(?=(?:y )?(?:además|ademas|también|tambien|por otro lado|por otra parte|aparte|lo otro es)\b)|,?\s+y (?=(?:que |no |quiero|necesito|me gustaría|me gustaria|debe|tiene que|puedan?|tenga|sea|muestre|permita|se vea|incluya)\b)|,\s*(?=(?:y )?(?:que |no |quiero|necesito|me gustaría|me gustaria|pero |porque |sin |debe|para que |con )\b)/i;
const ENLACE = /^(?:y |e |pero |además,? |ademas,? |también,? |tambien,? |por otro lado,? |por otra parte,? |aparte,? (?:de eso,? )?|lo otro es (?:que )?|que también |que tambien )+/i;
const DESEO = /^(?:yo )?(?:quiero|quisiera|necesito|me gustaría|me gustaria|deseo|busco|ocupo|estoy buscando|ando buscando|la idea es|mi idea es|se me ocurrió|se me ocurrio)\s+/i;
const PEDIDO = /^(?:me |nos )?(?:puedes|podrías|podrias|ayúdame a|ayudame a|haz|hazme|crea|créame|creame|diseña|diseñame|diséñame|escribe|escríbeme|escribeme|revisa|arregla|analiza|genera|explícame|explicame|investiga|compara)\b/i;
const EVITA = /^(?:que )?(?:no |sin |evita|evitar|nada de|nunca |tampoco )/i;
const CONTEXTO = /^(?:tengo |soy |somos |trabajo |tenemos |hoy |actualmente |ahora |ya |mi |mis |nuestro|nuestra|el problema|la gente|los clientes|las personas|porque |es para |va a ser para |llevo |uso |usamos |estoy )/i;
// «Quiero que revises…» se escribe como una orden directa.
const ORDEN = { revises: 'Revisa', hagas: 'Haz', crees: 'Crea', diseñes: 'Diseña', escribas: 'Escribe', arregles: 'Arregla', analices: 'Analiza', expliques: 'Explica', compares: 'Compara', busques: 'Busca', generes: 'Genera', conviertas: 'Convierte', mejores: 'Mejora', prepares: 'Prepara', investigues: 'Investiga', armes: 'Arma', corrijas: 'Corrige', traduzcas: 'Traduce', ordenes: 'Ordena', des: 'Da', audites: 'Audita' };
const directo = (s) => s.replace(/^que (me |nos )?ayudes a /i, (_, q) => (q === 'nos ' ? 'Ayúdanos a ' : 'Ayúdame a ')).replace(/^que (me |nos )?([a-zñ]+)(?= )/i, (t, q, v) => (ORDEN[v.toLowerCase()] ? ORDEN[v.toLowerCase()] : t));
export function ordenar(texto) {
  const r = { objetivo: '', contexto: [], pide: [], evita: [] }; let partes = limpiar(texto).split(CORTES).map((x) => (x ?? '').trim()).filter(Boolean);
  // Un pedazo muy corto pertenece a la frase anterior, salvo que sea una prohibición.
  partes = partes.reduce((l, p) => { if (l.length && p.split(' ').length < 3 && !EVITA.test(p) && !DESEO.test(p) && !ENLACE.test(p)) l[l.length - 1] += `, ${p}`; else l.push(p); return l; }, []);
  for (const cruda of partes) {
    const p = cruda.replace(ENLACE, '').replace(/[,;:]+$/, '').trim(); if (p.length < 3) continue;
    const no = /^(?:yo )?no (?:quiero|quisiera|me gustaría|me gustaria|necesito)\s+(.*)$/i.exec(p); if (no) { r.evita.push(May(no[1])); continue; }
    if (EVITA.test(p)) { r.evita.push(May(p.replace(/^que /i, ''))); continue; }
    if (DESEO.test(p) || PEDIDO.test(p)) { const q = directo(p.replace(DESEO, '').trim()), m = May(q); if (!r.objetivo && !/^que (?:sea|tenga|se vea|muestre|permita|incluya)\b/i.test(q)) r.objetivo = m; else r.pide.push(m); continue; }
    if (CONTEXTO.test(p)) { r.contexto.push(May(p.replace(/^porque /i, ''))); continue; }
    r.pide.push(May(p));
  }
  if (!r.objetivo) r.objetivo = r.pide.shift() ?? r.contexto.shift() ?? ''; return r;
}

// --- 3. Reconocer datos sueltos que cambian el resultado ---
const TEC = ['React Native', 'React', 'Next.js', 'Vue', 'Nuxt', 'Angular', 'Svelte', 'Astro', 'Flutter', 'Expo', 'Node', 'Express', 'NestJS', 'TypeScript', 'JavaScript', 'Python', 'Django', 'FastAPI', 'Flask', 'Java', 'Spring', 'Kotlin', 'Swift', 'C#', '.NET', 'PHP', 'Laravel', 'WordPress', 'Shopify', 'Zustand', 'Supabase', 'Firebase', 'PostgreSQL', 'MySQL', 'MongoDB', 'SQL Server', 'SQLite', 'Tailwind', 'Bootstrap', 'Docker', 'Three.js', 'Figma', 'Excel', 'Power BI', 'HTML', 'CSS'];
const ALIAS = { next: 'Next.js', nextjs: 'Next.js', postgres: 'PostgreSQL', typescript: 'TypeScript', 'node.js': 'Node', nodejs: 'Node', 'reac native': 'React Native', threejs: 'Three.js' };
const hay = (t, l) => l.filter((x) => new RegExp(`(^|[^\\w])${x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w#])`, 'i').test(t));
const ESTILO = ['minimalista', 'moderno', 'moderna', 'elegante', 'oscuro', 'oscura', 'claro', 'colorido', 'colorida', 'divertido', 'divertida', 'futurista', 'profesional', 'serio', 'seria', 'juvenil', 'cálido', 'cálida', 'sobrio', 'retro', 'vintage', 'lujoso', 'limpio', 'limpia', 'llamativo', 'llamativa', 'infantil', 'natural'];
const COLOR = ['rojo', 'azul', 'verde', 'amarillo', 'naranjo', 'naranja', 'morado', 'rosado', 'negro', 'blanco', 'dorado', 'café', 'celeste', 'turquesa', 'gris', 'beige'];
const mira = (t, l) => l.find(([, r]) => r.test(sin(t)))?.[0] ?? '';
export const DETECTA = {
  donde: (t) => mira(t, [['Teléfono y computador', /\b(web|sitio|pagina)\b.*\b(celular|telefono|movil|iphone)|\b(celular|telefono|movil|iphone)\b.*\b(web|sitio|pagina|computador|pc)\b/i], ['Teléfono', /\b(app|celular|telefono|movil|iphone|android)\b/i], ['Kiosko o tablet', /\b(kiosk?co|kiosko|quiosco|totem|tablet)\b/i], ['Panel de escritorio', /\b(dashboard|panel|escritorio|administrador)\b/i], ['Página web', /\b(web|sitio|pagina|landing)\b/i]]),
  quien: (t) => (/\b(?:para(?: que)?|dirigid[oa] a)\s+((?:mis |los |las |unos |unas |nuestros |mi |un |una )?(?:clientes?|usuarios?|niños|niñas|adultos(?: mayores)?|jóvenes|estudiantes|alumnos|profesores|dueños|vendedores|meseros|garzones|cajeros|empresas|emprendedores|vecinos|pacientes|turistas|desarrolladores|reclutadores|mamás|papás|familias|equipo|jefe|jefa)(?: (?:de|del) (?:un |una |mi |la |el |los |las )?[\wáéíóúñ]+)?)/i.exec(t)?.[1] ?? '').trim(),
  tec: (t) => { const l = new Set(hay(t, TEC)); for (const k in ALIAS) if (hay(t, [k]).length) l.add(ALIAS[k]); if (l.has('React Native')) l.delete('React'); return [...l].join(', '); },
  estilo: (t) => { const a = hay(t, ESTILO), c = hay(t, COLOR); return [a.join(', '), c.length ? `color${c.length > 1 ? 'es' : ''} ${c.join(' y ')}` : ''].filter(Boolean).join(', '); },
  revisar: (t) => mira(t, [['Seguridad', /\b(segur\w*|vulnerab\w*|hacke\w*)\b/i], ['Accesibilidad', /\baccesib\w*/i], ['Rendimiento', /\b(rendimiento|lent[oa]|rapidez|velocidad|demora)\b/i], ['Experiencia de uso', /\b(ux|usabilidad|experiencia|diseno|interfaz)\b/i], ['SEO', /\b(seo|google|posicion\w*)\b/i], ['Calidad del código', /\b(codigo|arquitectura|repositorio|refactor\w*)\b/i], ['Un proceso', /\b(proceso|procedimiento|flujo)\b/i]]),
  tarea: (t) => mira(t, [['Mejorar código que ya existe', /\b(refactor\w*|optimi[zc]\w*|mejorar? (?:el |mi )?codigo|ordenar el codigo)\b/i], ['Escribir pruebas', /\b(tests?|pruebas unitarias|testear)\b/i], ['Conectar un servicio', /\b(api|integra\w*|conect\w*|webhook)\b/i], ['Proyecto desde cero', /\b(desde cero|nuevo proyecto|proyecto nuevo|crear una app|hacer una app)\b/i]]),
  imagen: (t) => mira(t, [['Fotografía realista', /\b(foto\w*|realista)\b/i], ['Render 3D', /\b(3d|render)\b/i], ['Vector plano', /\b(vector\w*|plano|logo|icono)\b/i], ['Acuarela', /\bacuarela\b/i], ['Ilustración', /\b(ilustra\w*|dibujo|caricatura|animad\w*)\b/i]]),
  formato: (t) => mira(t, [['Horizontal 16:9', /\b(horizontal|portada|banner|fondo de pantalla|16:9)\b/i], ['Vertical 9:16', /\b(historia|reel|vertical|tiktok|9:16)\b/i], ['Vertical 4:5', /\b(4:5|post|publicacion)\b/i], ['Cuadrado 1:1', /\b(cuadrad\w*|perfil|1:1)\b/i]]),
  canal: (t) => mira(t, [['WhatsApp', /\bwhats?app\b/i], ['Instagram', /\binstagram\b/i], ['LinkedIn', /\blinkedin\b/i], ['Correo', /\b(correo|email|mail)\b/i], ['TikTok o video corto', /\b(tiktok|reel|guion)\b/i], ['Sitio web', /\b(web|sitio|pagina|landing|blog)\b/i]]),
  tono: (t) => mira(t, [['Cercano', /\b(cercan\w*|amigable|calid\w*|simple|sencill\w*)\b/i], ['Profesional', /\b(profesional|formal|seri[oa])\b/i], ['Con humor', /\b(divertid\w*|humor|gracios\w*|chistos\w*)\b/i], ['Directo', /\b(direct\w*|corto|cort[oa]s)\b/i]]),
  fuente: (t) => mira(t, [['Un Excel o CSV', /\b(excel|csv|planilla|sheets?)\b/i], ['Una base de datos', /\b(sql|base de datos|postgres\w*|mysql|supabase)\b/i], ['Datos que pego aquí', /\b(pego|adjunto|estos datos)\b/i]]),
  nivel: (t) => mira(t, [['Desde cero', /\b(desde cero|principiante|no se nada|no entiendo)\b/i], ['Intermedio', /\bintermedi\w*/i], ['Avanzado', /\bavanzad\w*/i]]),
};

// --- 4. Las áreas ---
// Cada pregunta: [clave, etiqueta, opciones o ejemplo si es libre]. "cumple" es lo que un buen resultado no puede olvidar.
export const AREAS = {
  interfaz: {
    t: 'Interfaz UX/UI', rol: 'un diseñador de producto senior, experto en UX, UI y accesibilidad',
    pregunta: [['donde', '¿Dónde se usa?', ['Teléfono', 'Página web', 'Teléfono y computador', 'Panel de escritorio', 'Kiosko o tablet']], ['quien', '¿Quién la usa?', 'Clientes de una cafetería'], ['estilo', '¿Qué estilo?', 'Moderno, cálido, verde y crema'], ['entrega', '¿Qué quieres recibir?', ['Código HTML y CSS', 'Componentes en React', 'Pantallas descritas una a una', 'Flujo y estructura, sin diseño visual', 'Tres propuestas distintas']]],
    cumple: ['Parte por la tarea principal del usuario y ordena la pantalla alrededor de ella.', 'Incluye los estados vacío, cargando, error y éxito.', 'Contraste mínimo AA, botones de al menos 44 px y uso completo con teclado.', 'Que funcione desde 360 px de ancho sin desplazamiento horizontal.', 'Textos reales en los botones y mensajes, sin relleno.', 'Una identidad propia: evita degradados morados, tarjetas idénticas y plantillas genéricas.'],
    da: ['Una frase con la idea de diseño y por qué sirve a este usuario.', 'Paleta con códigos, tipografías y espaciados.', 'El resultado pedido, completo.'],
  },
  codigo: {
    t: 'Código', rol: 'un desarrollador de software senior que escribe código simple y fácil de mantener',
    pregunta: [['tarea', '¿Qué tipo de trabajo es?', ['Función nueva', 'Proyecto desde cero', 'Mejorar código que ya existe', 'Conectar un servicio', 'Escribir pruebas']], ['tec', '¿Con qué tecnologías?', 'React, TypeScript, Supabase'], ['listo', '¿Cómo sabremos que funciona?', 'Se guarda el pedido y aparece en cocina']],
    cumple: ['Si hay código existente, léelo primero y respeta su estilo y estructura.', 'Haz el cambio más pequeño que cumpla el objetivo. No toques lo que no se pidió.', 'Maneja errores, datos vacíos y entradas inválidas.', 'No agregues dependencias sin explicar por qué hacen falta.', 'No inventes funciones ni APIs. Si no estás seguro de que algo existe, dilo.', 'Nunca escribas claves ni secretos en el código.'],
    da: ['Un plan breve, de 3 a 6 pasos.', 'El código completo, con el nombre de cada archivo.', 'Cómo ejecutarlo y cómo comprobar que funciona.', 'Lo que quedó pendiente o supusiste.'],
  },
  auditoria: {
    t: 'Auditoría', rol: 'un auditor técnico independiente, riguroso y claro al explicar',
    pregunta: [['revisar', '¿Qué se revisa?', ['Seguridad', 'Rendimiento', 'Accesibilidad', 'Experiencia de uso', 'Calidad del código', 'SEO', 'Un proceso']], ['tec', '¿Sobre qué sistema o tecnología?', 'Sitio en Next.js con Supabase'], ['para', '¿Para qué usarás el resultado?', 'Decidir qué arreglar esta semana']],
    cumple: ['Revisa sin modificar nada.', 'Cada hallazgo necesita evidencia: archivo y línea, pantalla, medición o cita.', 'Separa lo confirmado de lo que solo sospechas.', 'Ordena por impacto real en las personas o el negocio, no por cantidad.', 'Si un área está bien, dilo. No rellenes con hallazgos menores.'],
    da: ['Resumen de 5 líneas con el estado general y lo más urgente.', 'Tabla con hallazgo, gravedad, evidencia, impacto, solución y esfuerzo.', 'Los 3 arreglos que harías primero y por qué.', 'Lo que no pudiste revisar.'],
  },
  error: {
    t: 'Corregir un error', rol: 'un desarrollador senior especialista en encontrar la causa de los errores',
    pregunta: [['esperaba', '¿Qué debería pasar?', 'El total se actualiza al agregar un producto'], ['tec', '¿Con qué tecnologías?', 'React, Zustand'], ['desde', '¿Desde cuándo o en qué caso?', 'Solo en iPhone, desde ayer']],
    cumple: ['Busca la causa antes de proponer cambios. No tapes el síntoma.', 'Si necesitas el mensaje de error, un registro o un archivo, pídelo y espera.', 'Propón el arreglo más pequeño y seguro.', 'Si hay varias causas posibles, ordénalas por probabilidad y di cómo descartar cada una.'],
    da: ['La causa, explicada en simple.', 'El arreglo exacto, con el antes y el después.', 'Cómo comprobar que quedó resuelto.', 'Cómo evitar que vuelva a pasar.'],
  },
  imagen: {
    t: 'Imagen', rol: 'un director de arte que escribe instrucciones para generadores de imágenes',
    pregunta: [['imagen', '¿Qué técnica?', ['Fotografía realista', 'Ilustración', 'Render 3D', 'Vector plano', 'Acuarela']], ['formato', '¿Qué formato?', ['Cuadrado 1:1', 'Vertical 4:5', 'Vertical 9:16', 'Horizontal 16:9']], ['estilo', '¿Colores y ambiente?', 'Cálido, luz de tarde, tonos tierra']],
    cumple: ['Un solo protagonista claro, con espacio para respirar.', 'Luz, encuadre y fondo definidos.', 'Manos, rostros y objetos con proporciones naturales.', 'Sin texto dentro de la imagen, salvo que se pida.', 'Sin marcas, logos ni personajes conocidos.'], da: [],
  },
  textos: {
    t: 'Textos y marketing', rol: 'un redactor publicitario que escribe claro, concreto y sin exagerar',
    pregunta: [['canal', '¿Dónde se publica?', ['Instagram', 'WhatsApp', 'LinkedIn', 'Correo', 'Sitio web', 'TikTok o video corto']], ['quien', '¿A quién le hablas?', 'Dueños de cafeterías pequeñas'], ['tono', '¿Con qué tono?', ['Cercano', 'Profesional', 'Directo', 'Con humor']], ['accion', '¿Qué debería hacer quien lo lea?', 'Escribirme por WhatsApp']],
    cumple: ['Abre con algo que le importe a quien lee, no con quién escribe.', 'Frases cortas y palabras de todos los días.', 'No inventes cifras, testimonios ni promesas.', 'Sin frases hechas como "lleva tu negocio al siguiente nivel".', 'Una sola acción al final.'],
    da: ['Tres versiones con enfoques distintos, no la misma con sinónimos.', 'Una línea que explique cuándo usar cada una.'],
  },
  datos: {
    t: 'Datos', rol: 'un analista de datos que explica con claridad y muestra sus cálculos',
    pregunta: [['fuente', '¿Dónde están los datos?', ['Un Excel o CSV', 'Una base de datos', 'Datos que pego aquí']], ['decide', '¿Qué quieres decidir con esto?', 'Qué productos dejar de vender'], ['salida', '¿Cómo quieres verlo?', ['Resumen con conclusiones', 'Tabla', 'Gráficos', 'Consulta SQL', 'Fórmulas de Excel']]],
    cumple: ['Revisa primero si faltan datos, hay duplicados o valores raros, y dilo.', 'Muestra cómo calculaste cada cifra importante.', 'No inventes datos ni completes vacíos sin avisar.', 'Distingue una coincidencia de una causa.'],
    da: ['La respuesta en una frase.', 'Las 3 a 5 cifras que la sostienen.', 'El detalle en el formato pedido.', 'Qué dato adicional cambiaría la conclusión.'],
  },
  investigar: {
    t: 'Investigación', rol: 'un investigador que contrasta fuentes y distingue hechos de opiniones',
    pregunta: [['lugar', '¿De qué país o época?', 'Chile, último año'], ['para', '¿Para qué lo necesitas?', 'Elegir en qué plataforma vender'], ['salida', '¿Cómo quieres verlo?', ['Resumen de una página', 'Tabla comparativa', 'Pros y contras', 'Informe con detalle']]],
    cumple: ['Usa fuentes originales y recientes, con enlace y fecha.', 'Si las fuentes se contradicen, muéstralo.', 'Marca lo que no pudiste confirmar.', 'No presentes una opinión como hecho.'],
    da: ['La respuesta directa en 3 líneas.', 'El desarrollo en el formato pedido.', 'Una recomendación con sus condiciones.', 'Lista de fuentes.'],
  },
  aprender: {
    t: 'Aprender algo', rol: 'un profesor paciente que enseña con ejemplos y comprueba que se entendió',
    pregunta: [['nivel', '¿Cuánto sabes hoy?', ['Desde cero', 'Lo básico', 'Intermedio', 'Avanzado']], ['tiempo', '¿Cuánto tiempo tienes?', '30 minutos al día, dos semanas'], ['salida', '¿Cómo prefieres aprender?', ['Con ejemplos paso a paso', 'Con ejercicios', 'Con un proyecto real', 'Con un plan por días']]],
    cumple: ['Explica una idea a la vez, de lo simple a lo difícil.', 'Usa un ejemplo cotidiano antes de la definición.', 'Hazme una pregunta corta para comprobar que entendí y espera mi respuesta antes de seguir.', 'Si me equivoco, dame una pista antes de la solución.'],
    da: ['Un mapa breve de lo que veremos.', 'La primera lección.', 'Un ejercicio para practicar.'],
  },
  otra: {
    t: 'Otra área', rol: '', pregunta: [['rol', '¿Qué experto necesitas?', 'Abogado laboral, chef, arquitecto…'], ['quien', '¿Para quién es?', 'Para mi jefe'], ['salida', '¿Qué quieres recibir?', 'Una lista de pasos']],
    cumple: ['Responde a lo pedido antes de agregar otra cosa.', 'Sé concreto y usa ejemplos.', 'Si no sabes algo o no estás seguro, dilo.'], da: ['La respuesta, lista para usar.', 'Lo que supusiste para llegar a ella.'],
  },
};
const PISTAS = [['error', /\b(error|falla|bug|no funciona|se cae|no carga|se rompio|deja de)\b/], ['auditoria', /\b(audit\w*|revis\w* (?:mi|el|la|un|una|todo)|vulnerab\w*|que esta mal|evalua\w*)\b/], ['imagen', /\b(?:una?|esta|la) (?:imagen|foto\w*)\b|\b(?:ilustracion\w*|dibujo|logo|poster|afiche|render)\b/], ['interfaz', /\b(interfaz|ux|ui|pantallas?|diseno|landing|pagina|mockup|botones?|sitio)\b/], ['codigo', /\b(codigo|funcion|api|programa\w*|componente|backend|base de datos|script|app|refactor\w*|login)\b/], ['datos', /\b(datos|excel|csv|ventas|planilla|grafico|sql|reporte)\b/], ['textos', /\b(texto|copy|publicacion|post|instagram|correo|mensaje|anuncio|guion|eslogan|descripcion)\b/], ['aprender', /\b(aprender|explica\w*|estudiar|entender|clase|prueba de|examen)\b/], ['investigar', /\b(investiga\w*|compara\w*|averigua\w*|cual es mejor|opciones|tendencias)\b/]];
export function sugerir(t) { const s = sin(t.toLowerCase()); let mejor = null, max = 0; for (const [k, r] of PISTAS) { const n = (s.match(new RegExp(r.source, 'g')) ?? []).length * (k === 'error' || k === 'auditoria' ? 1.6 : 1); if (n > max) { max = n; mejor = k; } } return mejor; }

// Lo que la persona contestó manda; si no contestó, se usa lo que se pudo leer en su idea.
export function respuestas(area, idea, dadas = {}) { const r = {}; for (const [k] of AREAS[area].pregunta) r[k] = dadas[k] !== undefined ? dadas[k].trim() : (DETECTA[k]?.(idea) ?? ''); return r; }

// --- 5. Escribir el prompt ---
const NOMBRE = { donde: 'Dónde se usa', quien: 'Para quién', estilo: 'Estilo', entrega: 'Formato de entrega', tarea: 'Tipo de trabajo', tec: 'Tecnologías', listo: 'Está listo cuando', revisar: 'Qué revisar', para: 'Lo usaré para', esperaba: 'Lo que debería pasar', desde: 'Cuándo ocurre', canal: 'Dónde se publica', tono: 'Tono', accion: 'Acción que busco', fuente: 'Origen de los datos', decide: 'Decisión por tomar', salida: 'Formato', lugar: 'Alcance', nivel: 'Mi nivel', tiempo: 'Tiempo disponible' };
const punto = (s) => (/[.!?…]$/.test(s) ? s : `${s}.`), lista = (l) => l.map((x) => `- ${punto(x)}`).join('\n');
export function traducir(area, idea, dadas = {}, { corto = false, idioma = 'español', preguntar = true } = {}) {
  const A = AREAS[area], o = ordenar(idea), r = respuestas(area, idea, dadas); if (!o.objetivo) return '';
  const rol = area === 'otra' ? (r.rol ? `una persona experta en esto: ${r.rol}` : 'una persona experta en el tema') : A.rol, datos = A.pregunta.filter(([k]) => k !== 'rol' && r[k]).map(([k]) => `${NOMBRE[k]}: ${r[k]}`);
  if (area === 'imagen') {
    const evita = [...o.evita.map((x) => x.replace(/^(?:sin|no|nada de|evita)\s+/i, '')), 'texto', 'marcas de agua', 'logos', 'deformaciones'];
    const cuerpo = [punto(o.objetivo), ...o.pide.map(punto), ...(o.contexto.length ? [`Contexto: ${o.contexto.map(punto).join(' ')}`] : []), ...(r.imagen ? [`Técnica: ${r.imagen.toLowerCase()}.`] : []), ...(r.estilo ? [`Colores y ambiente: ${r.estilo}.`] : [])].join(' ');
    return `${cuerpo}${corto ? '' : ' Un solo protagonista claro, con espacio alrededor. Luz, encuadre y fondo coherentes entre sí. Proporciones naturales y detalles nítidos donde importa.'}${r.formato ? `\n\nFormato: ${r.formato}.` : ''}\n\nEvita: ${[...new Set(evita)].join(', ')}.`;
  }
  if (corto) return `Actúa como ${rol}. ${punto(o.objetivo)}${[...o.contexto, ...o.pide].length ? ` ${[...o.contexto, ...o.pide].map(punto).join(' ')}` : ''}${datos.length ? `\n\n${lista(datos)}` : ''}${o.evita.length ? `\n\nEvita:\n${lista(o.evita)}` : ''}\n\n${A.cumple[0]} Entrégame: ${A.da.map((x) => x.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase())).join('; ')}. Responde en ${idioma}.`;
  const S = [`Actúa como ${rol}.`, `## ${area === 'error' ? 'El problema' : 'Objetivo'}\n${punto(o.objetivo)}`]; if (o.contexto.length) S.push(`## Contexto\n${lista(o.contexto)}`); if (o.pide.length) S.push(`## Lo que necesito\n${lista(o.pide)}`); if (datos.length) S.push(`## Datos clave\n${lista(datos)}`); if (o.evita.length) S.push(`## Lo que no quiero\n${lista(o.evita)}`);
  S.push(`## Criterios\n${lista(A.cumple)}`, `## Entrega\n${A.da.map((x, i) => `${i + 1}. ${punto(x)}`).join('\n')}`, `${preguntar ? 'Antes de empezar, si falta un dato que cambiaría el resultado, hazme hasta 3 preguntas y espera mi respuesta. Si no falta nada, avanza.' : 'No me hagas preguntas: avanza y dime al final qué supusiste.'} Responde en ${idioma}.`); return S.join('\n\n');
}
// Para pedirle a una IA que afine lo que ya está ordenado.
export const afinar = (p) => `Eres especialista en escribir prompts. Mejora el que está entre las etiquetas para que otra IA lo entienda a la primera. Mantén mi intención, no inventes datos y marca entre [corchetes] lo que falte por completar. Quita lo que sobre. Devuélveme solo el prompt mejorado.\n\n<prompt>\n${p}\n</prompt>`;
