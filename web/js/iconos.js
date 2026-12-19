// Packs de iconos: a cada app instalada le toca un icono de una colección de Iconify (las de marcas, con su logo;
// las del sistema, el dibujo de lo que hacen: cámara, teléfono, ajustes…), dentro de una forma y con los colores del
// tema. Las que no tienen dibujo usan su propio icono, teñido del color del tema: así todas cambian, en cualquier móvil.
// Se dibujan aquí (canvas, 192 px) y se guardan en el móvil para la pantalla de inicio de ImaginArt o los accesos directos.

import { svgIcono } from './fuentes.js';

// Lo que hace cada app (por su categoría o su paquete) → el nombre del dibujo en cada colección
const DIBUJOS = {
  camara: { mdi: 'camera', ph: 'camera', tabler: 'camera', solar: 'camera', lucide: 'camera', ri: 'camera', fluent: 'camera-24' },
  telefono: { mdi: 'phone', ph: 'phone', tabler: 'phone', solar: 'phone', lucide: 'phone', ri: 'phone', fluent: 'call-24' },
  mensajes: { mdi: 'message-text', ph: 'chat-circle-text', tabler: 'message', solar: 'chat-round-dots', lucide: 'message-square', ri: 'chat-3', fluent: 'chat-24' },
  contactos: { mdi: 'account-box', ph: 'address-book', tabler: 'address-book', solar: 'users-group-rounded', lucide: 'contact', ri: 'contacts-book', fluent: 'contact-card-24' },
  ajustes: { mdi: 'cog', ph: 'gear-six', tabler: 'settings', solar: 'settings', lucide: 'settings', ri: 'settings-3', fluent: 'settings-24' },
  galeria: { mdi: 'image-multiple', ph: 'images', tabler: 'photo', solar: 'gallery', lucide: 'images', ri: 'image-2', fluent: 'image-multiple-24' },
  reloj: { mdi: 'clock-outline', ph: 'clock', tabler: 'clock', solar: 'clock-circle', lucide: 'alarm-clock', ri: 'time', fluent: 'clock-alarm-24' },
  calendario: { mdi: 'calendar', ph: 'calendar', tabler: 'calendar', solar: 'calendar', lucide: 'calendar', ri: 'calendar', fluent: 'calendar-24' },
  calculadora: { mdi: 'calculator', ph: 'calculator', tabler: 'calculator', solar: 'calculator', lucide: 'calculator', ri: 'calculator', fluent: 'calculator-24' },
  navegador: { mdi: 'web', ph: 'globe', tabler: 'world', solar: 'global', lucide: 'globe', ri: 'global', fluent: 'globe-24' },
  correo: { mdi: 'email', ph: 'envelope-simple', tabler: 'mail', solar: 'letter', lucide: 'mail', ri: 'mail', fluent: 'mail-24' },
  mapas: { mdi: 'map-marker', ph: 'map-pin', tabler: 'map-pin', solar: 'map-point', lucide: 'map-pin', ri: 'map-pin', fluent: 'location-24' },
  musica: { mdi: 'music', ph: 'music-notes', tabler: 'music', solar: 'music-note', lucide: 'music', ri: 'music-2', fluent: 'music-note-2-24' },
  audio: { mdi: 'headphones', ph: 'headphones', tabler: 'headphones', solar: 'headphones-round', lucide: 'headphones', ri: 'headphone', fluent: 'headphones-24' },
  video: { mdi: 'play-box', ph: 'play-circle', tabler: 'player-play', solar: 'play-circle', lucide: 'play-circle', ri: 'play-circle', fluent: 'video-24' },
  tienda: { mdi: 'shopping', ph: 'storefront', tabler: 'building-store', solar: 'shop', lucide: 'store', ri: 'store-2', fluent: 'store-microsoft-24' },
  archivos: { mdi: 'folder', ph: 'folder', tabler: 'folder', solar: 'folder', lucide: 'folder', ri: 'folder', fluent: 'folder-24' },
  notas: { mdi: 'note-text', ph: 'note', tabler: 'notes', solar: 'notes', lucide: 'notebook-pen', ri: 'sticky-note', fluent: 'note-24' },
  tiempo: { mdi: 'weather-partly-cloudy', ph: 'cloud-sun', tabler: 'cloud', solar: 'cloud-sun', lucide: 'cloud-sun', ri: 'sun-cloudy', fluent: 'weather-partly-cloudy-day-24' },
  juegos: { mdi: 'gamepad-variant', ph: 'game-controller', tabler: 'device-gamepad-2', solar: 'gamepad', lucide: 'gamepad-2', ri: 'gamepad', fluent: 'games-24' },
  social: { mdi: 'account-group', ph: 'users-three', tabler: 'users-group', solar: 'users-group-rounded', lucide: 'users', ri: 'group', fluent: 'people-community-24' },
  noticias: { mdi: 'newspaper', ph: 'newspaper', tabler: 'news', solar: 'document-text', lucide: 'newspaper', ri: 'newspaper', fluent: 'news-24' },
  banco: { mdi: 'bank', ph: 'bank', tabler: 'building-bank', solar: 'card', lucide: 'landmark', ri: 'bank', fluent: 'building-bank-24' },
  salud: { mdi: 'heart-pulse', ph: 'heartbeat', tabler: 'heartbeat', solar: 'heart-pulse', lucide: 'heart-pulse', ri: 'heart-pulse', fluent: 'heart-pulse-24' },
  productividad: { mdi: 'briefcase', ph: 'briefcase', tabler: 'briefcase', solar: 'case', lucide: 'briefcase', ri: 'briefcase', fluent: 'briefcase-24' },
  linterna: { mdi: 'flashlight', ph: 'flashlight', tabler: 'flashlight', solar: 'flashlight', lucide: 'flashlight', ri: 'flashlight', fluent: 'flashlight-24' },
  grabadora: { mdi: 'microphone', ph: 'microphone', tabler: 'microphone', solar: 'microphone', lucide: 'mic', ri: 'mic', fluent: 'mic-24' },
  radio: { mdi: 'radio', ph: 'radio', tabler: 'radio', solar: 'radio', lucide: 'radio', ri: 'radio', fluent: 'radio-button-24' },
  seguridad: { mdi: 'shield-lock', ph: 'shield-check', tabler: 'shield-lock', solar: 'shield-check', lucide: 'shield-check', ri: 'shield-keyhole', fluent: 'shield-lock-24' },
  viajes: { mdi: 'airplane', ph: 'airplane-tilt', tabler: 'plane', solar: 'airplane', lucide: 'plane', ri: 'plane', fluent: 'airplane-24' },
  comida: { mdi: 'food', ph: 'fork-knife', tabler: 'tools-kitchen-2', solar: 'chef-hat', lucide: 'utensils', ri: 'restaurant', fluent: 'food-24' },
  coche: { mdi: 'car', ph: 'car', tabler: 'car', solar: 'wheel', lucide: 'car', ri: 'car', fluent: 'vehicle-car-24' },
  imaginart: { mdi: 'palette', ph: 'palette', tabler: 'palette', solar: 'pallete-2', lucide: 'palette', ri: 'palette', fluent: 'color-24' },
};
// Los nombres que cambian entre relleno y línea en cada colección
const VARIANTE = {
  mdi: { relleno: (n) => n.replace(/-outline$/, ''), linea: (n) => (n.endsWith('-outline') ? n : `${n}-outline`) },
  ph: { relleno: (n) => `${n}-fill`, linea: (n) => n, duo: (n) => `${n}-duotone` },
  tabler: { relleno: (n) => `${n}-filled`, linea: (n) => n },
  solar: { relleno: (n) => `${n}-bold`, linea: (n) => `${n}-linear`, duo: (n) => `${n}-bold-duotone` },
  lucide: { relleno: (n) => n, linea: (n) => n },
  ri: { relleno: (n) => `${n}-fill`, linea: (n) => `${n}-line` },
  fluent: { relleno: (n) => `${n}-filled`, linea: (n) => `${n}-regular` },
};
// Marcas: paquete → su logo en Simple Icons (sale el logo de verdad, en el color del tema)
const MARCAS = {
  'com.whatsapp': 'whatsapp', 'com.whatsapp.w4b': 'whatsapp', 'com.instagram.android': 'instagram', 'com.facebook.katana': 'facebook', 'com.facebook.orca': 'messenger',
  'org.telegram.messenger': 'telegram', 'com.google.android.youtube': 'youtube', 'com.spotify.music': 'spotify', 'com.netflix.mediaclient': 'netflix',
  'com.zhiliaoapp.musically': 'tiktok', 'com.ss.android.ugc.trill': 'tiktok', 'com.twitter.android': 'x', 'com.snapchat.android': 'snapchat', 'com.pinterest': 'pinterest',
  'com.reddit.frontpage': 'reddit', 'com.linkedin.android': 'linkedin', 'com.discord': 'discord', 'tv.twitch.android.app': 'twitch', 'com.amazon.mShop.android.shopping': 'amazon',
  'com.google.android.gm': 'gmail', 'com.google.android.apps.maps': 'googlemaps', 'com.android.chrome': 'googlechrome', 'com.google.android.apps.photos': 'googlephotos',
  'com.google.android.apps.docs': 'googledrive', 'com.android.vending': 'googleplay', 'com.google.android.googlequicksearchbox': 'google', 'com.google.android.keep': 'googlekeep',
  'com.google.android.calendar': 'googlecalendar', 'com.google.android.apps.translate': 'googletranslate', 'com.google.android.apps.youtube.music': 'youtubemusic',
  'com.google.android.apps.meetings': 'googlemeet', 'com.google.android.apps.tachyon': 'googlemeet', 'com.google.android.apps.bard': 'googlegemini', 'com.openai.chatgpt': 'openai',
  'com.anthropic.claude': 'claude', 'com.microsoft.teams': 'microsoftteams', 'com.microsoft.office.outlook': 'microsoftoutlook', 'com.skype.raider': 'skype',
  'com.zoom.videomeetings': 'zoom', 'com.paypal.android.p2pmobile': 'paypal', 'com.ubercab': 'uber', 'com.airbnb.android': 'airbnb', 'com.booking': 'bookingdotcom',
  'com.duolingo': 'duolingo', 'com.shazam.android': 'shazam', 'com.soundcloud.android': 'soundcloud', 'deezer.android.app': 'deezer', 'com.amazon.avod.thirdpartyclient': 'primevideo',
  'com.disney.disneyplus': 'disneyplus', 'com.hbo.hbonow': 'hbo', 'com.valvesoftware.android.steam.community': 'steam', 'com.epicgames.fortnite': 'epicgames',
  'com.github.android': 'github', 'com.dropbox.android': 'dropbox', 'com.evernote': 'evernote', 'com.todoist': 'todoist', 'notion.id': 'notion', 'com.slack': 'slack',
  'com.wallapop': 'wallapop', 'com.aliexpress.buyer': 'aliexpress', 'com.ebay.mobile': 'ebay', 'com.shopify.mobile': 'shopify', 'com.strava': 'strava', 'com.waze': 'waze',
  'com.tinder': 'tinder', 'com.bumble.app': 'bumble', 'org.mozilla.firefox': 'firefoxbrowser', 'com.brave.browser': 'brave', 'com.opera.browser': 'opera',
  'com.microsoft.emmx': 'microsoftedge', 'com.samsung.android.app.notes': 'samsung', 'com.sec.android.app.sbrowser': 'samsung', 'com.vinted': 'vinted', 'com.glovo': 'glovo',
  'com.revolut.revolut': 'revolut', 'com.google.android.apps.walletnfcrel': 'googlewallet', 'com.signal.android': 'signal', 'org.thoughtcrime.securesms': 'signal',
  'com.google.android.apps.nbu.paisa.user': 'googlepay', 'com.mercadolibre': 'mercadopago', 'com.kakao.talk': 'kakaotalk', 'jp.naver.line.android': 'line', 'com.viber.voip': 'viber',
  'com.tencent.mm': 'wechat', 'com.threads.android': 'threads', 'com.instagram.barcelona': 'threads', 'com.bereal.ft': 'bereal', 'com.imdb.mobile': 'imdb', 'com.crunchyroll.crunchyroid': 'crunchyroll',
};
// Paquetes del sistema y de las marcas (Samsung, Xiaomi, OPPO, Huawei…) → lo que hacen, cuando Android no lo dice
const POR_PAQUETE = [
  [/camera|camara|cam$/i, 'camara'], [/dialer|phone|contacts.*dial|incallui|telecom/i, 'telefono'], [/messag|mms|sms/i, 'mensajes'], [/contacts|people/i, 'contactos'],
  [/settings|setting$/i, 'ajustes'], [/gallery|photos|album/i, 'galeria'], [/clock|alarm/i, 'reloj'], [/calendar/i, 'calendario'], [/calculator|calc/i, 'calculadora'],
  [/browser|chrome|sbrowser|internet/i, 'navegador'], [/mail|email/i, 'correo'], [/maps|navigation/i, 'mapas'], [/music|player\.music/i, 'musica'], [/video|tv|movies/i, 'video'],
  [/store|market|vending|appgallery|themestore/i, 'tienda'], [/files|filemanager|documentsui|myfiles/i, 'archivos'], [/notes|memo|keep/i, 'notas'], [/weather/i, 'tiempo'],
  [/game/i, 'juegos'], [/health|fit/i, 'salud'], [/torch|flashlight/i, 'linterna'], [/recorder|soundrecorder/i, 'grabadora'], [/fmradio|radio/i, 'radio'],
  [/security|securitycenter|antivirus|smartmanager|lool/i, 'seguridad'], [/bank|bbva|santander|caixa|ing\.|sabadell|wallet|pay/i, 'banco'], [/news/i, 'noticias'],
  [/imaginart/i, 'imaginart'], [/car|auto/i, 'coche'], [/travel|flight|renfe|booking/i, 'viajes'], [/food|eats|glovo|justeat|deliveroo/i, 'comida'],
];
/** De Android: la categoría de la app (ApplicationInfo.category). */
const POR_CATEGORIA = { juego: 'juegos', audio: 'audio', video: 'video', imagen: 'galeria', social: 'social', noticias: 'noticias', mapas: 'mapas', productividad: 'productividad',
  accesibilidad: 'ajustes' };

