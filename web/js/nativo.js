// Lo que hace la app de Android por la página: entrar con Google, actualizarse, peticiones sin CORS y todo lo que
// cambia el móvil (fondo de pantalla, sonidos, iconos, letras y la pantalla de inicio de ImaginArt).
//   Android: window.ManagerApp (JavascriptInterface). En el navegador (pruebas) casi todo se simula.

const android = window.ManagerApp || null;
export const entorno = android ? 'android' : 'web';

const pendientes = new Map();
let siguiente = 1;
// La app responde llamando a window.__nativo(id, resultadoJSON)
window.__nativo = (id, json) => {
  const p = pendientes.get(String(id));
  if (!p) return;
  pendientes.delete(String(id));
  let d;
  try { d = typeof json === 'string' ? JSON.parse(json) : json; } catch { d = { error: 'Respuesta no válida de la app' }; }
  d && d.error ? p.mal(new Error(d.error)) : p.bien(d);
};

function llamar(accion, datos = {}, espera = 60_000) {
  if (!android) return Promise.reject(new Error('Solo en la app de Android'));
  const id = String(siguiente++);
  return new Promise((bien, mal) => {
    pendientes.set(id, { bien, mal });
    setTimeout(() => { if (pendientes.delete(id)) mal(new Error('La app no responde')); }, espera);
    android.llamar(JSON.stringify({ accion, id, ...datos }));
  });
}
const avisarApp = (accion, datos = {}) => { try { android?.llamar(JSON.stringify({ accion, ...datos })); } catch { /* nada */ } };

/** fetch hecho por la app (sin CORS). Devuelve { status, ok, texto, json() }. */
export async function pedir(url, { method = 'GET', headers = {}, body } = {}) {
  if (!android) {
    const r = await fetch(url, { method, headers, body });
    const texto = await r.text();
    return { status: r.status, ok: r.ok, texto, json: () => JSON.parse(texto || 'null') };
  }
  const d = await llamar('pedir', { url, method, headers, body: body ?? null }, 90_000);
  return { status: d.status, ok: d.status >= 200 && d.status < 300, texto: d.texto || '', json: () => JSON.parse(d.texto || 'null') };
}
export const pedirJson = async (url, op) => { const r = await pedir(url, op); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };

/**
 * Una imagen en pequeño (data:image/jpeg) para sacar sus colores, sin problemas de CORS. lado: el lado mayor en px.
 * En el navegador, con un canvas (solo funciona con imágenes que lo permiten).
 */
export async function miniatura(url, lado = 160) {
  if (android) return (await llamar('miniatura', { url, lado }, 60_000)).datos;
  const img = await new Promise((ok, mal) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = mal; i.src = url; });
  const k = lado / Math.max(img.naturalWidth, img.naturalHeight);
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.9);
}

export const entrarConGoogle = () => avisarApp('entrarGoogle');
export const salirDeGoogle = () => avisarApp('salirGoogle');
export const abrir = (url) => (android ? avisarApp('abrir', { url }) : window.open(url, '_blank', 'noopener'));
export const copiar = (texto) => (navigator.clipboard?.writeText(texto) ?? Promise.reject()).catch(() => avisarApp('copiar', { texto }));
export const compartir = (texto, url) => (android ? avisarApp('compartir', { texto, url }) : navigator.share?.({ text: texto, url }).catch(() => {}));
export const tema = (oscuro, color) => avisarApp('tema', { oscuro, color });
export const vibrar = () => avisarApp('vibrar');

/** Versión instalada: { version: '1.4', numero: 4, plataforma, dispositivo } */
export async function version() {
  if (!android) return { version: 'web', numero: 0, plataforma: 'web', dispositivo: '' };
  try { return await llamar('version', {}, 5000); } catch { return { version: '?', numero: 0, plataforma: 'android', dispositivo: '' }; }
}
/** Descarga e instala la versión nueva (la app avisa del progreso con window.managerActualizando). */
export const actualizar = (url, nombre) => avisarApp('actualizar', { url, nombre });

// ---------- El móvil ----------
/**
 * Marca, modelo y pantalla de este móvil: { marca, fabricante, modelo, android, sdk, capa (One UI, HyperOS…),
 * ancho, alto (px reales), densidad, materialYou, bloqueo (fondo de bloqueo aparte), inicio (paquete de la pantalla de
 * inicio), esInicio (ImaginArt es la pantalla de inicio), tiendaTemas (la app de temas de la marca, si la tiene) }.
 */
