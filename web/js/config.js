// ImaginArt usa el proyecto de Firebase de Manager Dev (tus temas, la galería de todos y las invitaciones).
// No son secretos: lo que protege los datos son las reglas de firestore.rules (repositorio Manager-Dev).
export const FIREBASE = {
  apiKey: 'AIzaSyAiQyZmm4MEOb2Qdl0ByuNjWWxWxF9aVEY',
  projectId: 'manager-dev-277a7',
  authDomain: 'manager-dev-277a7.firebaseapp.com',
};
export const APP = 'imaginart';
export const NOMBRE = 'ImaginArt';
export const REPO = 'ImaginArt';
export const DUENO = 'guillermorc-gain';
/** Ven las versiones en pruebas antes que nadie. */
export const TESTERS = ['guillermo.rc82@gmail.com', 'g.rioscorrea@gmail.com'];
// El servicio de Manager Dev (Vercel): versiones, descargas y guardar en la nube las fotos de los temas que se comparten
export const SERVICIO = 'https://manager-dev-actualizaciones.vercel.app';
// Las fotos que sube la gente para sus temas: en la rama «galeria» de este repositorio (público), servidas por GitHub
export const GALERIA_FOTOS = `https://raw.githubusercontent.com/${DUENO}/${REPO}/galeria/`;
