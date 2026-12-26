// Packs de iconos: a cada app instalada le toca un icono de una colección de Iconify (las de marcas, con su logo;
// las del sistema, el dibujo de lo que hacen: cámara, teléfono, ajustes…), dentro de una forma y con los colores del
// tema. Las que no tienen dibujo usan su silueta (la de los iconos temáticos de Android) o su propio icono en los tonos
// del tema: así todas cambian, en cualquier móvil. Los dibujos y los logos van dentro de la app (iconos.json).
// Se dibujan aquí (canvas, 192 px) y se guardan en el móvil para la pantalla de inicio de ImaginArt o los accesos directos.

import { svgIcono } from './fuentes.js';
import { hexALch, lch } from './color.js';
import { motivo, dibujosDeMotivos, MOTIVOS, NOMBRES } from './motivos.js';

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
  linterna: { mdi: 'flashlight', ph: 'flashlight', tabler: 'bulb', solar: 'flashlight', lucide: 'flashlight', ri: 'flashlight', fluent: 'flashlight-24' },
  grabadora: { mdi: 'microphone', ph: 'microphone', tabler: 'microphone', solar: 'microphone', lucide: 'mic', ri: 'mic', fluent: 'mic-24' },
  radio: { mdi: 'radio', ph: 'radio', tabler: 'radio', solar: 'radio', lucide: 'radio', ri: 'radio', fluent: 'radio-button-24' },
  seguridad: { mdi: 'shield-lock', ph: 'shield-check', tabler: 'shield-lock', solar: 'shield-check', lucide: 'shield-check', ri: 'shield-keyhole', fluent: 'shield-lock-24' },
  viajes: { mdi: 'airplane', ph: 'airplane-tilt', tabler: 'plane', solar: 'airplane', lucide: 'plane', ri: 'plane', fluent: 'airplane-24' },
  comida: { mdi: 'food', ph: 'fork-knife', tabler: 'tools-kitchen-2', solar: 'chef-hat', lucide: 'utensils', ri: 'restaurant', fluent: 'food-24' },
  coche: { mdi: 'car', ph: 'car', tabler: 'car', solar: 'wheel', lucide: 'car', ri: 'car', fluent: 'vehicle-car-24' },
  imaginart: { mdi: 'palette', ph: 'palette', tabler: 'palette', solar: 'pallete-2', lucide: 'palette', ri: 'palette', fluent: 'color-24' },
  compras: { mdi: 'cart', ph: 'shopping-cart', tabler: 'shopping-cart', solar: 'cart-large-2', lucide: 'shopping-cart', ri: 'shopping-cart', fluent: 'cart-24' },
  bolsa: { mdi: 'shopping', ph: 'bag', tabler: 'shopping-bag', solar: 'bag-3', lucide: 'shopping-bag', ri: 'shopping-bag', fluent: 'shopping-bag-24' },
  impresora: { mdi: 'printer', ph: 'printer', tabler: 'printer', solar: 'printer', lucide: 'printer', ri: 'printer', fluent: 'print-24' },
  casa: { mdi: 'home', ph: 'house', tabler: 'home', solar: 'home-2', lucide: 'house', ri: 'home-4', fluent: 'home-24' },
  clima: { mdi: 'thermometer', ph: 'thermometer', tabler: 'temperature', solar: 'temperature', lucide: 'thermometer', ri: 'temp-hot', fluent: 'temperature-24' },
  mando: { mdi: 'remote-tv', ph: 'television-simple', tabler: 'device-remote', solar: 'tv', lucide: 'tv', ri: 'remote-control-2', fluent: 'tv-24' },
  ia: { mdi: 'creation', ph: 'sparkle', tabler: 'sparkles', solar: 'magic-stick-3', lucide: 'sparkles', ri: 'sparkling', fluent: 'sparkle-24' },
  clave: { mdi: 'key', ph: 'key', tabler: 'key', solar: 'key', lucide: 'key-round', ri: 'key-2', fluent: 'key-24' },
  deporte: { mdi: 'dumbbell', ph: 'barbell', tabler: 'barbell', solar: 'dumbbell-large', lucide: 'dumbbell', ri: 'run', fluent: 'dumbbell-24' },
  libros: { mdi: 'book-open', ph: 'book-open', tabler: 'book', solar: 'book', lucide: 'book-open', ri: 'book-open', fluent: 'book-open-24' },
  documento: { mdi: 'file-document', ph: 'file-text', tabler: 'file-text', solar: 'document-text', lucide: 'file-text', ri: 'file-text', fluent: 'document-24' },
  transporte: { mdi: 'bus', ph: 'bus', tabler: 'bus', solar: 'bus', lucide: 'bus', ri: 'bus', fluent: 'vehicle-bus-24' },
  gasolina: { mdi: 'gas-station', ph: 'gas-pump', tabler: 'gas-station', solar: 'gas-station', lucide: 'fuel', ri: 'gas-station', fluent: 'gas-pump-24' },
  wifi: { mdi: 'wifi', ph: 'wifi-high', tabler: 'wifi', solar: 'wi-fi-router', lucide: 'wifi', ri: 'router', fluent: 'wifi-1-24' },
  traductor: { mdi: 'translate', ph: 'translate', tabler: 'language', solar: 'translation', lucide: 'languages', ri: 'translate-2', fluent: 'translate-24' },
  educacion: { mdi: 'school', ph: 'graduation-cap', tabler: 'school', solar: 'square-academic-cap', lucide: 'graduation-cap', ri: 'graduation-cap', fluent: 'hat-graduation-24' },
  perro: { mdi: 'paw', ph: 'paw-print', tabler: 'paw', solar: 'paw', lucide: 'paw-print', ri: 'bear-smile', fluent: 'animal-paw-print-24' },
  bebe: { mdi: 'baby-face', ph: 'baby', tabler: 'mood-kid', solar: 'smile-circle', lucide: 'baby', ri: 'emotion-happy', fluent: 'emoji-24' },
  dibujo: { mdi: 'brush', ph: 'paint-brush', tabler: 'brush', solar: 'palette-round', lucide: 'brush', ri: 'brush', fluent: 'paint-brush-24' },
  bloqueo: { mdi: 'cancel', ph: 'prohibit', tabler: 'ban', solar: 'forbidden-circle', lucide: 'ban', ri: 'forbid', fluent: 'prohibited-24' },
  luz: { mdi: 'lightbulb', ph: 'lightbulb', tabler: 'bulb', solar: 'lightbulb', lucide: 'lightbulb', ri: 'lightbulb', fluent: 'lightbulb-24' },
  paquete: { mdi: 'package-variant-closed', ph: 'package', tabler: 'package', solar: 'box', lucide: 'package', ri: 'box-3', fluent: 'box-24' },
  escaner: { mdi: 'line-scan', ph: 'scan', tabler: 'scan', solar: 'scanner', lucide: 'scan-line', ri: 'qr-scan-2', fluent: 'scan-24' },
  descargas: { mdi: 'download', ph: 'download-simple', tabler: 'download', solar: 'download-minimalistic', lucide: 'download', ri: 'download-2', fluent: 'arrow-download-24' },
  regalo: { mdi: 'gift', ph: 'gift', tabler: 'gift', solar: 'gift', lucide: 'gift', ri: 'gift', fluent: 'gift-24' },
  nube: { mdi: 'cloud', ph: 'cloud', tabler: 'cloud', solar: 'cloud', lucide: 'cloud', ri: 'cloud', fluent: 'cloud-24' },
  codigo: { mdi: 'code-tags', ph: 'code', tabler: 'code', solar: 'code', lucide: 'code', ri: 'code', fluent: 'code-24' },
  estrella: { mdi: 'star', ph: 'star', tabler: 'star', solar: 'star', lucide: 'star', ri: 'star', fluent: 'star-24' },
  medico: { mdi: 'medical-bag', ph: 'first-aid-kit', tabler: 'first-aid-kit', solar: 'medical-kit', lucide: 'briefcase-medical', ri: 'first-aid-kit', fluent: 'briefcase-medical-24' },
  grafica: { mdi: 'chart-line', ph: 'chart-line-up', tabler: 'chart-line', solar: 'graph-up', lucide: 'chart-line', ri: 'line-chart', fluent: 'data-trending-24' },
  herramientas: { mdi: 'wrench', ph: 'wrench', tabler: 'tool', solar: 'sledgehammer', lucide: 'wrench', ri: 'tools', fluent: 'wrench-24' },
  dinero: { mdi: 'cash', ph: 'money', tabler: 'cash', solar: 'wallet-money', lucide: 'banknote', ri: 'money-euro-circle', fluent: 'money-24' },
  musicaVideo: { mdi: 'movie-open', ph: 'film-slate', tabler: 'movie', solar: 'clapperboard-play', lucide: 'clapperboard', ri: 'film', fluent: 'movies-and-tv-24' },
  tele: { mdi: 'television', ph: 'television', tabler: 'device-tv', solar: 'tv', lucide: 'tv', ri: 'tv-2', fluent: 'tv-24' },
  reloj2: { mdi: 'watch', ph: 'watch', tabler: 'device-watch', solar: 'smart-home', lucide: 'watch', ri: 'time', fluent: 'smartwatch-24' },
  cascos: { mdi: 'earbuds', ph: 'headphones', tabler: 'headphones', solar: 'headphones-round-sound', lucide: 'headphones', ri: 'headphone', fluent: 'headphones-24' },
  llamadaVideo: { mdi: 'video', ph: 'video-camera', tabler: 'video', solar: 'videocamera-record', lucide: 'video', ri: 'vidicon', fluent: 'video-24' },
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
  'com.whatsapp': 'whatsapp', 'com.whatsapp.w4b': 'whatsapp', 'com.instagram.android': 'instagram', 'com.facebook.katana': 'facebook',
  'com.facebook.orca': 'messenger', 'org.telegram.messenger': 'telegram', 'com.google.android.youtube': 'youtube', 'com.spotify.music': 'spotify',
  'com.netflix.mediaclient': 'netflix', 'com.zhiliaoapp.musically': 'tiktok', 'com.ss.android.ugc.trill': 'tiktok', 'com.twitter.android': 'x',
  'com.snapchat.android': 'snapchat', 'com.pinterest': 'pinterest', 'com.reddit.frontpage': 'reddit', 'com.linkedin.android': 'linkedin',
  'com.discord': 'discord', 'tv.twitch.android.app': 'twitch', 'com.amazon.mShop.android.shopping': 'amazon', 'com.google.android.gm': 'gmail',
  'com.google.android.apps.maps': 'googlemaps', 'com.android.chrome': 'googlechrome', 'com.google.android.apps.photos': 'googlephotos', 'com.google.android.apps.docs': 'googledrive',
  'com.android.vending': 'googleplay', 'com.google.android.googlequicksearchbox': 'google', 'com.google.android.keep': 'googlekeep', 'com.google.android.calendar': 'googlecalendar',
  'com.google.android.apps.translate': 'googletranslate', 'com.google.android.apps.youtube.music': 'youtubemusic', 'com.google.android.apps.meetings': 'googlemeet', 'com.google.android.apps.tachyon': 'googlemeet',
  'com.google.android.apps.bard': 'googlegemini', 'com.openai.chatgpt': 'openai', 'com.anthropic.claude': 'claude', 'com.microsoft.teams': 'microsoftteams',
  'com.microsoft.office.outlook': 'microsoftoutlook', 'com.skype.raider': 'skype', 'com.zoom.videomeetings': 'zoom', 'com.paypal.android.p2pmobile': 'paypal',
  'com.ubercab': 'uber', 'com.airbnb.android': 'airbnb', 'com.booking': 'bookingdotcom', 'com.duolingo': 'duolingo',
  'com.shazam.android': 'shazam', 'com.soundcloud.android': 'soundcloud', 'deezer.android.app': 'deezer', 'com.amazon.avod.thirdpartyclient': 'primevideo',
  'com.hbo.hbonow': 'hbo', 'com.valvesoftware.android.steam.community': 'steam', 'com.epicgames.fortnite': 'epicgames', 'com.github.android': 'github',
  'com.dropbox.android': 'dropbox', 'com.evernote': 'evernote', 'com.todoist': 'todoist', 'notion.id': 'notion',
  'com.slack': 'slack', 'com.aliexpress.buyer': 'aliexpress', 'com.ebay.mobile': 'ebay', 'com.shopify.mobile': 'shopify',
  'com.strava': 'strava', 'com.waze': 'waze', 'com.tinder': 'tinder', 'org.mozilla.firefox': 'firefoxbrowser',
  'com.brave.browser': 'brave', 'com.opera.browser': 'opera', 'com.microsoft.emmx': 'microsoftedge', 'com.vinted': 'vinted',
  'com.glovo': 'glovo', 'com.revolut.revolut': 'revolut', 'com.signal.android': 'signal', 'org.thoughtcrime.securesms': 'signal',
  'com.google.android.apps.nbu.paisa.user': 'googlepay', 'com.mercadolibre': 'mercadopago', 'com.kakao.talk': 'kakaotalk', 'jp.naver.line.android': 'line',
  'com.viber.voip': 'viber', 'com.tencent.mm': 'wechat', 'com.threads.android': 'threads', 'com.instagram.barcelona': 'threads',
  'com.bereal.ft': 'bereal', 'com.imdb.mobile': 'imdb', 'com.crunchyroll.crunchyroid': 'crunchyroll', 'com.canva.editor': 'canva',
  'com.bitwarden.x8bit': 'bitwarden', 'com.x8bit.bitwarden': 'bitwarden', 'com.sonos.acr2': 'sonos', 'com.sonos.acr': 'sonos',
  'io.homeassistant.companion.android': 'homeassistant', 'com.amazon.dee.app': 'amazonalexa', 'com.garmin.android.apps.connectmobile': 'garmin', 'com.fitbit.FitbitMobile': 'fitbit',
  'com.roblox.client': 'roblox', 'com.mojang.minecraftpe': 'minecraft', 'com.ryanair.cheapflights': 'ryanair', 'com.iberia.android': 'iberia',
  'com.tripadvisor.tripadvisor': 'tripadvisor', 'com.ubercab.eats': 'ubereats', 'com.lidl.eci.lidlplus': 'lidl', 'com.carrefour.fid.android': 'carrefour',
  'xyz.blueskyweb.app': 'bluesky', 'com.samsung.android.oneconnect': 'smartthings', 'com.microsoft.skydrive': 'microsoftonedrive', 'com.microsoft.office.word': 'microsoftword',
  'com.microsoft.office.excel': 'microsoftexcel', 'com.hp.printercontrol': 'hp', 'epson.print': 'epson', 'com.wbd.stream': 'hbomax',
  'com.philips.lighting.hue2': 'philipshue', 'org.videolan.vlc': 'vlcmediaplayer', 'com.google.android.apps.authenticator2': 'googleauthenticator', 'com.google.android.apps.chromecast.app': 'googlehome',
  'com.google.android.apps.fitness': 'googlefit', 'com.samsung.android.spay': 'samsungpay', 'com.vercel': 'vercel', 'com.teslamotors.tesla': 'tesla',
  'com.volkswagen.weconnect': 'volkswagen', 'de.volkswagen.carnet.eu.eremote': 'volkswagen', 'ai.perplexity.app.android': 'perplexity', 'ch.protonmail.android': 'protonmail',
  'com.nordvpn.android': 'nordvpn', 'com.plexapp.android': 'plex', 'com.audible.application': 'audible', 'com.ikea.kompis': 'ikea',
  'com.ingka.ikea.app': 'ikea', 'com.nike.omega': 'nike', 'de.number26.android': 'n26', 'com.stremio.one': 'stremio',
  'org.jellyfin.mobile': 'jellyfin', 'com.deepseek.chat': 'deepseek', 'com.trello': 'trello', 'com.asana.app': 'asana',
};
// Paquetes del sistema y de las marcas (Samsung, Xiaomi, OPPO, Huawei…) → lo que hacen, cuando Android no lo dice
const POR_PAQUETE = [
  [/imaginart/i, 'imaginart'], [/authenticator|\bauth\b|password|contrase|llavero|keepass|1password|clave\b|cl@ve/i, 'clave'],
  [/camera|c[áa]mara|\bcam$/i, 'camara'], [/\bdialer|\.phone$|incallui|tel[ée]fono/i, 'telefono'], [/messag|\bmms|\bsms|mensajes/i, 'mensajes'], [/contacts?\b|people\b|contactos/i, 'contactos'],
  [/chatgpt|copilot|gemini|\bai\b|\bia\b|bixby|assistant|asistente/i, 'ia'], [/calculat|calculadora/i, 'calculadora'], [/calendar/i, 'calendario'], [/deskclock|clockpackage|\bclock|alarm\b|reloj\b/i, 'reloj'],
  [/adblock|blocker|bloquea/i, 'bloqueo'], [/recorder|grabadora|voicenote/i, 'grabadora'], [/translat|traduc/i, 'traductor'], [/gallery|photos?\b|album|galer[íi]a|fotos/i, 'galeria'],
  [/browser|chrome|internet\b|navegador/i, 'navegador'], [/\bmail|email|correo/i, 'correo'], [/\bmaps?\b|navigation|mapas|\bgps\b/i, 'mapas'], [/weather|tiempo\b|aemet|meteo/i, 'tiempo'],
  [/print|impresora|brother/i, 'impresora'], [/scan|esc[áa]ner|\bqr\b/i, 'escaner'], [/\bpdf|docs?\b|documento|office|word\b|firma/i, 'documento'], [/files?\b|filemanager|documentsui|myfiles|archivos/i, 'archivos'],
  [/notes?\b|\bmemo\b|\bkeep\b|notas/i, 'notas'], [/ariston|clima|thermo|aire acond|daikin|heating|calef|netatmo|tado/i, 'clima'], [/broadlink|remote|mando\b/i, 'mando'],
  [/smart ?home|smartlife|tuya|\bhome\b|domotic|alarma|shelly|ewelink|roborock|roomba|xiaomi\.smarthome/i, 'casa'], [/\bhue\b|light|\bluz\b|bombilla/i, 'luz'], [/router|wi-?fi|fing\b|speedtest/i, 'wifi'],
  [/parcel|paquete|correos|\bseur|\bgls\b|\bmrw\b|shipment|env[íi]o/i, 'paquete'], [/supermarket|mercadona|carrefour|\bdia\b|groc|lista de la compra|buymeapie|shopping ?list|alcampo|eroski/i, 'compras'],
  [/shop|tienda|\bstore\b|vending|appgallery|themestore|samsungapps|zara|shein|temu|zalando|decathlon|leroy/i, 'bolsa'], [/insurance|seguros|mapfre|\bmutua/i, 'seguridad'],
  [/\bbank|banco|bbva|santander|caixa|\bing\b|\.ing\.|sabadell|abanca|bankinter|unicaja|kutxa|openbank|imagin\b|evo\b/i, 'banco'], [/wallet|\bpay\b|bizum|cartera/i, 'dinero'],
  [/invest|bolsa\b|broker|trading|crypto|insig/i, 'grafica'], [/salud|sergas|\bsas\b|doctor|m[ée]dico|clinic|farmac|hospital|quir[óo]n|sanitas/i, 'medico'], [/health|\bfit/i, 'salud'],
  [/gym|workout|entren|running|deporte|sport|f[úu]tbol|futbol|marca\b/i, 'deporte'], [/recipe|receta|food|eats|glovo|justeat|deliveroo|restaurant|aliment|comida|cocina/i, 'comida'],
  [/gas(oil|olin)|repsol|cepsa|galp|\bfuel/i, 'gasolina'], [/\bbus\b|metro\b|tren\b|renfe|transit|moovit|\btaxi|cabify|\bbolt\b|emt\b/i, 'transporte'], [/travel|flight|vuelo|viaje|hotel|booking|vueling|aena/i, 'viajes'],
  [/\bcars?\b|\bcoche|\bauto\b|parking|\bdgt\b|obd|e-?park/i, 'coche'], [/earbuds|\bbuds\b|headphone|auricular/i, 'cascos'], [/\bavr\b|receiver|denon|yamaha|bose|\bjbl\b|altavoz|speaker/i, 'audio'],
  [/\bwatch|wear\b|gear/i, 'reloj2'], [/music|m[úu]sica/i, 'musica'], [/fmradio|radio\b/i, 'radio'], [/\btv\b|iptv|television|movistar|orange tv|atresplayer|mitele|rtve/i, 'tele'], [/video|movies|pel[íi]cula|cine/i, 'video'],
  [/meet\b|webex|videollamada/i, 'llamadaVideo'], [/book|libro|ebook|reader|lectur|kindle/i, 'libros'], [/school|colegio|escuela|\bedu|curso|aula|universi|learn/i, 'educacion'], [/news|noticias|peri[óo]dico|diario|elpais|elmundo|\bvoz\b/i, 'noticias'],
  [/baby|beb[ée]/i, 'bebe'], [/\bpet\b|mascota|perro|\bdog/i, 'perro'], [/draw|paint|dibuj|editor|sketch/i, 'dibujo'], [/torch|flashlight|linterna/i, 'linterna'], [/download|descarga|torrent/i, 'descargas'],
  [/cloud|nube|backup/i, 'nube'], [/github|terminal|termux|\bcode\b|developer/i, 'codigo'], [/security|antivirus|smartmanager|\blool\b|\bvpn\b|device ?care|mantenimiento/i, 'seguridad'],
  [/tools?\b|herramient|goodlock|sidesync/i, 'herramientas'], [/game|juego/i, 'juegos'], [/settings?\b|ajustes/i, 'ajustes'],
];
/** De Android: la categoría de la app, solo las que dicen algo («productividad» se la ponen a cualquiera: daba maletines). */
const POR_CATEGORIA = { juego: 'juegos', audio: 'audio', video: 'video', imagen: 'galeria', social: 'social', noticias: 'noticias', mapas: 'mapas' };

