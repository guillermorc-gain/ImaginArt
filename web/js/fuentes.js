// De dónde saca ImaginArt el contenido: imágenes, iconos, letras y sonidos de páginas gratuitas, sin claves, de
// cualquier idioma y con la máxima calidad que tengan. La lista de páginas crece sola: Openverse reúne decenas de
// fuentes (Flickr, Wikimedia, museos, NASA…) y las apunta con su nombre y su web (paginas()).
// Todo pasa por nativo.pedir (la app hace la petición, sin CORS).

import { pedirJson } from './nativo.js';
import { traducir, porPalabras } from './idiomas.js';
import { temaDe, planConocido, norma } from './ideas.js';

const q = encodeURIComponent;
const mezclar = (listas) => { const r = []; const max = Math.max(0, ...listas.map((l) => l.length)); for (let i = 0; i < max; i++) for (const l of listas) if (l[i]) r.push(l[i]); return r; };
const sinRepetir = (l) => { const vistos = new Set(); return l.filter((x) => { const k = x.url.replace(/^https?:\/\//, '').replace(/\/\d+px-[^/]+$/, ''); if (vistos.has(k)) return false; vistos.add(k); return true; }); };
const textoPlano = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

/** El catálogo fijo de páginas (las que se consultan directamente). Las de Openverse se añaden solas. */
export const PAGINAS = [
  { id: 'wallhaven', nombre: 'Wallhaven', web: 'https://wallhaven.cc', tipo: 'imagenes', que: 'Fondos de pantalla en alta resolución (hasta 8K), en vertical para el móvil', idiomas: 'todos' },
  { id: 'commons', nombre: 'Wikimedia Commons', web: 'https://commons.wikimedia.org', tipo: 'imagenes', que: '100 millones de fotos libres, con las «destacadas» de máxima calidad', idiomas: '300 idiomas' },
  { id: 'openverse', nombre: 'Openverse', web: 'https://openverse.org', tipo: 'imagenes', que: '800 millones de imágenes y audios libres de decenas de páginas', idiomas: 'todos' },
  { id: 'nasa', nombre: 'NASA Image Library', web: 'https://images.nasa.gov', tipo: 'imagenes', que: 'El espacio, la Tierra y los cohetes, en las imágenes originales', idiomas: 'en' },
  { id: 'artic', nombre: 'Art Institute of Chicago', web: 'https://www.artic.edu', tipo: 'imagenes', que: 'Cuadros de dominio público a resolución de museo (IIIF)', idiomas: 'en' },
  { id: 'cleveland', nombre: 'Cleveland Museum of Art', web: 'https://www.clevelandart.org/open-access', tipo: 'imagenes', que: '60.000 obras de arte en acceso abierto', idiomas: 'en' },
  { id: 'wikidata', nombre: 'Wikidata', web: 'https://www.wikidata.org', tipo: 'idiomas', que: 'Traduce lo que buscas a 16 idiomas y encuentra la foto oficial de cada cosa', idiomas: '300 idiomas' },
  { id: 'iconify', nombre: 'Iconify', web: 'https://iconify.design', tipo: 'iconos', que: 'Más de 200.000 iconos en 150 colecciones', idiomas: 'todos' },
  { id: 'fontsource', nombre: 'Fontsource y Google Fonts', web: 'https://fontsource.org', tipo: 'letras', que: 'Más de 1.700 letras libres, para cualquier alfabeto', idiomas: 'todos los alfabetos' },
  { id: 'openverse-audio', nombre: 'Openverse audio (Freesound, Jamendo, Wikimedia…)', web: 'https://openverse.org/?type=audio', tipo: 'sonidos', que: 'Tonos, efectos y música libres', idiomas: 'todos' },
  { id: 'commons-audio', nombre: 'Wikimedia Commons audio', web: 'https://commons.wikimedia.org/wiki/Category:Audio_files', tipo: 'sonidos', que: 'Sonidos de la naturaleza, animales, instrumentos…', idiomas: 'todos' },
];

// ---------- Imágenes ----------
// Cada imagen: { id, url (la original), vista (pequeña, para la lista), ancho, alto, titulo, autor, licencia, enlace,
// fuente, destacada, tam: cómo pedirla a otro tamaño ('commons' | 'iiif' | null) }

// Wikimedia solo sirve miniaturas de estos anchos (https://w.wiki/GHai): con cualquier otro responde con un error 400
const ANCHOS_COMMONS = [250, 330, 500, 960, 1280, 1920, 3840];
/** Una miniatura de Commons al ancho permitido más cercano a `ancho` por arriba. Arregla también las de temas ya guardados. */
export function vistaCommons(url, ancho = 500, original = 0) {
  const m = /^(.*\/commons\/thumb\/.+\/(?:[^/]*-)?)(\d+)px-([^/?]+)(?:\?.*)?$/.exec(url || '');
  if (!m) return url || '';
  const caben = ANCHOS_COMMONS.filter((w) => !original || w < original);
  return `${m[1]}${caben.find((w) => w >= ancho) || caben[caben.length - 1] || 250}px-${m[3]}`;
}
/** La vista previa de una imagen o del fondo de un tema (grande: para verla casi a pantalla completa). */
// Las «large» de Wallhaven son recortes apaisados de 432 × 243: de una foto vertical solo enseñan una franja del centro. La «orig» es la foto entera
export const vistaDe = (img, grande = false) => vistaCommons((img?.vista || img?.url || '').replace('//th.wallhaven.cc/lg/', '//th.wallhaven.cc/orig/'), grande ? 960 : 500, img?.ancho);
/** ¿Es una miniatura diminuta? Entonces, para verla nítida, hay que reducir la original en el móvil (nativo.vista). */
export const vistaPobre = (img) => /\/\/th\.wallhaven\.cc\//.test(img?.vista || '') && !!img.url;

/** La imagen a la medida de la pantalla (sin pasarse de la original): así se ve nítida en cada móvil. */
export function urlPara(img, anchoPantalla = 1440, altoPantalla = 3200) {
  // Recortada a lo alto de la pantalla, la imagen tiene que tener al menos el alto de la pantalla
  const k = Math.max(anchoPantalla / (img.ancho || anchoPantalla), altoPantalla / (img.alto || altoPantalla));
  const necesita = Math.ceil((img.ancho || anchoPantalla) * k);
  if (img.tam === 'commons') {
    const url = img.url.split('?')[0]; const tiff = /\.tiff?$/i.test(url);
    const caben = ANCHOS_COMMONS.filter((w) => w < img.ancho);
    // Un TIFF no lo abre Android: siempre la versión JPG, la más grande que haya
    const w = caben.find((x) => x >= necesita) || (tiff ? caben[caben.length - 1] : 0);
    return w ? url.replace(/\/commons\/(?!thumb\/)([0-9a-f]\/[0-9a-f]{2})\/([^/]+)$/, (m, d, f) => `/commons/thumb/${d}/${f}/${tiff ? 'lossy-page1-' : ''}${w}px-${f}${tiff ? '.jpg' : ''}`) : url;
  }
  if (img.tam === 'iiif') return img.url.replace(/\/full\/[^/]+\//, `/full/${Math.min(img.ancho || 3000, Math.max(1686, necesita))},/`);
  return img.url;
}

// El anime solo sale si se pide («Navidad anime», «Naruto»): en Wallhaven es más de la mitad de lo que hay de casi todo
const PALABRAS_ANIME = /\b(anime|animes|manga|mangas|otaku|kawaii|chibi|waifu)\b/gi;
const SERIES_ANIME = /\b(naruto|sasuke|goku|vegeta|dragon ball|one piece|luffy|zoro|pokemon|pikachu|ghibli|totoro|evangelion|sailor moon|demon slayer|kimetsu|jujutsu|attack on titan|shingeki|bleach|death note|my hero academia|boku no hero|hatsune miku|genshin|chainsaw man|spy x family|tokyo ghoul|sword art online|chihiro|mononoke)\b/i;
/** ¿Se pide anime? 'solo' (lo dice), 'serie' (es una serie o un personaje) o '' (nada de anime). */
export const pideAnime = (texto) => (norma(texto).match(PALABRAS_ANIME) ? 'solo' : SERIES_ANIME.test(norma(texto)) ? 'serie' : '');
const sinAnime = (texto) => String(texto).replace(PALABRAS_ANIME, ' ').replace(/\s+/g, ' ').trim();
// Fotos que en Wallhaven tienen la etiqueta de un tema y no lo son (vistas a mano: no hay otra forma de saberlo)
const MAL_ETIQUETADAS = new Set(['72zkky', 'p8v33e']);
// De animales, fotos de verdad: si no, «gatos» trae a Catwoman y dibujos en los que sale un gato en una esquina
const FUERA_DIBUJOS = ' -"digital art" -artwork -illustration -drawing -comics -"fantasy art"';
const FUERA_ANIME = '-anime -manga -"anime girls" -"fan art" -"video games"';
// Ojo: Wallhaven recorta las palabras y para ella «anime» y «animals» son la misma: con «-anime» quita todas las fotos de
// animales. Con animales, o si no se sabe de qué va, el anime se quita solo por sus otras etiquetas
const FUERA_ANIME_ANIMALES = '-manga -"anime girls" -"anime boys" -"fan art" -"video games"';
const FELINOS = ' -"big cats" -lion -tiger -leopard -jaguar -cheetah';

/** vertical: true, false (solo horizontales) o null (de las dos, con el alto de una pantalla). anime: '' (se quitan también las etiquetas de anime que hay en «general»), 'solo' o 'serie'. sinGente: sin retratos. */
async function wallhaven(texto, { pagina = 1, vertical = true, anime = '', sinGente = false, soloFotos = false, minimo = null } = {}) {
  // Solo fotos que, recortadas a la forma del móvil, se vean nítidas en su pantalla
  const [mw, mh] = minimo || [1080, 1920];
  // «cats» → «+cat +animals»: tiene que ser el animal, no algo que se llame así
  const animal = soloFotos && !anime ? `${texto.replace(/\b(cat|dog|bird|horse|fox|wolve|kitten|lion|tiger|bear|panda|owl|eagle|dolphin|whale|shark|elephant|penguin|parrot|rabbit)(e?s)\b/gi, (m, a) => (a === 'wolve' ? 'wolf' : a)).split(/\s+/).filter((x) => x && !/^(the|in|on|of|with|and|at|animals?)$/i.test(x)).map((x) => `+${x}`).join(' ')} +animals${/\bcats?\b/i.test(texto) ? FELINOS : ''}` : texto;
  const busca = anime ? texto : `${animal} ${soloFotos || !sinGente ? FUERA_ANIME_ANIMALES : FUERA_ANIME}${sinGente ? ' -women -men -model -cosplay -superheroines' : ''}${soloFotos ? FUERA_DIBUJOS : ''}`;
  const d = await pedirJson(`https://wallhaven.cc/api/v1/search?q=${q(busca)}&categories=${{ solo: '010', serie: '110' }[anime] || '100'}&purity=100&sorting=relevance&page=${pagina}${vertical === null ? `&atleast=${mw}x${mh}` : vertical ? `&ratios=portrait&atleast=${mw}x${mh}` : `&ratios=landscape&atleast=${Math.round(mh * 1.5)}x${mh}`}`);
  return (d.data || []).filter((w) => !MAL_ETIQUETADAS.has(w.id)).map((w) => ({ id: `wh-${w.id}`, url: w.path, vista: w.thumbs?.original || w.thumbs?.large, ancho: w.dimension_x, alto: w.dimension_y,
    titulo: texto, autor: '', licencia: 'Wallhaven', enlace: w.url, fuente: 'Wallhaven', colores: w.colors || [], favoritos: w.favorites || 0, tam: null }));
}

// Lo que habla de lo buscado pero no vale de fondo de pantalla: mapas, documentos, placas, fotos de actos, planos 360°…
const NO_FONDO = /\b(maps?|mapa|diagram|chart|logo|stamps?|postage|banknotes?|documents?|newspaper|magazine|book cover|postcards?|poster|scan|scanned|plaque|memorial|signature|coat of arms|screenshot|schematic|herbarium|specimens?|x-ray|court|juror|parade|pageant|conference|meeting|politicians?|portraits? of|cropped|panosphere|360|flood|truce|geograph|christmas island|playground|bike rack|supermarket|advertis\w*|flyer|invitation|sheet music|manuscript|dinner|meal|cuisine|store|shop|mall|billboard|people of|group photo|ceremony|school|museum exhibit)\b/i;
const raiz = (w) => (w.length > 4 ? w.replace(/(ies|es|s|y|e)$/, '') : w);
const palabrasDe = (t) => norma(t).split(/[^a-z0-9\u0400-\uffff]+/).filter((w) => w.length > 2 || /\d/.test(w)).map(raiz);
/** Las que de verdad son de lo que se busca: su título o sus etiquetas nombran todo lo escrito (o casi, si es largo) y no son un mapa, un cartel… */
function delTema(lista, textos) {
  const buscas = textos.map(palabrasDe).filter((l) => l.length);
  const pedidoRaro = textos.some((t) => NO_FONDO.test(norma(t)));
  return lista.filter((im) => {
    const de = `${im.titulo} ${im.etiquetas || ''}`; const l = palabrasDe(de);
    if (!pedidoRaro && NO_FONDO.test(norma(de))) return false;
    return !buscas.length || buscas.some((b) => b.filter((w) => l.some((x) => x === w || (w.length > 3 && x.startsWith(w)))).length >= (b.length < 4 ? b.length : Math.ceil(b.length * 0.75)));
  });
}

/** selecta: solo las que Commons ha escogido por su calidad (las demás son fotos sueltas de cualquiera y cualquier cosa). */
async function commons(texto, { pagina = 0, ancho = 1440, selecta = true } = {}) {
  const busca = `${texto} ${selecta ? 'incategory:"Quality images|Featured pictures on Wikimedia Commons" ' : ''}filetype:bitmap filew:>1000 fileh:>1300`;
  const d = await pedirJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=40&gsroffset=${pagina * 40}`
    + `&gsrsearch=${q(busca)}&prop=imageinfo&iiprop=url|size|extmetadata|mime&iiurlwidth=500&iiextmetadatafilter=Artist|LicenseShortName|Assessments|ImageDescription|Categories`);
  if (d.error) throw new Error(d.error.code || 'Commons'); // responde 200 aunque esté saturado
  const paginas = Object.values(d.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  return delTema(paginas.map((p) => {
    const i = p.imageinfo?.[0]; if (!i || !/image\/(jpeg|png|webp|tiff)/.test(i.mime)) return null;
    const m = i.extmetadata || {};
    const destacada = /featured|quality|valued/i.test(m.Assessments?.value || '');
    return { id: `cm-${p.pageid}`, url: i.url, vista: vistaCommons(i.thumburl, 500, i.width), ancho: i.width, alto: i.height, titulo: textoPlano(m.ImageDescription?.value).slice(0, 120) || p.title.replace(/^File:|\.\w+$/g, ''),
      autor: textoPlano(m.Artist?.value).slice(0, 80), licencia: m.LicenseShortName?.value || 'Libre', enlace: i.descriptionurl, fuente: 'Wikimedia Commons', destacada, tam: 'commons', ancho0: ancho,
      etiquetas: `${p.title.replace(/^File:|\.\w+$/g, '')} ${textoPlano(m.Categories?.value).replace(/\|/g, ' ')}` };
  }).filter(Boolean), [texto]);
}

// Sin cuenta, Openverse no deja pedir más de 20 por página (con más responde con un error)
async function openverse(texto, { pagina = 1, alta = false } = {}) {
  const d = await pedirJson(`https://api.openverse.org/v1/images/?q=${q(texto)}&page_size=20&page=${pagina}&size=large&category=photograph&mature=false&excluded_source=wikimedia${alta ? '&aspect_ratio=tall' : ''}`);
  return delTema((d.results || []).filter((r) => r.url && (!r.width || Math.max(r.width, r.height) >= 1400)).map((r) => ({ id: `ov-${r.id}`, url: r.url, vista: r.thumbnail || r.url,
    ancho: r.width || 0, alto: r.height || 0, titulo: r.title || texto, autor: r.creator || '', licencia: `${(r.license || '').toUpperCase()} ${r.license_version || ''}`.trim(),
    enlace: r.foreign_landing_url, fuente: r.provider ? `Openverse · ${r.provider}` : 'Openverse', tam: null,
    etiquetas: (r.tags || []).map((e) => e.name).join(' ') })), [texto]);
}

async function nasa(texto, pagina = 1) {
  const d = await pedirJson(`https://images-api.nasa.gov/search?q=${q(texto)}&media_type=image&page_size=30&page=${pagina}`);
  return (d.collection?.items || []).map((it) => {
    const m = it.data?.[0] || {}; const vista = it.links?.[0]?.href; if (!vista) return null;
    return { id: `na-${m.nasa_id}`, url: vista.replace(/~(thumb|medium|small)\.jpg$/, '~orig.jpg'), vista: vista.replace(/~thumb\.jpg$/, '~medium.jpg'), ancho: 0, alto: 0,
      titulo: m.title || texto, etiquetas: (m.keywords || []).join(' '), autor: m.photographer || m.center || 'NASA', licencia: 'Dominio público (NASA)', enlace: `https://images.nasa.gov/details/${m.nasa_id}`, fuente: 'NASA', tam: null };
  }).filter(Boolean);
}

async function artic(texto, pagina = 1) {
  const d = await pedirJson(`https://api.artic.edu/api/v1/artworks/search?q=${q(texto)}&query[term][is_public_domain]=true&fields=id,title,image_id,artist_title,thumbnail,subject_titles,style_title&limit=16&page=${pagina}`);
  return delTema((d.data || []).filter((a) => a.image_id).map((a) => ({ id: `ai-${a.id}`, url: `https://www.artic.edu/iiif/2/${a.image_id}/full/3000,/0/default.jpg`,
    vista: `https://www.artic.edu/iiif/2/${a.image_id}/full/843,/0/default.jpg`, ancho: a.thumbnail?.width || 0, alto: a.thumbnail?.height || 0, titulo: a.title, autor: a.artist_title || '',
    licencia: 'Dominio público', enlace: `https://www.artic.edu/artworks/${a.id}`, fuente: 'Art Institute of Chicago', tam: 'iiif',
    etiquetas: [...(a.subject_titles || []), a.style_title || '', a.artist_title || ''].join(' ') })), [texto]);
}

async function cleveland(texto, pagina = 1) {
  const d = await pedirJson(`https://openaccess-api.clevelandart.org/api/artworks/?q=${q(texto)}&has_image=1&cc0=1&limit=16&skip=${(pagina - 1) * 16}`);
  return delTema((d.data || []).map((a) => { const im = a.images?.print || a.images?.web; if (!im?.url) return null;
    return { id: `cl-${a.id}`, url: im.url, vista: a.images?.web?.url || im.url, ancho: Number(im.width) || 0, alto: Number(im.height) || 0, titulo: a.title, autor: a.creators?.[0]?.description || '',
      licencia: 'CC0', enlace: a.url, fuente: 'Cleveland Museum of Art', tam: null, etiquetas: a.creators?.[0]?.description || '' }; }).filter(Boolean), [texto]);
}

/** Qué tan bien queda una imagen de fondo en esta pantalla (0 a 1): resolución, forma y si es «destacada». */
export function nota(img, pantalla) {
  const W = pantalla?.ancho || 1440; const H = pantalla?.alto || 3200;
  if (!img.ancho || !img.alto) return 0.45 + (img.destacada ? 0.2 : 0);
  const k = Math.min(img.ancho / W, img.alto / H); // ¿llega a la resolución de la pantalla?
  const resol = Math.min(1, k);
  const forma = Math.min(img.alto / img.ancho, H / W) / Math.max(img.alto / img.ancho, H / W); // vertical = 1
  return 0.55 * resol + 0.3 * (0.35 + 0.65 * forma) + (img.destacada ? 0.15 : 0) + Math.min(0.14, Math.log10(1 + (img.favoritos || 0)) / 18);
}

const conLimite = (promesa, ms = 15_000) => { let t; return Promise.race([promesa, new Promise((_, mal) => { t = setTimeout(() => mal(new Error('tarda demasiado')), ms); })]).finally(() => clearTimeout(t)); };

/** Lo que se busca en inglés para un texto: { t (la traducción), en, variantes (otras búsquedas del mismo tema) }. */
async function planDe(texto, idioma) {
  const p = planConocido(texto);
  if (p?.en) return { t: { local: texto, ingles: p.en, todos: [texto, p.en] }, en: p.en, variantes: p.variantes, conocido: true };
  const t = await conLimite(traducir(p?.base || texto, idioma)).catch(() => ({ local: texto, ingles: p?.base || texto, todos: [texto] }));
  if (p) { const en = `${t.ingles} ${p.angulo}`; return { t: { local: texto, ingles: en, todos: [texto, en] }, en, variantes: [], conocido: true }; }
  return { t, en: t.ingles || texto, variantes: [] };
}

/** Ordenar por nota, pero sin que salgan muchas seguidas de la misma búsqueda y página: así lo primero que se ve es variado. */
function variadas(grupos) {
  const quedan = grupos.map((l, g) => l.map((img, i) => ({ img, g, v: img.nota + 0.15 * (1 - i / l.length) })).sort((a, b) => b.v - a.v)).filter((l) => l.length);
  const res = []; const ultimos = [];
  while (quedan.length) {
    let mejor = 0; let mv = -Infinity;
    quedan.forEach((l, i) => { const v = l[0].v - 0.12 * ultimos.filter((g) => g === l[0].g).length; if (v > mv) { mv = v; mejor = i; } });
    const x = quedan[mejor].shift(); if (!quedan[mejor].length) quedan.splice(mejor, 1);
    res.push(x.img); ultimos.push(x.g); if (ultimos.length > 6) ultimos.shift();
  }
  return res;
}

/**
 * Buscar imágenes de lo que sea, en cualquier idioma («águila real», «ferrari 812», «Weihnachten»): se traduce y se
 * busca a la vez en todas las páginas. Los temas conocidos («invierno») se buscan además con escenas concretas (lago
 * helado, zorro en la nieve…), otras en cada página de «Ver más». Las que mejor quedan en esta pantalla, primero.
 * fuentes: las páginas a usar (por defecto todas); pantalla: { ancho, alto } del móvil; ligera: menos peticiones (para
 * los temas que crea sola).
 */
export async function buscarImagenes(texto, { pantalla, fuentes = null, pagina = 1, idioma = 'es', ligera = false } = {}) {
  const anime = pideAnime(texto);
  const { t, en, variantes, conocido } = await planDe(anime === 'solo' ? sinAnime(texto) || 'anime' : texto, idioma);
  const usar = (id) => !fuentes || fuentes.includes(id);
  const extra = ligera ? [] : [0, 1, 2, 3].map((i) => variantes[(pagina - 1) * 4 + i]).filter(Boolean);
  const buscarEn = async (lista) => {
    const res = await Promise.allSettled(lista.filter(Boolean).map((p) => conLimite(p)));
    return { grupos: res.filter((r) => r.status === 'fulfilled').map((r) => r.value), fallos: res.filter((r) => r.status === 'rejected').length, total: res.length };
  };
  // De lo conocido («Navidad»), paisajes y cosas; las fotos con gente salen si se busca algo concreto
  // Sin los que también son coches o marcas (jaguar, mustang, puma…): esos se buscan tal cual
  const soloFotos = ['gatos', 'perros', 'animales'].includes(temaDe(texto)?.id)
    || (!/\b(car|cars|coches?|avion(es)?|aircraft|plane|jet|motos?|motorcycle|logo|equipo|team|tattoo)\b/i.test(norma(`${texto} ${en}`))
      && /\b(cats?|kittens?|dogs?|pupp(y|ies)|wol(f|ves)|fox(es)?|lions?|tigers?|leopards?|cheetahs?|lynx|bears?|pandas?|koalas?|monkeys?|gorillas?|elephants?|giraffes?|zebras?|rhinos?|hippos?|deers?|horses?|cows?|sheep|goats?|pigs?|rabbits?|bunny|squirrels?|hedgehogs?|raccoons?|capybaras?|otters?|seals?|dolphins?|whales?|sharks?|turtles?|penguins?|owls?|eagles?|hawks?|falcons?|parrots?|hummingbirds?|flamingos?|peacocks?|swans?|ducks?|birds?|frogs?|lizards?|chameleons?|snakes?|crocodiles?|butterfl(y|ies)|bees?|ladybugs?|spiders?|jellyfish|octopus|seahorses?)\b/i.test(en));
  const [W, H] = [pantalla?.ancho || 1080, pantalla?.alto || 2340];
  // Recortada a la pantalla, al menos tres cuartas partes de sus píxeles (nadie lo nota); con menos, se ve borrosa
  const minimo = [Math.max(1080, Math.round(W * 0.75)), Math.max(1920, Math.round(H * 0.75))];
  const nitida = (i) => (i.ancho && i.alto ? Math.min(i.ancho / W, i.alto / H) >= 0.72 : i.fuente === 'NASA');
  const wh = (x, o = {}) => usar('wallhaven') && wallhaven(x, { anime, sinGente: !!conocido, soloFotos, minimo, ...o });
  // De los temas conocidos, Wallhaven tiene fondos de verdad de sobra; en las demás hay sobre todo fotos sueltas de gente
  // y sitios. Solo se les pregunta si faltan (o si Wallhaven está quitada)
  const basta = conocido && !anime && usar('wallhaven');
  const esArte = /\b(arte|art|cuadros?|pinturas?|paint\w*|oleo|acuarela|watercolor|museo|museum|impresionis\w*|impressionis\w*|renacim\w*|barroc\w*|baroque|van gogh|monet|klimt|hokusai|ukiyo|goya|velazquez|renoir|cezanne|picasso|dali|adoration)\b/i.test(norma(`${texto} ${en}`));
  // Las demás páginas no tienen anime: solo mezclarían otras cosas
  const cm = (x, o) => !anime && usar('commons') && commons(x, o);
  const ov = (x, o) => !anime && usar('openverse') && openverse(x, o);
  const espacio = /espacio|space|galax|planet|nebul|luna|moon|mars|marte|tierra|earth|estrell|star|cohete|rocket|astron|nasa|aurora|eclips|cosmo|univers/i.test(`${texto} ${en}`);
  let r = await buscarEn([
    wh(en, { pagina }),
    conocido && !anime && wh(en, { pagina, vertical: false }), // en 2K o más: recortadas al alto del móvil siguen nítidas
    !basta && cm(en, { pagina: pagina - 1, ancho: pantalla?.ancho }),
    !basta && !ligera && ov(en, { pagina, alta: true }),
    // Lo escrito en tu idioma, aparte (juntas, Commons exige que la foto tenga todas las palabras)
    !ligera && !conocido && t.local && t.local.toLowerCase() !== en.toLowerCase() && cm(t.local, { pagina: pagina - 1 }),
    ...extra.flatMap((v, i) => [wh(v, { vertical: null }), !basta && i < 2 && cm(v)]),
    !ligera && !anime && usar('nasa') && espacio && nasa(en, pagina),
    !ligera && !anime && esArte && usar('artic') && artic(en, pagina),
    !ligera && !anime && esArte && usar('cleveland') && cleveland(en, pagina),
  ]);
  const cuantas = () => sinRepetir(r.grupos.flat().filter(nitida)).length;
  // Pocas: se piden también horizontales (se recortan), con menos palabras («ferrari 812» → «ferrari») y, si lo escrito
  // habla de un tema conocido («olas del mar» → Océano), escenas de ese tema, que van detrás
  if (cuantas() < (ligera ? 4 : basta ? 12 : 24) && (pagina === 1 || !ligera)) {
    const palabras = en.split(/\s+/);
    const corta = palabras.length > 1 && /\d/.test(palabras[palabras.length - 1]) ? palabras.slice(0, -1).join(' ') : palabras.slice(0, 2).join(' ');
    const tema = variantes.length || anime ? null : temaDe(texto);
    const escenas = tema ? [tema.en, ...tema.ideas.slice((pagina - 1) * 3, pagina * 3).map((x) => x.en)] : [];
    const mas = await buscarEn([
      (!conocido || anime) && wh(en, { vertical: false, pagina }),
      (ligera || basta) && ov(en),
      basta && cm(en, { pagina: pagina - 1 }),
      !ligera && !conocido && cm(en, { pagina: pagina - 1, selecta: false }),
      corta !== en && wh(corta, { pagina, vertical: null }),
      corta !== en && cm(corta, { pagina: pagina - 1 }),
      !ligera && ov(corta, { pagina }),
    ]);
    const parecidas = await buscarEn(escenas.flatMap((v, i) => [wh(v, { pagina: i ? 1 : pagina, vertical: null }), i < 2 && cm(v, { pagina: i ? 0 : pagina - 1 })]));
    // Casi nada: al menos, lo principal (traducido palabra a palabra va delante, «castle vintage»; en inglés, detrás, «golden eagle»)
    if (cuantas() + mas.grupos.flat().length + parecidas.grupos.flat().length < 8 && palabras.length > 1) {
      const p = porPalabras(texto) === en ? palabras[0] : palabras[palabras.length - 1];
      const s = await buscarEn([wh(p, { pagina, vertical: null }), cm(p, { pagina: pagina - 1 }), !ligera && ov(p, { pagina })]);
      parecidas.grupos.push(...s.grupos); parecidas.fallos += s.fallos; parecidas.total += s.total;
    }
    parecidas.grupos.flat().forEach((x) => { x.parecida = true; });
    r = { grupos: [...r.grupos, ...mas.grupos, ...parecidas.grupos], fallos: r.fallos + mas.fallos + parecidas.fallos, total: r.total + mas.total + parecidas.total };
  }
  r.grupos.flat().forEach((i) => { i.nota = nota(i, pantalla) - (i.parecida ? 0.25 : 0); });
  // Las que se verían borrosas, fuera; si no hay otras, las mejores de esas
  const buenas = r.grupos.map((l) => l.filter(nitida)); const hay = buenas.flat().length;
  let todas = variadas(hay >= 6 || !r.grupos.flat().length ? buenas : r.grupos.map((l) => l.filter((i) => nitida(i) || Math.min(i.ancho / W, i.alto / H) >= 0.5)));
  // La foto «oficial» de Wikidata (la del artículo de la Wikipedia) va primero
  if (t.imagen && pagina === 1 && !conocido && nitida(t.imagen)) { const o = { ...t.imagen, vista: vistaDe(t.imagen) }; o.nota = nota(o, pantalla); todas = [o, ...todas]; }
  return { imagenes: sinRepetir(todas), traduccion: t, fallos: r.fallos, total: r.total };
}

// ---------- Iconos (Iconify) ----------
/** Las colecciones de iconos ({ prefijo, nombre, total, autor, licencia, categoria, muestras }). */
export async function coleccionesIconos() {
  const d = await pedirJson('https://api.iconify.design/collections');
  return Object.entries(d).map(([prefijo, c]) => ({ prefijo, nombre: c.name, total: c.total, autor: c.author?.name || '', licencia: c.license?.title || '',
    categoria: c.category || '', muestras: c.samples || [], paleta: !!c.palette })).filter((c) => !c.hidden).sort((a, b) => b.total - a.total);
}
/** Buscar iconos (prefijo: una colección concreta). Devuelve ['mdi:car', …]. */
export async function buscarIconos(texto, { prefijo = '', limite = 96 } = {}) {
  const t = await traducir(texto, 'es').catch(() => ({ ingles: texto }));
  const d = await pedirJson(`https://api.iconify.design/search?query=${q(t.ingles || texto)}&limit=${limite}${prefijo ? `&prefix=${q(prefijo)}` : ''}`);
  return d.icons || [];
}
/** El SVG de un icono, del color que se diga. */
export const urlIcono = (icono, color = 'currentColor') => `https://api.iconify.design/${icono.replace(':', '/')}.svg${color && color !== 'currentColor' ? `?color=${q(color)}` : ''}`;
export async function svgIcono(icono, color) {
  const { pedir } = await import('./nativo.js');
  const r = await pedir(urlIcono(icono, color));
  return r.ok && r.texto.startsWith('<svg') ? r.texto : null;
}

// ---------- Letras (Fontsource) ----------
let cacheLetras = null;
/** Todas las letras: [{ id, familia, categoria, alfabetos, pesos, tipo }]. */
export async function letras() {
  if (cacheLetras) return cacheLetras;
  const d = await pedirJson('https://api.fontsource.org/v1/fonts');
  cacheLetras = (Array.isArray(d) ? d : []).map((f) => ({ id: f.id, familia: f.family, categoria: f.category, alfabetos: f.subsets || [], pesos: f.weights || [400], tipo: f.type, variable: !!f.variable }));
  return cacheLetras;
}
/** El archivo de una letra: { woff2 (para verla aquí), ttf (para instalarla en el móvil) }. */
export async function archivosLetra(id, peso = 400, alfabeto = 'latin') {
  const d = await pedirJson(`https://api.fontsource.org/v1/fonts/${q(id)}`);
  const v = d.variants?.[String(peso)] || d.variants?.[String(d.weights?.includes(400) ? 400 : d.weights?.[0])] || Object.values(d.variants || {})[0];
  const st = v?.normal || Object.values(v || {})[0];
  const a = st?.[alfabeto] || st?.[d.defSubset] || Object.values(st || {})[0];
  return { woff2: a?.url?.woff2, woff: a?.url?.woff, ttf: a?.url?.ttf, familia: d.family };
}
/** Para ver una letra en la lista sin descargar nada más (la carga el WebView desde el CDN de Fontsource). */
export const cssLetra = (id, familia, peso = 400) => `@font-face{font-family:'${familia.replace(/'/g, '')}';font-weight:${peso};font-display:swap;src:url(https://cdn.jsdelivr.net/fontsource/fonts/${id}@latest/latin-${peso}-normal.woff2) format('woff2')}`;

// ---------- Sonidos ----------
// Cada sonido: { id, url, titulo, autor, licencia, duracion (s), tam (bytes), enlace, fuente, formato, incluido }
const normal = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let cacheSonidos = null;
/** Los sonidos que van dentro de la app (siempre están, sin conexión): melodías con instrumentos de verdad, naturaleza y los de Android. */
export function sonidosIncluidos() {
  cacheSonidos ||= fetch(new URL('../sonidos/catalogo.json', import.meta.url)).then((r) => r.json()).then((l) => l.map((s) => ({ ...s, id: `in-${s.id}`, url: new URL(`../sonidos/${s.id}.ogg`, import.meta.url).href,
    licencia: s.autor === 'ImaginArt' ? 'Libre' : 'Apache 2.0', enlace: '', fuente: s.autor === 'ImaginArt' ? 'ImaginArt' : 'Android', formato: 'ogg', incluido: true }))).catch(() => { cacheSonidos = null; return []; });
  return cacheSonidos;
}
async function audioOpenverse(texto) {
  const d = await pedirJson(`https://api.openverse.org/v1/audio/?q=${q(texto)}&page_size=20&mature=false`);
  return (d.results || []).filter((r) => r.url).map((r) => ({ id: `oa-${r.id}`, url: r.url, titulo: r.title || texto, autor: r.creator || '',
    licencia: `${(r.license || '').toUpperCase()} ${r.license_version || ''}`.trim(), duracion: Math.round((r.duration || 0) / 1000), tam: r.filesize || 0, enlace: r.foreign_landing_url,
    fuente: r.provider ? `Openverse · ${r.provider}` : 'Openverse', formato: r.filetype || '' }));
}
async function audioCommons(texto) {
  const d = await pedirJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=30`
    + `&gsrsearch=${q(`${texto} filetype:audio`)}&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiextmetadatafilter=Artist|LicenseShortName`);
  if (d.error) throw new Error(d.error.code || 'Commons');
  return Object.values(d.query?.pages || {}).map((p) => { const i = p.imageinfo?.[0]; if (!i || /midi/.test(i.mime)) return null; const m = i.extmetadata || {};
    return { id: `ca-${p.pageid}`, url: i.url, titulo: p.title.replace(/^File:|\.\w+$/g, ''), autor: textoPlano(m.Artist?.value).slice(0, 60), licencia: m.LicenseShortName?.value || 'Libre',
      duracion: Math.round(i.duration || 0), tam: i.size || 0, enlace: i.descriptionurl, fuente: 'Wikimedia Commons', formato: (i.mime || '').split('/')[1] || '' }; }).filter(Boolean);
}
const SONIDO_MAXIMO = 15 * 1024 * 1024; // lo que admite la app
/** Buscar sonidos (tonos, notificaciones, alarmas) de lo que sea, en cualquier idioma. Primero los de la app; de internet, los de mejor duración. */
export async function buscarSonidos(texto, { tipo = 'llamada', soloIncluidos = false } = {}) {
  const t = await planDe(texto, 'es').then((p) => p.t).catch(() => ({ ingles: texto }));
  const en = t.ingles || texto;
  const palabras = new Set(normal(`${texto} ${en}`).split(/[^a-z0-9]+/).filter((w) => w.length > 2 || /\d/.test(w)));
  const punt = (s) => { const l = normal(`${s.titulo} ${s.tags}`).split(/[^a-z0-9]+/); let n = 0; for (const w of palabras) if (l.some((x) => x === w || (w.length > 4 && x.startsWith(w.slice(0, -1))))) n++; return n; };
  const propios = (await sonidosIncluidos()).map((s) => ({ s, n: punt(s) })).filter((x) => x.n).sort((a, b) => b.n - a.n || (b.s.tipo === tipo) - (a.s.tipo === tipo)).map((x) => x.s);
  if (soloIncluidos) return propios;
  const buscar = async (x) => { const r = await Promise.allSettled([audioOpenverse(x), audioCommons(x)].map((p) => conLimite(p))); return mezclar(r.filter((y) => y.status === 'fulfilled').map((y) => y.value)); };
  let l = await buscar(en);
  if (l.length < 6 && /\s/.test(en)) l = [...l, ...await buscar(en.split(/\s+/)[0])];
  const ideal = { llamada: 25, notificacion: 2, alarma: 30 }[tipo] || 20;
  const lejos = (s) => Math.abs(Math.log((s.duracion || ideal * 3) / ideal));
  l = l.filter((s) => (!s.tam || s.tam < SONIDO_MAXIMO) && (!s.duracion || s.duracion < 420)).sort((a, b) => lejos(a) - lejos(b));
  return sinRepetir([...propios, ...l]);
}

// ---------- La lista de páginas, que crece sola ----------
/**
 * Todas las páginas de las que ImaginArt puede sacar contenido: las de PAGINAS y todas las que reúne Openverse
 * (imágenes y audio), con cuánto contenido tiene cada una. Se guarda una semana en este dispositivo.
 */
export async function paginas() {
  try {
    const g = JSON.parse(localStorage.getItem('imaginart-paginas') || 'null');
    if (g && Date.now() - g.en < 7 * 86_400_000) return g.lista;
  } catch { /* sin guardar */ }
  const lista = PAGINAS.map((p) => ({ ...p, fija: true }));
  const [img, aud] = await Promise.allSettled([pedirJson('https://api.openverse.org/v1/images/stats/'), pedirJson('https://api.openverse.org/v1/audio/stats/')]);
  for (const [r, tipo] of [[img, 'imagenes'], [aud, 'sonidos']]) {
    if (r.status !== 'fulfilled' || !Array.isArray(r.value)) continue;
    for (const s of r.value) {
      if (!s.media_count) continue;
      lista.push({ id: `ov-${tipo}-${s.source_name}`, nombre: s.display_name || s.source_name, web: s.source_url, tipo, que: `${Number(s.media_count).toLocaleString('es')} ${tipo === 'sonidos' ? 'sonidos' : 'imágenes'} (por Openverse)`, idiomas: 'varios', cuantos: s.media_count });
    }
  }
  try { localStorage.setItem('imaginart-paginas', JSON.stringify({ en: Date.now(), lista })); } catch { /* sin sitio */ }
  return lista;
}