/** El dibujo de una app en una colección ('mdi:camera'…) o null si no tiene (entonces, su icono teñido). */
export function dibujoDe(app, coleccion, estilo = 'relleno') {
  if (coleccion === 'simple-icons' || coleccion === 'marcas') {
    const m = MARCAS[app.paquete]; return m ? `simple-icons:${m}` : null;
  }
  const marca = MARCAS[app.paquete];
  if (marca && coleccion !== 'sin-marcas') return `simple-icons:${marca}`;
  const que = app.categoria && DIBUJOS[app.categoria] ? app.categoria : (POR_PAQUETE.find(([re]) => re.test(app.paquete))?.[1] || POR_CATEGORIA[app.categoria]);
  const n = que && DIBUJOS[que]?.[coleccion];
  if (!n) return null;
  const v = VARIANTE[coleccion]?.[estilo === 'linea' || estilo === 'neon' ? 'linea' : estilo === 'duo' ? 'duo' : 'relleno'] || ((x) => x);
  return `${coleccion}:${v(n)}`;
}

// ---------- Formas ----------
export const FORMAS = [
  ['circulo', 'Círculo'], ['squircle', 'Squircle'], ['redondeado', 'Cuadrado redondeado'], ['gota', 'Gota'], ['hexagono', 'Hexágono'], ['hoja', 'Hoja'], ['flor', 'Flor'], ['ninguna', 'Sin fondo'],
];
function trazarForma(x, forma, t) {
  const p = new Path2D(); const r = t / 2;
  switch (forma) {
    case 'squircle': { // superelipse
      for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2; const c = Math.cos(a), s = Math.sin(a);
        const px = r + r * Math.sign(c) * Math.abs(c) ** 0.5; const py = r + r * Math.sign(s) * Math.abs(s) ** 0.5; i ? p.lineTo(px, py) : p.moveTo(px, py); }
      p.closePath(); break;
    }
    case 'redondeado': p.roundRect(0, 0, t, t, t * 0.22); break;
    case 'gota': p.moveTo(r, 0); p.lineTo(t, 0); p.lineTo(t, r); p.arc(r, r, r, 0, Math.PI * 1.5); p.closePath(); break;
    case 'hexagono': for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; i ? p.lineTo(r + r * Math.cos(a), r + r * Math.sin(a)) : p.moveTo(r + r * Math.cos(a), r + r * Math.sin(a)); } p.closePath(); break;
    case 'hoja': p.moveTo(0, t); p.lineTo(0, r); p.arc(r, r, r, Math.PI, Math.PI * 1.5); p.lineTo(t, 0); p.lineTo(t, r); p.arc(r, r, r, 0, Math.PI / 2); p.closePath(); break;
    case 'flor': for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2; const rr = r * (0.9 + 0.1 * Math.cos(a * 8)); i ? p.lineTo(r + rr * Math.cos(a), r + rr * Math.sin(a)) : p.moveTo(r + rr * Math.cos(a), r + rr * Math.sin(a)); } p.closePath(); break;
    case 'ninguna': break;
    default: p.arc(r, r, r, 0, Math.PI * 2);
  }
  return p;
}

