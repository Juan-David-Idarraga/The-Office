// Datos públicos de la oficina. Todo lo que está aquí lo puede leer cualquiera: no pongas claves secretas.
export const CONFIG = {
  dueno: 'Juan David',
  correo: 'tecnologyofjota@gmail.com',
  whatsapp: '56974464827',
  portafolio: 'https://juan-david-idarraga.github.io/',
  github: 'https://github.com/Juan-David-Idarraga',
  linkedin: 'https://www.linkedin.com/in/juan-david-idarraga-11088b387/',
  // Dirección de un formulario (Formspree u otro que acepte JSON). Si queda vacía, los mensajes salen por WhatsApp o correo.
  formulario: '',
  // Huella de la clave que abre las oficinas. Se crea en el archivador, en "Proteger mi puerta". No es la clave: es un resumen que no se puede revertir.
  // Mientras esté vacía, cualquiera puede pasar, pero solo verá una oficina en blanco: los datos viven en el navegador de cada persona.
  puerta: '',
};
