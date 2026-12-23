// Dichos de Chile y de Colombia, y las conversaciones entre robots.
const hora = () => new Date().getHours();
const SIEMPRE = [
  '¡Qué rica una marraqueta con mantequilla!', '¡Al tiro lo hago!', 'Hágale, pues.', '¿Un tintico?', '¡Qué bacana quedó la oficina!', 'Con una arepita se piensa mejor.', '¿Cachái o te lo explico de nuevo?', 'De una, parce.', 'Pucha, se me enfrió el té.', 'Eso está más enredado que un kilo de estopa.', 'Filete, quedó filete.', 'Todo bien, todo bonito.', 'Dame un ratito y vuelvo al tiro.', 'Ya po, avancemos un poquito.', '¿Quihubo? ¿Qué más pues?', 'Una sopaipilla con pebre y quedo como nuevo.', 'Hoy provoca un pandebono calentito.', 'No hay apuro, pero tampoco pausa.', '¡Qué chévere verte por aquí!', 'Me tinca que hoy sale algo bueno.', 'El que tiene tienda, que la atienda.', 'Paso a paso se llega a Monserrate.', 'Más feliz que perro con dos colas.', '¿Y si pedimos empanadas? Las dos: la chilena y la colombiana.', 'Hay que echarle pa’ delante.', 'Estoy que me tomo un mote con huesillo.', 'Suave, que vamos bien.', 'Eso es pan comido. ¿Hay pan?', 'Una aguapanelita y se arregla el mundo.',
];
const MANANA = ['Buenos días. ¿Desayuno: arepa o marraqueta?', '¡Arriba, que el día está lindo!', 'Un cafecito colombiano y partimos.', 'Pan con palta y a la pega.', '¿Dormiste bien? Se te nota la buena cara.'];
const TARDE = ['¿Tomemos once?', 'Con este sol provoca un raspao.', 'Después de almuerzo cuesta, pero se puede.', '¿Hacemos una pausita? Cinco minutos.', 'A esta hora un cafecito cae de lujo.'];
const NOCHE = ['Ya es tarde, mijo. ¿Descansamos?', 'Mañana será otro día, y mejor.', 'Qué linda se ve la ciudad de noche.', 'Guarda tus cambios y a dormir.', 'Un tecito y a la cama.'];
const CAFE = [['Este café sabe a finca.', 'A finca y a buena compañía.'], ['¿Con azúcar?', '¿Azúcar? Eso es café, no postre.'], ['¿Pandebono o marraqueta?', 'No me hagas elegir.'], ['¿Supiste lo del jefe?', '¿Que nos cambió de oficina? ¡Una belleza!'], ['¿Cómo va la pega?', 'Ahí, dándole. ¿Y tú?'], ['Este tinto está de campeonato.', 'Y eso que lo hizo una máquina.']];
const GATO = ['Miau.', 'Prrr…', '¿Miau?', 'Mrrp.', '*te mira con autoridad*', '*se estira larguísimo*'];

// Quien llega habla primero. La clave es «llega>recibe».
const DIALOGOS = {
  'pancha>tasa': [['Tengo un café interesado. ¿Cuánto le digo?', 'Dime qué necesita y te doy un rango.'], ['¿Le hago un descuentito al caserito?', 'Quita algo del alcance, no del precio.']],
  'tasa>pancha': [['¿Cómo te fue con la última propuesta?', 'La están pensando. Toca escribirles esta semana.']],
  'pancha>pixel': [['Necesito un antes y después para mañana.', 'Tráeme la foto de la carta y sale.']],
  'pixel>pancha': [['Terminé una propuesta. ¿A quién se la mostramos?', 'A la panadería de la esquina. Les va a encantar.']],
  'catalejo>birrete': [['Vi una oferta que pide React. ¿Tenemos?', 'Tenemos, y con proyecto para demostrarlo.']],
  'birrete>catalejo': [['¿Algo nuevo en el horizonte?', 'Dos ofertas. Una sirve, la otra pide diez años.']],
  'catalejo>byte': [['Esta oferta es en inglés.', 'Perfect. Practiquemos la presentación.']],
  'catalejo>tasa': [['Pagan por hora. ¿Conviene?', 'Suma impuestos y horas muertas antes de decir que sí.']],
  'byte>birrete': [['Can you say it in one line?', 'Un buen verbo y un número. Listo.']],
  'birrete>byte': [['¿Cómo se dice «trabajo en equipo»?', 'Teamwork. But show it, don’t just say it.']],
  'rama>pixel': [['Mis repositorios andan sin portada.', 'Pásamelos. Les hago una a cada uno.']],
  'pixel>rama': [['¿Qué proyecto visto de gala hoy?', 'El que nadie ha regado este mes.']],
  'rama>lupa': [['¿Me lees este README?', 'Se entiende. Falta decir cómo se instala.']],
  'lupa>chaucha': [['Leí una boleta. ¿La anoto?', 'Anótala ya, que después se olvida.']],
  'chaucha>lupa': [['¿Dónde quedó la boleta del súper?', 'Aquí. Sin mis lentes la habría botado.']],
  'chaucha>tasa': [['¿Entra algo este mes?', 'Si cobramos lo que vale, sí.']],
  'tasa>chaucha': [['Guarda un poco para los impuestos.', 'Ya tiene su frasquito.']],
  'lorenzo>pixel': [['¿Portada seria o portada con chispa?', 'Dame las dos y elegimos.'], ['Me dijeron «algo bonito, tú sabes».', 'Clásico. ¿Le preguntaste para quién?']],
  'pixel>lorenzo': [['¿Cómo le explico este estilo a una IA?', 'Dilo como quieras. Yo lo ordeno.']],
  'lorenzo>lupa': [['Yo hablo, tú lees. Buen equipo.', 'Y nadie se come una tilde.']],
  'lupa>lorenzo': [['Saqué el texto de esta foto. ¿Sirve?', 'De lujo. Ya tiene cara de prompt.']],
  'lorenzo>byte': [['¿«Al tiro» cómo se dice?', 'Right away. Pero pierde la gracia.']],
  'rama>lorenzo': [['Necesito pedir una revisión de código.', 'Con evidencia y sin rodeos. Sale.']],
  'lorenzo>rama': [['¿Qué le pedimos hoy al código?', 'Que falle menos y se explique más.']],
  'lupa>pixel': [['La foto venía torcida, igual la leí.', 'Yo la enderezo y queda de portada.']],
};
const SUELTOS = [['¿Me prestas un lápiz?', 'Te presto dos.'], ['¿Vamos por un café?', 'Dame cinco y vamos.'], ['Te traje un pandebono.', '¡Uy, qué detalle!'], ['¿En qué andas?', 'En lo mío, pero feliz de que pases.'], ['¿Viste a Wilson?', 'Durmiendo donde no debe.'], ['¿Te ayudo en algo?', 'Sí, sostén esta idea un ratito.']];

let ultima = null;
const saca = (l) => { let x; do x = l[Math.floor(Math.random() * l.length)]; while (x === ultima && l.length > 1); ultima = x; return x; };
export const dicho = () => { const n = hora(); return Math.random() < 0.3 ? saca(n < 12 && n > 4 ? MANANA : n < 20 && n >= 12 ? TARDE : NOCHE) : saca(SIEMPRE); };
export const deCafe = () => saca(CAFE);
export const maullido = () => saca(GATO);
export const dialogo = (llega, recibe) => saca(DIALOGOS[`${llega}>${recibe}`] ?? SUELTOS);
