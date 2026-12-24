![The Office: museo y oficina en 3D](docs/readme/portada.webp)

# The Office

**Un museo de proyectos y una oficina en 3D con once robots que ayudan de verdad.**

[Entrar a The Office](https://juan-david-idarraga.github.io/The-Office/)

![Vista completa del piso: el museo adelante, el patio al centro y cuatro oficinas](docs/mapa.webp)

The Office es un sitio que se recorre caminando. Tiene dos lados:

- **Para quien visita**, es un museo. Un guía muestra los proyectos de Juan David, explica qué resuelve cada uno y termina en el contacto.
- **Para quien trabaja en él**, es una oficina. Cada robot se encarga de una tarea concreta: buscar clientes, ordenar gastos, hacer una portada o preparar una entrevista.

Funciona en computador y teléfono, sin instalar nada y sin crear una cuenta.

## Cómo se usa

1. Entra y elige un personaje.
2. En el museo, Pudú te ofrece el recorrido. También puedes caminar y tocar lo que te interese.
3. Toca **Oficinas** para pasar a la zona de trabajo.
4. Elige una oficina en la barra de abajo y toca un robot para pedirle algo.

En computador se camina con las flechas o WASD, y con **E** se usa lo que esté cerca. En el teléfono hay una palanca, o puedes tocar el piso.

![El recorrido del museo, detenido en el proyecto Burger House](docs/museo.webp)

## El equipo

| Oficina | Robot | Para qué sirve |
| --- | --- | --- |
| **Museo** | Pudú | Guía a las visitas por los proyectos |
| **Clientes** | Pancha | Busca negocios de una zona que no muestran sitio web y prepara un mensaje para cada uno |
| | Catalejo | Reúne ofertas freelance y remotas, y ayuda a postular |
| | Tasa | Calcula cuánto cobrar por un proyecto |
| **Carrera** | Birrete | Ajusta el currículum a una oferta, en formato Harvard |
| | Miss Byte | Practica entrevistas en inglés por voz y corrige en español |
| | Rama | Revisa los repositorios de GitHub y dice cuál necesita atención |
| **Estudio** | Pixel | Hace portadas, mockups y comparaciones de antes y después. Quita y pone fondos |
| | Lorenzo | Convierte una idea hablada o escrita en un prompt ordenado |
| | Lupa | Saca el texto de fotos y PDF |
| **Plata** | Chaucha | Lleva gastos, metas, suscripciones y tarjeta |

En el patio están el tablón con tareas, recordatorios y seguimiento, la pared de ideas, el archivador, el café y Wilson, el gato.

### Lorenzo, el traductor de prompts

Le cuentas una idea como te salga, hablando o escribiendo. Él separa el objetivo, el contexto, lo que pides y lo que no quieres, y lo escribe para el área que elijas: interfaz, código, auditoría, corregir un error, imagen, textos, datos, investigación, aprender algo u otra.

Al cambiar de área se ve la misma idea escrita de otra forma. El resultado se puede editar, guardar, copiar o abrir en Claude o ChatGPT.

![Lorenzo mostrando un prompt para interfaz a partir de una idea](docs/lorenzo.webp)

### Pixel, el estudio de diseño

Para quitar fondos hay tres formas: automática, tocando el objeto que quieres conservar, o borrando un fondo de un solo color. Siempre se puede retocar con pincel.

Las portadas y los mockups parten de una captura del proyecto. Hay cuatro estilos, con medidas para GitHub, portafolio, publicaciones y LinkedIn.

![Pixel preparando la portada de un repositorio](docs/pixel.webp)

### La pared de ideas

Un lienzo libre para notas, imágenes, enlaces, títulos y dibujos. Una nota puede pasar a la lista de tareas o convertirse en prompt con Lorenzo.

![La pared de ideas con notas de colores, una imagen y un trazo](docs/pared.webp)

### En el teléfono

![El patio, la oficina de Clientes y el tablón en un teléfono](docs/telefono.webp)

## Tus datos

- Tareas, clientes, cuentas, ideas y prompts se guardan **solo en tu navegador**. El sitio no tiene servidor ni base de datos.
- Por eso no se comparten entre equipos. En el archivador puedes guardar una copia y cargarla en otro.
- Quitar fondos y leer texto ocurre dentro del navegador. Las fotos no se envían a ningún lado.
- Algunas funciones consultan servicios externos cuando las usas: ofertas, mapa de negocios, GitHub y el corrector de inglés. El dictado usa el servicio del navegador, que puede recibir el audio. Si el navegador no lo trae, The Office ofrece uno propio que escucha en el equipo, sin enviar la voz.
- Las oficinas pueden pedir clave, pero es una puerta de cortesía. El código es público, así que no sirve para guardar secretos.

## Cómo está hecho

JavaScript sin frameworks ni compilación, y [three.js](https://threejs.org) para el 3D. Los robots, los muebles y los personajes son código: no hay modelos 3D descargados.

```text
index.html         la página
estilos.css        el diseño de los paneles
js/piso.js         el espacio, las rutas y la cámara
js/robots.js       los robots y los dos personajes
js/app.js          une el piso con los paneles
js/lienzo.js       la pared de ideas
js/oficios/        lo que sabe hacer cada robot
js/oido.js         el dictado por voz
modelos/, vendor/  herramientas que funcionan sin servidor
docs/              las imágenes de este documento
```

### Probarlo en tu computador

```bash
git clone https://github.com/Juan-David-Idarraga/The-Office.git
cd The-Office
python3 -m http.server 8000
```

Abre `http://localhost:8000`. Hace falta un servidor local porque el navegador no carga módulos desde un archivo suelto.

### Adaptarlo

- `js/config.js`: nombre, enlaces de contacto y clave de las oficinas.
- `js/proyectos.js`: los proyectos del museo.
- `js/perfil.js`: los datos que usan el currículum y "Quién soy".

Cada cambio en `main` actualiza el sitio.

## Límites conocidos

- Los recordatorios suenan solo con la página abierta. Para recibirlos en el teléfono, cada uno se puede llevar al calendario.
- El dictado propio se baja una vez: unos 200 MB en computador y 80 MB en teléfono.
- En teléfonos, el recorte automático usa un modelo más liviano. Si no acierta, sirve tocar el objeto.
- Lorenzo ordena con reglas, no con inteligencia artificial. Para afinar más, abre el resultado en Claude.
- El mapa de negocios usa servidores públicos que a veces no responden.

## Fuentes y créditos

- Ofertas: Get on Board, Jobicy, Remotive y We Work Remotely, siempre con enlace al aviso original.
- Negocios: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
- Herramientas: ISNet, U²-Netp y MobileSAM con ONNX Runtime para los fondos, Whisper con Transformers.js para el dictado, Tesseract para leer texto, pdf.js y jsPDF para los PDF, LanguageTool para el inglés.
- Tipografías: Bricolage Grotesque y Figtree.

The Office nació de [Villa Pega](https://github.com/Juan-David-Idarraga/villa-pega), la versión con forma de pueblo.

Hecho por [Juan David Idarraga](https://juan-david-idarraga.github.io/).