const cargarImagen = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('imagen')); i.src = src; });
const svgADataUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const cacheSvg = new Map();
async function svg(icono, color) {
  const k = `${icono}|${color}`;
  if (!cacheSvg.has(k)) cacheSvg.set(k, svgIcono(icono, color).catch(() => null));
  return cacheSvg.get(k);
}

/**
 * Los estilos de un pack: 'relleno' (forma de color con el dibujo encima), 'linea' (forma clara con borde y dibujo de
 * color), 'cristal' (translúcido sobre el fondo), 'neon' (oscuro con dibujo que brilla), 'tintado' (el icono de la app
 * en el color del tema) y 'original' (el icono de la app, solo cambia la forma).
 */
export const ESTILOS = [['relleno', 'Relleno'], ['linea', 'Línea'], ['cristal', 'Cristal'], ['neon', 'Neón'], ['duo', 'Dos tonos'], ['tintado', 'Teñido'], ['original', 'Original con forma']];

/** Dibuja el icono de una app con un pack. Devuelve data:image/png (192 px). */
export async function dibujar(app, pack, colores, t = 192) {
  const c = document.createElement('canvas'); c.width = t; c.height = t;
  const x = c.getContext('2d');
  const forma = trazarForma(x, pack.forma || 'circulo', t);
  const estilo = pack.estilo || 'relleno';
  const prim = colores.primario, sec = colores.secundario || colores.primario, acento = colores.acento || prim;
  // Fondo de la forma
  if ((pack.forma || 'circulo') !== 'ninguna') {
    if (estilo === 'relleno' || estilo === 'duo') { const g = x.createLinearGradient(0, 0, t, t); g.addColorStop(0, prim); g.addColorStop(1, sec); x.fillStyle = g; }
    else if (estilo === 'neon') x.fillStyle = '#05050A';
    else if (estilo === 'cristal') x.fillStyle = colores.modo === 'claro' ? 'rgba(255,255,255,.72)' : 'rgba(255,255,255,.16)';
    else x.fillStyle = colores.superficie || '#222';
    x.fill(forma);
    if (estilo === 'linea' || estilo === 'cristal') { x.save(); x.clip(forma); x.lineWidth = t * 0.07; x.strokeStyle = estilo === 'linea' ? prim : 'rgba(255,255,255,.45)'; x.stroke(forma); x.restore(); }
  }
  const colorDibujo = estilo === 'relleno' || estilo === 'duo' ? (colores.sobrePrimario || '#fff') : estilo === 'neon' ? acento : estilo === 'cristal' ? colores.texto : prim;
  const dibujo = ['tintado', 'original'].includes(estilo) ? null : dibujoDe(app, pack.coleccion || 'ph', estilo);
  const m = t * (pack.margen ?? 0.24);
  x.save(); if ((pack.forma || 'circulo') !== 'ninguna') x.clip(forma);
  let hecho = false;
  if (dibujo) {
    const s = await svg(dibujo, colorDibujo);
    if (s) {
      try {
        const img = await cargarImagen(svgADataUrl(s));
        if (estilo === 'neon') { x.shadowColor = acento; x.shadowBlur = t * 0.12; }
        x.drawImage(img, m, m, t - 2 * m, t - 2 * m);
        if (estilo === 'neon') x.drawImage(img, m, m, t - 2 * m, t - 2 * m);
        hecho = true;
      } catch { /* sin dibujo: el icono de la app */ }
    }
  }
  if (!hecho && app.icono) {
    const img = await cargarImagen(app.icono).catch(() => null);
    if (img) {
      if (estilo === 'original') { x.drawImage(img, 0, 0, t, t); }
      else {
        // El icono de la app como silueta del color del dibujo: se dibuja y se pinta encima solo donde hay icono
        const k = document.createElement('canvas'); k.width = t; k.height = t; const kx = k.getContext('2d');
        const mm = m * 0.75; kx.drawImage(img, mm, mm, t - 2 * mm, t - 2 * mm);
        // Silueta suave: el brillo del original da la intensidad (así se ven los detalles del logo)
        const d = kx.getImageData(0, 0, t, t); const [R, G, B] = hex(colorDibujo);
        for (let i = 0; i < d.data.length; i += 4) {
          const l = (0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2]) / 255;
          const a = d.data[i + 3] / 255;
          const fuerza = (estilo === 'relleno' || estilo === 'duo' ? 0.55 + 0.45 * l : 0.45 + 0.55 * (1 - Math.abs(l - 0.5) * 2) ** 0.5);
          d.data[i] = R; d.data[i + 1] = G; d.data[i + 2] = B; d.data[i + 3] = Math.round(255 * a * Math.min(1, fuerza));
        }
        kx.putImageData(d, 0, 0);
        if (estilo === 'neon') { x.shadowColor = acento; x.shadowBlur = t * 0.1; }
        x.drawImage(k, 0, 0);
      }
    } else {
      x.fillStyle = colorDibujo; x.font = `700 ${t * 0.42}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText((app.nombre || '?')[0].toUpperCase(), t / 2, t / 2 + t * 0.02);
    }
  }
  x.restore();
  return c.toDataURL('image/png');
}
const hex = (h) => { const n = parseInt(String(h).replace('#', '').slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** Los packs que se ofrecen para instalar (además de los que se sacan de cada tema). colores: null = los del tema aplicado. */
export const PACKS = [
  { id: 'ph-relleno', nombre: 'Phosphor relleno', coleccion: 'ph', estilo: 'relleno', forma: 'squircle', desc: 'Redondos y alegres, con degradado' },
  { id: 'ph-cristal', nombre: 'Cristal', coleccion: 'ph', estilo: 'cristal', forma: 'redondeado', desc: 'Translúcidos: dejan ver el fondo' },
  { id: 'solar-duo', nombre: 'Solar dos tonos', coleccion: 'solar', estilo: 'duo', forma: 'circulo', desc: 'Iconos de dos tonos, muy modernos' },
  { id: 'mdi-linea', nombre: 'Material línea', coleccion: 'mdi', estilo: 'linea', forma: 'circulo', desc: 'El estilo de Android, en línea fina' },
  { id: 'tabler-neon', nombre: 'Neón', coleccion: 'tabler', estilo: 'neon', forma: 'redondeado', desc: 'Oscuros con el dibujo brillando', colores: { modo: 'oscuro', primario: '#00E5FF', secundario: '#FF00E5', acento: '#00E5FF', superficie: '#05050A', texto: '#FFFFFF', sobrePrimario: '#000' } },
  { id: 'lucide-minimal', nombre: 'Minimal', coleccion: 'lucide', estilo: 'linea', forma: 'ninguna', desc: 'Solo el dibujo, sin fondo' },
  { id: 'ri-hexagono', nombre: 'Hexágonos', coleccion: 'ri', estilo: 'relleno', forma: 'hexagono', desc: 'Panal de abeja, rellenos' },
  { id: 'fluent-hoja', nombre: 'Hojas', coleccion: 'fluent', estilo: 'relleno', forma: 'hoja', desc: 'Iconos de Fluent en forma de hoja' },
  { id: 'flor-pastel', nombre: 'Flor pastel', coleccion: 'ph', estilo: 'relleno', forma: 'flor', desc: 'Suaves, en forma de flor', colores: { modo: 'claro', primario: '#F8BBD0', secundario: '#B3E5FC', acento: '#FFE082', superficie: '#FFFFFF', texto: '#3A2E39', sobrePrimario: '#5A3D55' } },
  { id: 'oro-negro', nombre: 'Oro y negro', coleccion: 'solar', estilo: 'linea', forma: 'circulo', desc: 'Elegantes, dorados sobre negro', colores: { modo: 'oscuro', primario: '#D4AF37', secundario: '#8C6D1F', acento: '#F5D76E', superficie: '#0B0B0B', texto: '#F5E7B2', sobrePrimario: '#111' } },
  { id: 'tintados', nombre: 'Los tuyos, teñidos', coleccion: 'ph', estilo: 'tintado', forma: 'squircle', desc: 'Cada app con su icono, en el color del tema' },
  { id: 'formas', nombre: 'Originales con forma', coleccion: 'ph', estilo: 'original', forma: 'circulo', desc: 'Los iconos de siempre, todos con la misma forma' },
];