// Los dibujos que van dentro de la app: { 'ph:camera-fill': [dibujo, ancho, alto] }
let incluidos = null;
const cargarIncluidos = () => (incluidos ||= fetch(new URL('../iconos.json', import.meta.url)).then((r) => r.json()).catch(() => ({})));
const LOGOS = new Set(Object.values(MARCAS));
let logosPorNombre = null;

/** Su logo: por el paquete o porque la app se llama justo así («Canva», «IKEA»). */
function marcaDeApp(app) {
  const simple = String(app.nombre || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  return MARCAS[app.paquete] || (simple.length > 2 && (logosPorNombre?.has(simple) || LOGOS.has(simple)) ? simple : null);
}
/** Lo que hace una app del sistema ('camara', 'reloj'…). */
function queHace(app) {
  const texto = `${app.paquete} ${app.nombre || ''}`.replace(/_/g, ' ');
  return DIBUJOS[app.categoria] && !['productividad', 'social', 'audio', 'video'].includes(app.categoria) ? app.categoria
    : POR_PAQUETE.find(([re]) => re.test(texto))?.[1] || POR_CATEGORIA[app.categoria];
}
const ORDEN = Object.keys(DIBUJOS);
/** El dibujo del tema que le toca a una app del sistema (siempre el mismo; las apps con logo lo conservan). */
function dibujoDelTema(app, m) {
  if (marcaDeApp(app)) return null;
  const i = ORDEN.indexOf(queHace(app));
  return i < 0 ? null : m.dibujos[i % m.dibujos.length];
}

/** El dibujo de una app en una colección ('mdi:camera'…) o null si no tiene (entonces, su propio icono en los tonos del tema). */
export function dibujoDe(app, coleccion, estilo = 'relleno') {
  const marca = marcaDeApp(app);
  if (marca && coleccion !== 'sin-marcas') return `simple-icons:${marca}`;
  if (coleccion === 'simple-icons' || coleccion === 'marcas') return null;
  const que = queHace(app);
  // Las colecciones que no tienen estos dibujos usan los de Phosphor
  const col = que && DIBUJOS[que] && !DIBUJOS[que][coleccion] ? 'ph' : coleccion;
  const n = que && DIBUJOS[que]?.[col];
  if (!n) return null;
  const v = VARIANTE[col]?.[estilo === 'linea' || estilo === 'neon' ? 'linea' : estilo === 'duo' ? 'duo' : 'relleno'] || VARIANTE[col]?.relleno || ((x) => x);
  return `${col}:${v(n)}`;
}

// ---------- Formas ----------
export const FORMAS = [
  ['circulo', 'Círculo'], ['squircle', 'Squircle'], ['redondeado', 'Cuadrado redondeado'], ['gota', 'Gota'], ['hexagono', 'Hexágono'], ['hoja', 'Hoja'], ['flor', 'Flor'], ['ninguna', 'Sin fondo'],
];
/** Las formas de los temas (salen primero las que le van al tema que se está viendo). */
export const FORMAS_TEMA = [
  ['bola', 'Bola de Navidad'], ['nevado', 'Con nieve'], ['corazon', 'Corazón'], ['estrella', 'Estrella'], ['calabaza', 'Calabaza'], ['huevo', 'Huevo'], ['escudo', 'Escudo'], ['farol', 'Farolillo'], ['ola', 'Ola'],
  ['planeta', 'Planeta'], ['trebol', 'Trébol'], ['montana', 'Montaña'], ['nota', 'Púa'], ['pixel', 'Píxel'], ['orejas', 'Con orejas'],
];
export const nombreForma = (f) => [...FORMAS, ...FORMAS_TEMA].find(([v]) => v === f)?.[1] || '';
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
    // Formas de los temas. Las que tienen adornos (la anilla de la bola, la nieve…) los pinta decorarForma
    case 'bola': p.arc(r, t * 0.55, t * 0.45, 0, Math.PI * 2); break;
    case 'nevado': p.roundRect(t * 0.03, t * 0.07, t * 0.94, t * 0.93, t * 0.24); break;
    case 'planeta': p.arc(r, r, t * 0.43, 0, Math.PI * 2); break;
    case 'corazon': p.moveTo(r, t * 0.98); p.bezierCurveTo(t * 0.1, t * 0.72, -t * 0.06, t * 0.42, t * 0.05, t * 0.22); p.bezierCurveTo(t * 0.15, t * 0.0, t * 0.42, t * 0.0, r, t * 0.2);
      p.bezierCurveTo(t * 0.58, 0, t * 0.85, 0, t * 0.95, t * 0.22); p.bezierCurveTo(t * 1.06, t * 0.42, t * 0.9, t * 0.72, r, t * 0.98); p.closePath(); break;
    case 'estrella': for (let i = 0; i <= 120; i++) { const a = -Math.PI / 2 + (i / 120) * Math.PI * 2; const rr = r * (0.84 + 0.16 * Math.cos(a * 5 + Math.PI / 2 * 5)); i ? p.lineTo(r + rr * Math.cos(a), r + rr * Math.sin(a)) : p.moveTo(r + rr * Math.cos(a), r + rr * Math.sin(a)); } p.closePath(); break;
    case 'calabaza': p.ellipse(t * 0.27, t * 0.57, t * 0.25, t * 0.38, 0, 0, Math.PI * 2); p.ellipse(t * 0.73, t * 0.57, t * 0.25, t * 0.38, 0, 0, Math.PI * 2); p.ellipse(r, t * 0.57, t * 0.31, t * 0.42, 0, 0, Math.PI * 2); break;
    case 'huevo': p.moveTo(r, 0); p.bezierCurveTo(t * 0.8, 0, t * 0.94, t * 0.36, t * 0.94, t * 0.6); p.bezierCurveTo(t * 0.94, t * 0.86, t * 0.74, t, r, t); p.bezierCurveTo(t * 0.26, t, t * 0.06, t * 0.86, t * 0.06, t * 0.6); p.bezierCurveTo(t * 0.06, t * 0.36, t * 0.2, 0, r, 0); p.closePath(); break;
    case 'escudo': p.moveTo(r, 0); p.quadraticCurveTo(t * 0.72, t * 0.1, t * 0.95, t * 0.1); p.lineTo(t * 0.95, t * 0.5); p.bezierCurveTo(t * 0.95, t * 0.8, t * 0.7, t * 0.93, r, t); p.bezierCurveTo(t * 0.3, t * 0.93, t * 0.05, t * 0.8, t * 0.05, t * 0.5); p.lineTo(t * 0.05, t * 0.1); p.quadraticCurveTo(t * 0.28, t * 0.1, r, 0); p.closePath(); break;
    case 'farol': p.ellipse(r, r, t * 0.49, t * 0.4, 0, 0, Math.PI * 2); break;
    case 'ola': p.moveTo(0, t * 0.16); p.bezierCurveTo(t * 0.18, -t * 0.06, t * 0.32, t * 0.2, r, t * 0.1); p.bezierCurveTo(t * 0.68, 0, t * 0.82, t * 0.22, t, t * 0.1); p.lineTo(t, t * 0.76); p.quadraticCurveTo(t, t, t * 0.76, t); p.lineTo(t * 0.24, t); p.quadraticCurveTo(0, t, 0, t * 0.76); p.closePath(); break;
    case 'montana': p.moveTo(0, t * 0.4); p.lineTo(t * 0.24, t * 0.12); p.lineTo(t * 0.38, t * 0.24); p.lineTo(t * 0.62, 0); p.lineTo(t, t * 0.36); p.lineTo(t, t * 0.78); p.quadraticCurveTo(t, t, t * 0.78, t); p.lineTo(t * 0.22, t); p.quadraticCurveTo(0, t, 0, t * 0.78); p.closePath(); break;
    case 'nota': p.moveTo(t * 0.2, t * 0.04); p.quadraticCurveTo(r, -t * 0.03, t * 0.8, t * 0.04); p.bezierCurveTo(t * 1.08, t * 0.12, t * 1.0, t * 0.5, t * 0.62, t * 0.94); p.quadraticCurveTo(r, t * 1.05, t * 0.38, t * 0.94); p.bezierCurveTo(0, t * 0.5, -t * 0.08, t * 0.12, t * 0.2, t * 0.04); p.closePath(); break;
    case 'trebol': for (const [a, b] of [[0.29, 0.29], [0.71, 0.29], [0.29, 0.71], [0.71, 0.71]]) { p.moveTo(t * (a + 0.29), t * b); p.arc(t * a, t * b, t * 0.29, 0, Math.PI * 2); } p.rect(t * 0.29, t * 0.29, t * 0.42, t * 0.42); break;
    case 'pixel': { const u = t / 12; p.rect(2 * u, 0, 8 * u, t); p.rect(u, u, 10 * u, 10 * u); p.rect(0, 2 * u, t, 8 * u); break; }
    case 'orejas': p.moveTo(t * 0.07, t * 0.02); p.quadraticCurveTo(t * 0.24, t * 0.04, t * 0.4, t * 0.15); p.lineTo(t * 0.6, t * 0.15); p.quadraticCurveTo(t * 0.76, t * 0.04, t * 0.93, t * 0.02); p.quadraticCurveTo(t, t * 0.2, t * 0.97, t * 0.5);
      p.bezierCurveTo(t * 1.02, t * 0.85, t * 0.75, t, r, t); p.bezierCurveTo(t * 0.25, t, -t * 0.02, t * 0.85, t * 0.03, t * 0.5); p.quadraticCurveTo(0, t * 0.2, t * 0.07, t * 0.02); p.closePath(); break;
    case 'ninguna': break;
    default: p.arc(r, r, r, 0, Math.PI * 2);
  }
  return ['calabaza', 'trebol', 'pixel'].includes(forma) ? contorno(x, p, t) : p;
}
/** El borde de una forma hecha de varias (para que el estilo «línea» no dibuje las rayas de dentro). */
function contorno(x, p, t) {
  const c = new Path2D(); const n = 240;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2; let lo = 0, hi = t * 0.8;
    for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; if (x.isPointInPath(p, t / 2 + m * Math.cos(a), t * 0.55 + m * Math.sin(a))) lo = m; else hi = m; }
    const px = t / 2 + lo * Math.cos(a), py = t * 0.55 + lo * Math.sin(a); if (i) c.lineTo(px, py); else c.moveTo(px, py);
  }
  c.closePath(); return c;
}