export async function movil() {
  if (!android) {
    const d = devicePixelRatio || 1;
    return { marca: 'Navegador', fabricante: '', modelo: navigator.platform || '', android: '', sdk: 0, capa: '', ancho: Math.round(screen.width * d), alto: Math.round(screen.height * d),
      densidad: d, materialYou: false, bloqueo: true, inicio: '', esInicio: false, tiendaTemas: null, simulado: true };
  }
  return llamar('movil', {}, 8000);
}

/**
 * Pone una imagen de fondo. url: https://… o local/… (fotos guardadas en el móvil). donde: 'inicio', 'bloqueo' o
 * 'ambos'. foco: { x, y } de 0 a 1, el punto que tiene que verse; zoom ≥ 1. filtro: { saturacion, brillo, contraste,
 * oscurecer, duotono: ['#rrggbb', '#rrggbb'] } (el mismo que se ve en la vista previa). Recorta a la pantalla exacta.
 */
export function ponerFondo({ url, donde = 'ambos', foco = { x: 0.5, y: 0.5 }, zoom = 1, filtro = null }) {
  if (!android) return Promise.resolve({ ok: true, simulado: true });
  return llamar('ponerFondo', { url, donde, foco, zoom, filtro }, 180_000);
}
/** Vuelve a poner el fondo que había antes de ImaginArt (si se pudo guardar) o el de fábrica. */
export const restaurarFondo = (fabrica = false, copia = '') => (android ? llamar('restaurarFondo', { fabrica, copia }, 60_000) : Promise.resolve({ ok: true }));
/** El último fondo, a la pantalla de Android para ponerlo a mano (en inicio o en bloqueo). */
export const fondoAMano = () => (android ? llamar('fondoAMano', {}, 8000) : Promise.resolve({ ok: false }));
/** «Fondo y estilo» del móvil: por los colores o por la pantalla de bloqueo (su reloj). */
export const abrirPaleta = () => (android ? llamar('abrirPaleta', {}, 8000) : Promise.resolve({ ok: false }));
export const abrirBloqueo = () => (android ? llamar('abrirBloqueo', {}, 8000) : Promise.resolve({ ok: false }));
/** Una foto de internet a `lado` px de alto, nítida (las miniaturas de algunas páginas son diminutas). */
export const vista = (url, lado = 900) => (android ? llamar('vista', { url, lado }, 60_000).then((r) => r.url) : Promise.resolve(url));
/** Guarda una copia del fondo de ahora (para poder volver a él). */
export const guardarAntes = () => (android ? llamar('guardarAntes', {}, 60_000) : Promise.resolve({ listo: true }));
/** El fondo de antes, elegido a mano. */
export const elegirAntes = (url) => (android ? llamar('elegirAntes', { url }, 60_000) : Promise.resolve({ copias: [{ id: 'c1', en: Date.now(), inicio: 'foto', bloqueo: 'igual', vista_inicio: url }] }));
/** Los fondos guardados para volver: { copias: [{ id, en, inicio: 'foto' | 'vivo', bloqueo: 'foto' | 'igual', vista_inicio, vista_bloqueo }], puedeLeer }, el último primero. */
export const estadoAntes = () => (android ? llamar('estadoAntes', {}, 30_000).catch(() => null) : Promise.resolve(null));
export const permisoFondo = () => { if (android) llamar('permisoFondo', {}, 5000).catch(() => {}); };

/** Los sonidos que hay puestos ahora ({ llamada, notificacion, alarma }: { nombre, uri }) y si hay permiso para cambiarlos. */
export const sonidos = () => (android ? llamar('sonidos', {}, 8000) : Promise.resolve({ permiso: true, llamada: { nombre: 'Predeterminado' }, notificacion: { nombre: 'Predeterminado' }, alarma: { nombre: 'Predeterminado' } }));
/** Pone un sonido (url de un audio) como tono de 'llamada', 'notificacion' o 'alarma'. Sin permiso abre los ajustes. */
export const ponerSonido = (url, tipo, nombre) => (android ? llamar('ponerSonido', { url, tipo, nombre }, 120_000) : Promise.resolve({ ok: true }));
/** Vuelve a los sonidos que había antes de ImaginArt. */
export const restaurarSonidos = () => (android ? llamar('restaurarSonidos', {}, 15_000) : Promise.resolve({ ok: true }));

/** Las apps instaladas: [{ paquete, nombre, icono (data:image/png), categoria }]. */
export const apps = () => (android ? llamar('apps', {}, 60_000).then((d) => d.apps || []) : Promise.resolve(APPS_PRUEBA));
/** Guarda los iconos del pack (paquete → data:image/png) para la pantalla de inicio de ImaginArt. */
export const guardarIconos = (pack, iconos) => (android ? llamar('guardarIconos', { pack, iconos }, 120_000) : Promise.resolve({ ok: true, n: Object.keys(iconos).length }));
/** Quita los iconos del pack: vuelven los originales. */
export const quitarIconos = () => (android ? llamar('quitarIconos', {}, 15_000) : Promise.resolve({ ok: true }));

