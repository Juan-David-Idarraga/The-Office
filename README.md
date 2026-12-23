# The Office

Un museo de proyectos y unas oficinas en 3D. Las visitas recorren el museo con un guía; detrás de la puerta, diez robots ayudan con clientes, trabajo, diseño y plata.

Es la versión de oficina de [Villa Pega](https://github.com/Juan-David-Idarraga/villa-pega). Cada proyecto vive en su propio repositorio y guarda sus datos por separado.

## Qué hay

| Lugar | Quién | Qué hace |
| --- | --- | --- |
| Museo | Pudú | Guía a la visita por seis proyectos, muestra quién los hizo y termina en el contacto |
| Clientes | Pancha | Busca negocios sin sitio web por zona y prepara un mensaje para cada uno |
| | Catalejo | Reúne ofertas de trabajo freelance y remoto, y ayuda a postular |
| | Tasa | Calcula cuánto cobrar por un proyecto |
| Carrera | Birrete | Ajusta el currículum en formato Harvard a una oferta |
| | Miss Byte | Practica entrevistas en inglés por voz y corrige en español |
| | Rama | Revisa los repositorios y dice cuál necesita atención |
| Estudio | Pixel | Portadas, mockups, antes y después, quitar y poner fondos |
| | Lupa | Saca el texto de fotos y PDF |
| Plata | Chaucha | Gastos, metas, suscripciones y tarjeta |
| Patio | | Tablón con tareas, recordatorios y seguimiento, pared de ideas, café, archivador y Wilson |

## Cómo está hecho

JavaScript sin frameworks ni compilación, con [three.js](https://threejs.org) para el piso. Todo el modelado es código: no hay archivos 3D.

- `js/piso.js`: el espacio, las rutas, la cámara y la rutina de los robots.
- `js/robots.js`: los diez robots y los dos personajes.
- `js/app.js`: une el piso con los paneles.
- `js/lienzo.js`: la pared de ideas, un lienzo con notas, imágenes, enlaces y dibujo.
- `js/oficios/`: lo que sabe hacer cada robot.

Quitar fondos (U²-Netp) y leer texto (Tesseract) funcionan dentro del navegador, sin enviar las fotos a ningún servidor.

## Probarlo

```bash
python3 -m http.server 8000
```

Luego abre `http://localhost:8000`.

## Datos y privacidad

Tareas, clientes, cuentas e ideas se guardan solo en el navegador de cada persona. En el archivador se puede guardar una copia y cargarla en otro equipo.

La puerta de las oficinas puede pedir una clave. En `js/config.js` va solo su huella, nunca la clave. Es una puerta de cortesía: el código es público, así que no protege secretos. Tampoco hace falta, porque los datos nunca están en el sitio.

Los recordatorios suenan con la página abierta. Para que avise el teléfono, cada uno se puede llevar al calendario.

## Fuentes

- Ofertas: Get on Board, Jobicy, Remotive y We Work Remotely, siempre con enlace al aviso original.
- Negocios: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia ODbL.
