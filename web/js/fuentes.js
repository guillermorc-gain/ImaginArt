// De dónde saca ImaginArt el contenido: imágenes, iconos, letras y sonidos de páginas gratuitas, sin claves, de
// cualquier idioma y con la máxima calidad que tengan. La lista de páginas crece sola: Openverse reúne decenas de
// fuentes (Flickr, Wikimedia, museos, NASA…) y las apunta con su nombre y su web (paginas()).
// Todo pasa por nativo.pedir (la app hace la petición, sin CORS).

import { pedirJson } from './nativo.js';
import { traducir } from './idiomas.js';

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

/** La imagen a la medida de la pantalla (sin pasarse de la original): así se ve nítida en cada móvil. */
export function urlPara(img, anchoPantalla = 1440, altoPantalla = 3200) {
  // Recortada a lo alto de la pantalla, la imagen tiene que tener al menos el alto de la pantalla
  const k = Math.max(anchoPantalla / (img.ancho || anchoPantalla), altoPantalla / (img.alto || altoPantalla));
  const necesita = Math.ceil((img.ancho || anchoPantalla) * k);
  if (img.tam === 'commons' && img.ancho > necesita * 1.15) return img.url.replace(/\/commons\/(?!thumb\/)([0-9a-f]\/[0-9a-f]{2})\/([^/]+)$/, (m, d, f) => `/commons/thumb/${d}/${f}/${Math.min(img.ancho, necesita)}px-${f}${/\.tiff?$/i.test(f) ? '.jpg' : ''}`);
  if (img.tam === 'iiif') return img.url.replace(/\/full\/[^/]+\//, `/full/${Math.min(img.ancho || 3000, Math.max(1686, necesita))},/`);
  return img.url;
}

async function wallhaven(texto, { pagina = 1, vertical = true } = {}) {
  const d = await pedirJson(`https://wallhaven.cc/api/v1/search?q=${q(texto)}&categories=110&purity=100&sorting=relevance&page=${pagina}${vertical ? '&ratios=portrait&atleast=1080x1920' : '&atleast=1920x1080'}`);
  return (d.data || []).map((w) => ({ id: `wh-${w.id}`, url: w.path, vista: w.thumbs?.large || w.thumbs?.original, ancho: w.dimension_x, alto: w.dimension_y,
    titulo: texto, autor: '', licencia: 'Wallhaven', enlace: w.url, fuente: 'Wallhaven', colores: w.colors || [], favoritos: w.favorites || 0, tam: null }));
}

async function commons(texto, { pagina = 0, ancho = 1440 } = {}) {
  const busca = `${texto} filetype:bitmap filew:>1500`;
  const d = await pedirJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=40&gsroffset=${pagina * 40}`
    + `&gsrsearch=${q(busca)}&prop=imageinfo&iiprop=url|size|extmetadata|mime&iiurlwidth=640&iiextmetadatafilter=Artist|LicenseShortName|Assessments|ImageDescription`);
  const paginas = Object.values(d.query?.pages || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  return paginas.map((p) => {
    const i = p.imageinfo?.[0]; if (!i || !/image\/(jpeg|png|webp|tiff)/.test(i.mime)) return null;
    const m = i.extmetadata || {};
    const destacada = /featured|quality|valued/i.test(m.Assessments?.value || '');
    return { id: `cm-${p.pageid}`, url: i.url, vista: i.thumburl, ancho: i.width, alto: i.height, titulo: textoPlano(m.ImageDescription?.value).slice(0, 120) || p.title.replace(/^File:|\.\w+$/g, ''),
      autor: textoPlano(m.Artist?.value).slice(0, 80), licencia: m.LicenseShortName?.value || 'Libre', enlace: i.descriptionurl, fuente: 'Wikimedia Commons', destacada, tam: 'commons', ancho0: ancho };
  }).filter(Boolean);
}

async function openverse(texto, { pagina = 1 } = {}) {
  const d = await pedirJson(`https://api.openverse.org/v1/images/?q=${q(texto)}&page_size=40&page=${pagina}&size=large&mature=false&excluded_source=wikimedia`);
  return (d.results || []).filter((r) => r.url && (!r.width || Math.max(r.width, r.height) >= 1400)).map((r) => ({ id: `ov-${r.id}`, url: r.url, vista: r.thumbnail || r.url,
    ancho: r.width || 0, alto: r.height || 0, titulo: r.title || texto, autor: r.creator || '', licencia: `${(r.license || '').toUpperCase()} ${r.license_version || ''}`.trim(),
    enlace: r.foreign_landing_url, fuente: r.provider ? `Openverse · ${r.provider}` : 'Openverse', tam: null }));
}

async function nasa(texto) {
  const d = await pedirJson(`https://images-api.nasa.gov/search?q=${q(texto)}&media_type=image&page_size=30`);
  return (d.collection?.items || []).map((it) => {
    const m = it.data?.[0] || {}; const vista = it.links?.[0]?.href; if (!vista) return null;
    return { id: `na-${m.nasa_id}`, url: vista.replace(/~(thumb|medium|small)\.jpg$/, '~orig.jpg'), vista: vista.replace(/~thumb\.jpg$/, '~medium.jpg'), ancho: 0, alto: 0,
      titulo: m.title || texto, autor: m.photographer || m.center || 'NASA', licencia: 'Dominio público (NASA)', enlace: `https://images.nasa.gov/details/${m.nasa_id}`, fuente: 'NASA', tam: null };
  }).filter(Boolean);
}

async function artic(texto) {
  const d = await pedirJson(`https://api.artic.edu/api/v1/artworks/search?q=${q(texto)}&query[term][is_public_domain]=true&fields=id,title,image_id,artist_title,thumbnail&limit=24`);
  return (d.data || []).filter((a) => a.image_id).map((a) => ({ id: `ai-${a.id}`, url: `https://www.artic.edu/iiif/2/${a.image_id}/full/3000,/0/default.jpg`,
    vista: `https://www.artic.edu/iiif/2/${a.image_id}/full/600,/0/default.jpg`, ancho: a.thumbnail?.width || 0, alto: a.thumbnail?.height || 0, titulo: a.title, autor: a.artist_title || '',
    licencia: 'Dominio público', enlace: `https://www.artic.edu/artworks/${a.id}`, fuente: 'Art Institute of Chicago', tam: 'iiif' }));
}

async function cleveland(texto) {
  const d = await pedirJson(`https://openaccess-api.clevelandart.org/api/artworks/?q=${q(texto)}&has_image=1&cc0=1&limit=24`);
  return (d.data || []).map((a) => { const im = a.images?.print || a.images?.web; if (!im?.url) return null;
    return { id: `cl-${a.id}`, url: im.url, vista: a.images?.web?.url || im.url, ancho: Number(im.width) || 0, alto: Number(im.height) || 0, titulo: a.title, autor: a.creators?.[0]?.description || '',
      licencia: 'CC0', enlace: a.url, fuente: 'Cleveland Museum of Art', tam: null }; }).filter(Boolean);
}

/** Qué tan bien queda una imagen de fondo en esta pantalla (0 a 1): resolución, forma y si es «destacada». */
export function nota(img, pantalla) {
  const W = pantalla?.ancho || 1440; const H = pantalla?.alto || 3200;
  if (!img.ancho || !img.alto) return 0.45 + (img.destacada ? 0.2 : 0);
  const k = Math.min(img.ancho / W, img.alto / H); // ¿llega a la resolución de la pantalla?
  const resol = Math.min(1, k);
  const forma = Math.min(img.alto / img.ancho, H / W) / Math.max(img.alto / img.ancho, H / W); // vertical = 1
  return 0.55 * resol + 0.3 * (0.35 + 0.65 * forma) + (img.destacada ? 0.15 : 0) + Math.min(0.08, (img.favoritos || 0) / 5000);
}

/**
 * Buscar imágenes de lo que sea, en cualquier idioma («águila real», «ferrari 812», «Weihnachten»): se traduce con
 * Wikidata y se busca a la vez en todas las páginas. Devuelve las mejores primero (las que mejor quedan en esta pantalla).
 * fuentes: las páginas a usar (por defecto todas); pantalla: { ancho, alto } del móvil.
 */
export async function buscarImagenes(texto, { pantalla, fuentes = null, pagina = 1, idioma = 'es' } = {}) {
  const t = await traducir(texto, idioma).catch(() => ({ ingles: texto, todos: [texto], imagen: null }));
  const en = t.ingles || texto;
  const usar = (id) => !fuentes || fuentes.includes(id);
  const tareas = [
    usar('wallhaven') && wallhaven(en, { pagina }),
    usar('commons') && commons(t.local && t.local !== en ? `${en}|${t.local}` : en, { pagina: pagina - 1, ancho: pantalla?.ancho }),
    usar('openverse') && openverse(en, { pagina }),
    usar('nasa') && /espacio|space|galax|planet|nebul|luna|moon|mars|marte|tierra|earth|estrell|star|cohete|rocket|astron|nasa|aurora|eclips|cosmo|univers/i.test(`${texto} ${en}`) && nasa(en),
    usar('artic') && artic(en),
    usar('cleveland') && cleveland(en),
  ].filter(Boolean);
  const res = await Promise.allSettled(tareas);
  const listas = res.filter((r) => r.status === 'fulfilled').map((r) => r.value);
  let todas = sinRepetir(mezclar(listas));
  // La foto «oficial» de Wikidata (la del artículo de la Wikipedia) va primero
  if (t.imagen && pagina === 1) todas = sinRepetir([t.imagen, ...todas]);
  todas.forEach((i) => { i.nota = nota(i, pantalla); });
  const fallos = res.filter((r) => r.status === 'rejected').length;
  return { imagenes: todas.sort((a, b) => b.nota - a.nota), traduccion: t, fallos, total: tareas.length };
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
// Cada sonido: { id, url, titulo, autor, licencia, duracion (s), enlace, fuente, formato }
async function audioOpenverse(texto) {
  const d = await pedirJson(`https://api.openverse.org/v1/audio/?q=${q(texto)}&page_size=40&mature=false`);
  return (d.results || []).filter((r) => r.url).map((r) => ({ id: `oa-${r.id}`, url: r.url, titulo: r.title || texto, autor: r.creator || '',
    licencia: `${(r.license || '').toUpperCase()} ${r.license_version || ''}`.trim(), duracion: Math.round((r.duration || 0) / 1000), enlace: r.foreign_landing_url,
    fuente: r.provider ? `Openverse · ${r.provider}` : 'Openverse', formato: r.filetype || '' }));
}
async function audioCommons(texto) {
  const d = await pedirJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=30`
    + `&gsrsearch=${q(`${texto} filetype:audio`)}&prop=imageinfo&iiprop=url|mime|extmetadata&iiextmetadatafilter=Artist|LicenseShortName`);
  return Object.values(d.query?.pages || {}).map((p) => { const i = p.imageinfo?.[0]; if (!i) return null; const m = i.extmetadata || {};
    return { id: `ca-${p.pageid}`, url: i.url, titulo: p.title.replace(/^File:|\.\w+$/g, ''), autor: textoPlano(m.Artist?.value).slice(0, 60), licencia: m.LicenseShortName?.value || 'Libre',
      duracion: 0, enlace: i.descriptionurl, fuente: 'Wikimedia Commons', formato: (i.mime || '').split('/')[1] || '' }; }).filter(Boolean);
}
/** Buscar sonidos (tonos, notificaciones, alarmas) de lo que sea, en cualquier idioma. Los cortos primero. */
export async function buscarSonidos(texto, { tipo = 'llamada' } = {}) {
  const t = await traducir(texto, 'es').catch(() => ({ ingles: texto }));
  const en = t.ingles || texto;
  const res = await Promise.allSettled([audioOpenverse(en), audioCommons(en)]);
  const l = mezclar(res.filter((r) => r.status === 'fulfilled').map((r) => r.value));
  const ideal = { llamada: 25, notificacion: 3, alarma: 30 }[tipo] || 20;
  return l.sort((a, b) => Math.abs((a.duracion || ideal * 2) - ideal) - Math.abs((b.duracion || ideal * 2) - ideal));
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