/** Descarga una letra (TTF/OTF) al móvil para la pantalla de inicio y los widgets de ImaginArt. */
export const instalarLetra = (familia, url) => (android ? llamar('instalarLetra', { familia, url }, 120_000) : Promise.resolve({ ok: true }));
/** Abre donde la marca deja cambiar la letra del sistema (Samsung, Xiaomi, OPPO, vivo, Huawei…). */
export const abrirLetrasSistema = () => (android ? llamar('abrirLetrasSistema', {}, 8000) : Promise.resolve({ ok: false }));
/** Abre la tienda de temas de la marca (si tiene) o «Fondo y estilo». */
export const abrirTemasMarca = () => (android ? llamar('abrirTemasMarca', {}, 8000) : Promise.resolve({ ok: false }));

/** Ajustes de la pantalla de inicio de ImaginArt (colores, letra, forma de los iconos, columnas…). */
export const ajustesInicio = (ajustes) => avisarApp('ajustesInicio', { ajustes: JSON.stringify(ajustes) });
/** Pide a Android elegir la pantalla de inicio (para usar la de ImaginArt o volver a la del móvil). */
/** Pregunta (Android) si quieres usar la pantalla de inicio de ImaginArt: { ok, ajustes: se ha abierto el ajuste para elegirla }. */
export const elegirInicio = () => (android ? llamar('elegirInicio', {}, 600_000) : Promise.resolve({ ok: false }));
/** Vuelve, de un toque, a la pantalla de inicio que trae el móvil (lo del escritorio de ImaginArt se guarda). */
export const volverInicio = () => (android ? llamar('volverInicio', {}, 15_000) : Promise.resolve({ ok: true }));

/** Elige una foto del móvil: { id, url (local/…, para verla), ancho, alto, miniatura (data:) }. */
export const elegirFoto = () => (android ? llamar('elegirFoto', {}, 600_000) : elegirFotoWeb());
/** Una foto del móvil preparada para subirla: { datos (base64 WebP), tipo, ancho, alto }. */
export const fotoParaSubir = (id) => (android ? llamar('fotoParaSubir', { id }, 120_000) : Promise.resolve(fotosWeb.get(id)));
/** Guarda en el móvil una imagen de internet (para usarla sin conexión o como copia). */
export const guardarImagen = (url) => (android ? llamar('guardarImagen', { url }, 120_000) : Promise.resolve({ url }));

// ---------- Solo para probar en el navegador ----------
const fotosWeb = new Map();
function elegirFotoWeb() {
  return new Promise((ok, mal) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = () => {
      const f = i.files?.[0]; if (!f) return mal(new Error('Sin foto'));
      const lector = new FileReader();
      lector.onload = () => {
        const img = new Image();
        img.onload = () => {
          const id = `w${Date.now()}`; const url = String(lector.result);
          fotosWeb.set(id, { datos: url.split(',')[1], tipo: f.type, ancho: img.naturalWidth, alto: img.naturalHeight });
          ok({ id, url, ancho: img.naturalWidth, alto: img.naturalHeight, miniatura: url });
        };
        img.src = String(lector.result);
      };
      lector.readAsDataURL(f);
    };
    i.click();
  });
}
const APPS_PRUEBA = [
  ['com.android.chrome', 'Chrome', 'navegador'], ['com.whatsapp', 'WhatsApp', 'social'], ['com.instagram.android', 'Instagram', 'social'],
  ['com.google.android.youtube', 'YouTube', 'video'], ['com.spotify.music', 'Spotify', 'audio'], ['com.google.android.gm', 'Gmail', 'productividad'],
  ['com.android.camera', 'Cámara', 'camara'], ['com.google.android.apps.maps', 'Maps', 'mapas'], ['com.android.settings', 'Ajustes', 'ajustes'],
  ['com.google.android.dialer', 'Teléfono', 'telefono'], ['com.google.android.apps.messaging', 'Mensajes', 'mensajes'], ['com.google.android.apps.photos', 'Fotos', 'galeria'],
  ['com.google.android.deskclock', 'Reloj', 'reloj'], ['com.android.vending', 'Play Store', 'tienda'], ['org.telegram.messenger', 'Telegram', 'social'],
  ['com.netflix.mediaclient', 'Netflix', 'video'], ['com.google.android.calendar', 'Calendario', 'calendario'], ['com.google.android.calculator', 'Calculadora', 'calculadora'],
].map(([paquete, nombre, categoria]) => ({ paquete, nombre, categoria, icono: '' }));