/** Dónde cabe el dibujo dentro de cada forma: [centro x, centro y, tamaño] en partes de la forma. */
const HUECO = { bola: [0.5, 0.56, 0.86], corazon: [0.5, 0.45, 0.88], estrella: [0.5, 0.52, 0.9], calabaza: [0.5, 0.59, 0.96], huevo: [0.5, 0.56, 0.94], farol: [0.5, 0.5, 0.92], nevado: [0.5, 0.58, 0.96], ola: [0.5, 0.56, 1], montana: [0.5, 0.6, 0.94], planeta: [0.5, 0.5, 0.88], nota: [0.5, 0.44, 0.95], orejas: [0.5, 0.57, 0.98] };
/** Lo que lleva encima cada forma de tema: la anilla de la bola, la nieve, el rabo de la calabaza… */
function decorarForma(x, forma, t, colores) {
  x.save();
  if (forma === 'bola') {
    x.fillStyle = '#E8C15A'; x.beginPath(); x.roundRect(t * 0.4, t * 0.05, t * 0.2, t * 0.1, t * 0.02); x.fill();
    x.strokeStyle = '#E8C15A'; x.lineWidth = t * 0.025; x.beginPath(); x.arc(t * 0.5, t * 0.045, t * 0.03, 0, Math.PI * 2); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(t * 0.27, t * 0.35, t * 0.05, t * 0.1, 0.7, 0, Math.PI * 2); x.fill();
  } else if (forma === 'nevado') {
    x.fillStyle = '#FFFFFF'; x.shadowColor = 'rgba(20,40,80,.35)'; x.shadowBlur = t * 0.03; x.shadowOffsetY = t * 0.012;
    x.beginPath(); x.moveTo(t * 0.02, t * 0.3); x.bezierCurveTo(-t * 0.01, t * 0.06, t * 0.12, 0, t * 0.3, t * 0.01); x.lineTo(t * 0.72, t * 0.01); x.bezierCurveTo(t * 0.9, 0, t * 1.01, t * 0.08, t * 0.98, t * 0.28);
    x.quadraticCurveTo(t * 0.94, t * 0.36, t * 0.89, t * 0.26); x.quadraticCurveTo(t * 0.84, t * 0.17, t * 0.77, t * 0.2); x.quadraticCurveTo(t * 0.7, t * 0.33, t * 0.62, t * 0.2); x.quadraticCurveTo(t * 0.54, t * 0.13, t * 0.44, t * 0.18); x.quadraticCurveTo(t * 0.36, t * 0.29, t * 0.28, t * 0.19); x.quadraticCurveTo(t * 0.2, t * 0.15, t * 0.15, t * 0.27); x.quadraticCurveTo(t * 0.08, t * 0.4, t * 0.02, t * 0.3); x.fill();
  } else if (forma === 'calabaza') {
    x.strokeStyle = 'rgba(0,0,0,.16)'; x.lineWidth = t * 0.018; x.beginPath(); x.ellipse(t * 0.5, t * 0.57, t * 0.31, t * 0.42, 0, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#3E7D32'; x.beginPath(); x.moveTo(t * 0.44, t * 0.19); x.quadraticCurveTo(t * 0.47, t * 0.08, t * 0.4, t * 0.02); x.lineTo(t * 0.52, 0); x.quadraticCurveTo(t * 0.57, t * 0.1, t * 0.57, t * 0.19); x.fill();
  } else if (forma === 'farol') {
    x.fillStyle = '#E8C15A'; for (const y of [0.05, 0.86]) { x.beginPath(); x.roundRect(t * 0.3, t * y, t * 0.4, t * 0.08, t * 0.02); x.fill(); }
    x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = t * 0.015; for (const a of [0.17, 0.34]) { x.beginPath(); x.ellipse(t * 0.5, t * 0.5, t * a, t * 0.4, 0, 0, Math.PI * 2); x.stroke(); }
  } else if (forma === 'planeta') {
    x.strokeStyle = colores.acento || '#FFFFFF'; x.lineWidth = t * 0.045; x.lineCap = 'round'; x.beginPath(); x.ellipse(t * 0.5, t * 0.5, t * 0.52, t * 0.15, -0.42, 0.12, Math.PI - 0.12); x.stroke();
  }
  x.restore();
}
/** El adorno de una esquina: un dibujo del tema o los que se pintan a mano (gorro de Papá Noel, telaraña, orejas de conejo). */
async function adornar(x, cual, t) {
  x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = t * 0.03;
  if (cual === 'gorro') {
    x.translate(t * 0.27, t * 0.2); x.rotate(-0.42); const u = t * 0.42;
    x.fillStyle = '#D9202E'; x.beginPath(); x.moveTo(-u * 0.5, u * 0.18); x.quadraticCurveTo(-u * 0.3, -u * 0.5, u * 0.12, -u * 0.52); x.quadraticCurveTo(u * 0.62, -u * 0.46, u * 0.78, u * 0.02); x.quadraticCurveTo(u * 0.55, -u * 0.18, u * 0.42, -u * 0.12); x.lineTo(u * 0.5, u * 0.18); x.closePath(); x.fill();
    x.fillStyle = '#FFFFFF'; x.beginPath(); x.roundRect(-u * 0.6, u * 0.08, u * 1.2, u * 0.26, u * 0.13); x.fill(); x.beginPath(); x.arc(u * 0.8, u * 0.06, u * 0.15, 0, Math.PI * 2); x.fill();
  } else if (cual === 'telarana') {
    x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = t * 0.012; const n = 5; const R = t * 0.46;
    for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * (Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.lineTo(R * Math.cos(a), R * Math.sin(a)); x.stroke(); }
    for (const k of [0.3, 0.55, 0.8]) { x.beginPath(); for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * (Math.PI / 2); const px = R * k * Math.cos(a), py = R * k * Math.sin(a); if (!i) x.moveTo(px, py); else { const m = ((i - 0.5) / (n - 1)) * (Math.PI / 2); x.quadraticCurveTo(R * k * 0.82 * Math.cos(m), R * k * 0.82 * Math.sin(m), px, py); } } x.stroke(); }
  } else if (cual === 'orejas') {
    for (const [px, g] of [[0.36, -0.2], [0.62, 0.2]]) { x.save(); x.translate(t * px, t * 0.17); x.rotate(g); x.fillStyle = '#FFFFFF'; x.beginPath(); x.ellipse(0, 0, t * 0.075, t * 0.17, 0, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0; x.fillStyle = '#F8A8C0'; x.beginPath(); x.ellipse(0, t * 0.02, t * 0.035, t * 0.11, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  } else {
    const img = await imagenMotivo(cual); if (['musical-note', 'paw-prints'].includes(cual)) { x.shadowColor = '#FFFFFF'; x.shadowBlur = t * 0.05; } if (img) x.drawImage(img, 0, 0, t * 0.4, t * 0.4);
  }
  x.restore();
}
const imagenesMotivo = new Map();
/** Un dibujo de los temas ('christmas-tree'…) como imagen. */
export function urlMotivo(nombre, d) { return d?.[nombre] ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 32 32">${d[nombre]}</svg>`)}` : ''; }
function imagenMotivo(nombre) {
  if (!imagenesMotivo.has(nombre)) imagenesMotivo.set(nombre, dibujosDeMotivos().then(async (d) => cargarImagen(urlMotivo(nombre, d) || svgADataUrl((await svgIcono(`fluent-emoji-flat:${nombre}`)).replace('<svg ', '<svg width="256" height="256" ').replace(/ (width|height)="1em"/g, '')))).catch(() => { imagenesMotivo.delete(nombre); return null; }));
  return imagenesMotivo.get(nombre);
}
/** La guirnalda del reloj: tres dibujos del tema en fila, en PNG (para la pantalla de inicio nativa). */
export async function guirnalda(pack) {
  const m = motivo(pack); if (!m) return '';
  const c = document.createElement('canvas'); c.width = 400; c.height = 120; const x = c.getContext('2d');
  const l = (await Promise.all(m.dibujos.slice(0, 3).map(imagenMotivo))).filter(Boolean);
  l.forEach((im, i) => x.drawImage(im, 40 + i * 110, i === 1 ? 0 : 14, 100, 100));
  return l.length ? c.toDataURL('image/png') : '';
}
export const DIBUJAR = [['tema', 'Dibujos del tema'], ['adorno', 'Con adorno'], ['normal', 'Normales']];

const cargarImagen = (src) => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('imagen')); i.src = src; });
const svgADataUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const cacheSvg = new Map();
async function svg(icono, color) {
  const d = await cargarIncluidos();
  logosPorNombre ||= new Set(Object.keys(d).filter((k) => k.startsWith('simple-icons:')).map((k) => k.slice(13)));
  if (d[icono]) { const [b, w, h] = d[icono]; return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * 8}" height="${h * 8}" viewBox="0 0 ${w} ${h}">${b.replaceAll('currentColor', color)}</svg>`; }
  const k = `${icono}|${color}`;
  // Si falla (sin conexión), no se recuerda: la próxima vez se vuelve a pedir
  if (!cacheSvg.has(k)) cacheSvg.set(k, svgIcono(icono, color).catch(() => null).then((r) => { if (!r) cacheSvg.delete(k); return r; }));
  return cacheSvg.get(k);
}
/** Los colores de los iconos: el dibujo siempre se lee bien sobre su fondo (blanco sobre color, o color oscuro sobre pastel). */
function coloresIcono(c) {
  const [, C1, h1] = hexALch(c.primario); const L1 = hexALch(c.primario)[0]; let [L2, C2, h2] = hexALch(c.secundario || c.primario);
  // De un color a su contrario (rojo y verde) el degradado pasa por el marrón: entonces, dos tonos del principal
  const dh = Math.abs(h1 - h2) % 360; if (Math.min(dh, 360 - dh) > 75 && C2 > 0.04) { L2 = Math.max(0.2, L1 - 0.16); C2 = C1; h2 = h1; }
  if (c.modo === 'claro') return { a: lch(0.93, Math.min(C1, 0.07), h1), b: lch(0.85, Math.min(C2, 0.09), h2), dibujo: lch(0.36, Math.max(0.05, Math.min(C1, 0.13)), h1) };
  return { a: lch(Math.min(L1, 0.62), C1, h1), b: lch(Math.min(L2, 0.52), C2, h2), dibujo: '#FFFFFF' };
}

/**
 * Los estilos de un pack: 'relleno' (forma de color con el dibujo encima), 'linea' (forma clara con borde y dibujo de
 * color), 'cristal' (translúcido sobre el fondo), 'neon' (oscuro con dibujo que brilla), 'tintado' (el icono de la app
 * en el color del tema) y 'original' (el icono de la app, solo cambia la forma).
 */
export const ESTILOS = [['relleno', 'Relleno'], ['linea', 'Línea'], ['cristal', 'Cristal'], ['neon', 'Neón'], ['duo', 'Dos tonos'], ['tintado', 'Teñido'], ['original', 'Original con forma']];

/** Dibuja el icono de una app con un pack. Devuelve data:image/png (192 px). */
export async function dibujar(app, pack, colores, t = 192) {
  await cargarIncluidos().then((d) => { logosPorNombre ||= new Set(Object.keys(d).filter((k) => k.startsWith('simple-icons:')).map((k) => k.slice(13))); });
  const c = document.createElement('canvas'); c.width = t; c.height = t;
  const x = c.getContext('2d');
  // Con el motivo del tema («Navidad»): las apps del sistema, un dibujo suyo; las que tienen logo, el logo con un adorno
  const m0 = pack.dibujos !== 'normal' && pack.estilo !== 'original' ? motivo(pack) : null;
  const propio = m0 && pack.dibujos !== 'adorno' ? dibujoDelTema(app, m0) : null;
  const adorno = m0 && !propio ? m0.adorno : '';
  const deTema = propio ? await imagenMotivo(propio) : null;
  if (adorno) { x.translate(t * 0.08, t * 0.08); x.scale(0.92, 0.92); } // sitio para el adorno
  const sinFondo = (pack.forma || 'circulo') === 'ninguna';
  const forma = trazarForma(x, sinFondo ? 'squircle' : pack.forma || 'circulo', t);
  const estilo = pack.estilo || 'relleno';
  const prim = colores.primario, acento = colores.acento || prim;
  const ci = coloresIcono(colores);
  const solido = estilo === 'relleno' || estilo === 'duo' || estilo === 'tintado' || estilo === 'original';
  const oscuroLinea = colores.modo === 'claro' ? '#FFFFFF' : colores.superficie || '#222222';
  // Fondo de la forma
  const fondo = () => {
    if (solido) { const g = x.createLinearGradient(0, 0, t, t); g.addColorStop(0, ci.a); g.addColorStop(1, ci.b); x.fillStyle = g; }
    else if (estilo === 'neon') x.fillStyle = '#05050A';
    else if (estilo === 'cristal') x.fillStyle = colores.modo === 'claro' ? 'rgba(255,255,255,.78)' : 'rgba(20,20,30,.42)';
    else x.fillStyle = oscuroLinea;
    x.fill(forma);
    if (!solido) { x.save(); x.clip(forma); x.lineWidth = t * (estilo === 'linea' ? 0.06 : 0.035); x.strokeStyle = estilo === 'linea' ? prim : estilo === 'neon' ? acento : 'rgba(255,255,255,.5)'; x.stroke(forma); x.restore(); }
  };
  if (!sinFondo) fondo();
  const colorDibujo = sinFondo ? (colores.modo === 'claro' ? ci.dibujo : lch(0.88, 0.09, hexALch(prim)[2])) : solido ? ci.dibujo : estilo === 'neon' ? acento : estilo === 'cristal' ? (colores.modo === 'claro' ? ci.dibujo : '#FFFFFF') : prim;
  const dibujo = ['tintado', 'original'].includes(estilo) ? null : dibujoDe(app, pack.coleccion || 'ph', estilo);
  const m = t * (pack.margen ?? (sinFondo ? 0.13 : 0.25));
  if (!sinFondo) decorarForma(x, pack.forma, t, colores);
  const [hx, hy, hk] = sinFondo ? [0.5, 0.5, 1] : HUECO[pack.forma] || [0.5, 0.5, 1];
  if (deTema) {
    const g = t * (sinFondo ? 0.86 : 0.64) * hk; const gx = t * hx - g / 2; const gy = t * hy - g / 2;
    if (!sinFondo) { const luz = x.createRadialGradient(t * hx, t * hy, 0, t * hx, t * hy, g * 0.75); luz.addColorStop(0, 'rgba(255,255,255,.42)'); luz.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.clip(forma); x.fillStyle = luz; x.fillRect(0, 0, t, t); x.restore(); }
    x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = t * 0.035; x.shadowOffsetY = t * 0.012; x.drawImage(deTema, gx, gy, g, g); x.restore();
    // Lo que hace la app, en pequeño: así se reconoce sin leer el nombre
    const s = await svg(dibujoDe(app, pack.coleccion || 'ph', 'relleno'), ci.dibujo === '#FFFFFF' ? ci.b : ci.dibujo).catch(() => null);
    const im = s ? await cargarImagen(svgADataUrl(s)).catch(() => null) : null;
    if (im) { const b = t * 0.17; const bx = t - b - t * 0.02; const by = t - b - t * 0.02; x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = t * 0.03; x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(bx, by, b, 0, Math.PI * 2); x.fill(); x.shadowBlur = 0; const e = b * 1.24; const w = im.naturalWidth || 1, h = im.naturalHeight || 1, k = e / Math.max(w, h); x.drawImage(im, bx - (w * k) / 2, by - (h * k) / 2, w * k, h * k); x.restore(); }
    return c.toDataURL('image/png');
  }
  const poner = (img) => {
    // Sin deformar los que no son cuadrados
    const w = img.naturalWidth || 1; const h = img.naturalHeight || 1; const k = ((t - 2 * m) * hk) / Math.max(w, h);
    const pintar = () => x.drawImage(img, t * hx - (w * k) / 2, t * hy - (h * k) / 2, w * k, h * k);
    if (estilo === 'neon') { x.shadowColor = acento; x.shadowBlur = t * 0.12; pintar(); }
    else if (sinFondo) { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = t * 0.04; }
    pintar(); x.shadowBlur = 0;
  };
  x.save(); x.clip(forma);
  let hecho = false;
  if (dibujo) {
    const s = await svg(dibujo, colorDibujo);
    if (s) { try { poner(await cargarImagen(svgADataUrl(s))); hecho = true; } catch { /* sin dibujo: el icono de la app */ } }
  }
  // La silueta de la app (la de los iconos temáticos de Android), del color del dibujo
  if (!hecho && app.mono && estilo !== 'original') {
    const img = await cargarImagen(app.mono).catch(() => null);
    if (img) {
      const k = document.createElement('canvas'); k.width = t; k.height = t; const kx = k.getContext('2d');
      kx.drawImage(img, 0, 0, t, t); kx.globalCompositeOperation = 'source-in'; kx.fillStyle = colorDibujo; kx.fillRect(0, 0, t, t);
      if (estilo === 'neon') { x.shadowColor = acento; x.shadowBlur = t * 0.1; }
      const g = sinFondo ? 1.25 : 1; x.drawImage(k, (t - t * g) / 2, (t - t * g) / 2, t * g, t * g); x.shadowBlur = 0; hecho = true;
    }
  }
  if (!hecho && app.icono) {
    const img = await cargarImagen(app.icono).catch(() => null);
    if (img) {
      if (sinFondo && !solido) fondo();
      const aire = app.lleno ? 0 : t * 0.14;
      const k = document.createElement('canvas'); k.width = t; k.height = t; const kx = k.getContext('2d', { willReadFrequently: true });
      kx.drawImage(img, aire, aire, t - 2 * aire, t - 2 * aire);
      if (estilo !== 'original') {
        // El icono entero en los tonos del tema: lo oscuro, al tono oscuro; lo claro, al claro (se reconoce y conjunta)
        const h = hexALch(prim)[2]; const C = Math.min(0.16, hexALch(prim)[1]);
        const [o, z] = (estilo === 'neon' ? ['#05050A', acento] : estilo === 'linea' || estilo === 'cristal' ? [colores.modo === 'claro' ? '#FFFFFF' : lch(0.2, C * 0.4, h), prim]
          : colores.modo === 'claro' ? [lch(0.4, C, h), lch(0.95, 0.03, h)] : [lch(0.34, C, h), lch(0.97, 0.02, h)]).map(hex);
        const d = kx.getImageData(0, 0, t, t); const p = d.data; const luz = [];
        for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 40) luz.push((0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255);
        luz.sort((a, b) => a - b); const min = luz[Math.floor(luz.length * 0.03)] || 0; const max = luz[Math.floor(luz.length * 0.97)] ?? 1; const rango = Math.max(0.12, max - min);
        for (let i = 0; i < p.length; i += 4) {
          const l = Math.min(1, Math.max(0, ((0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255 - min) / rango));
          for (let j = 0; j < 3; j++) p[i + j] = o[j] + (z[j] - o[j]) * l;
        }
        kx.putImageData(d, 0, 0);
      }
      x.drawImage(k, 0, 0);
    } else {
      x.fillStyle = colorDibujo; x.font = `700 ${t * 0.42}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText((app.nombre || '?')[0].toUpperCase(), t / 2, t / 2 + t * 0.02);
    }
  } else if (!hecho) {
    x.fillStyle = colorDibujo; x.font = `700 ${t * 0.42}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText((app.nombre || '?')[0].toUpperCase(), t / 2, t / 2 + t * 0.02);
  }
  x.restore();
  if (adorno) { x.setTransform(1, 0, 0, 1, 0, 0); await adornar(x, adorno, t); }
  return c.toDataURL('image/png');
}
const hex = (h) => { const n = parseInt(String(h).replace('#', '').slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** Los packs con los dibujos de cada tema. */
const COLOR_MOTIVO = { navidad: '#B3261E', 'ano-nuevo': '#8C6D1F', reyes: '#6A4BB5', amor: '#D81B60', 'ano-nuevo-chino': '#C62828', carnaval: '#8E24AA', halloween: '#E65100', muertos: '#C2185B', primavera: '#D6589A', pascua: '#4FA66A', verano: '#0097A7', otono: '#BF5B17', invierno: '#1E88E5', ramadan: '#00695C', coches: '#B71C1C', animales: '#6D4C41', naturaleza: '#33691E', oceano: '#0277BD', espacio: '#3949AB', ciudades: '#37474F', arte: '#5E35B1', deporte: '#2E7D32', comida: '#D84315', musica: '#6A1B9A', 'san-patricio': '#2E7D32', hanami: '#C2185B', diwali: '#E08600', holi: '#AD1457', hanukkah: '#1565C0', orgullo: '#7E57C2', 'semana-santa': '#5E3A8C', 'accion-gracias': '#8D5524', oktoberfest: '#1976D2', fuego: '#D84315', gatos: '#EF6C00', perros: '#795548', juegos: '#283593', fantasia: '#4527A0', egipto: '#B8860B' };
export const PACKS_TEMA = MOTIVOS.map((id) => { const c = COLOR_MOTIVO[id] || '#5E35B1'; const h = hexALch(c)[2];
  return { id: `mot-${id}`, nombre: NOMBRES[id] || id, coleccion: 'ph', estilo: 'relleno', forma: motivo(id).formas[0], motivo: id, dibujos: 'tema', desc: '',
    colores: { modo: 'oscuro', primario: c, secundario: lch(0.42, hexALch(c)[1], h), acento: lch(0.86, 0.13, h), superficie: lch(0.22, 0.04, h), fondo: lch(0.16, 0.03, h), texto: '#FFFFFF', textoSuave: '#DDDDDD', sobrePrimario: '#FFFFFF' } }; });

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
  { id: 'solar-cristal', nombre: 'Escarcha', coleccion: 'solar', estilo: 'cristal', forma: 'squircle', desc: 'Cristal con dibujos rellenos de Solar' },
  { id: 'gota-tabler', nombre: 'Gota', coleccion: 'tabler', estilo: 'relleno', forma: 'gota', desc: 'En forma de gota, muy limpios' },
  { id: 'ph-libre', nombre: 'Solo silueta', coleccion: 'ph', estilo: 'relleno', forma: 'ninguna', desc: 'Dibujos rellenos sobre tu fondo' },
  { id: 'fluent-linea', nombre: 'Línea hexagonal', coleccion: 'fluent', estilo: 'linea', forma: 'hexagono', desc: 'Contorno de color, dibujo fino' },
  { id: 'cereza', nombre: 'Cereza', coleccion: 'solar', estilo: 'duo', forma: 'flor', desc: 'Rojos y rosas en dos tonos', colores: { modo: 'oscuro', primario: '#D81B60', secundario: '#8E24AA', acento: '#FF80AB', superficie: '#2A0F1C', texto: '#FFE4EE' } },
  { id: 'oceano', nombre: 'Océano', coleccion: 'ph', estilo: 'duo', forma: 'circulo', desc: 'Azules y turquesas', colores: { modo: 'oscuro', primario: '#0288D1', secundario: '#00897B', acento: '#4DD0E1', superficie: '#06202B', texto: '#E0F7FA' } },
  { id: 'tintados', nombre: 'Los tuyos, teñidos', coleccion: 'ph', estilo: 'tintado', forma: 'squircle', desc: 'Cada app con su icono, en el color del tema' },
  { id: 'formas', nombre: 'Originales con forma', coleccion: 'ph', estilo: 'original', forma: 'circulo', desc: 'Los iconos de siempre, todos con la misma forma' },
];
