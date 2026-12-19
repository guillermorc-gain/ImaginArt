// Crear temas: de una imagen salen 5 versiones (fiel, vivo, noche, pastel y duotono), cada una con sus colores, su
// filtro para el fondo, su pack de iconos y su letra. De un texto («navidad», «ferrari 812», «águila real») se buscan las
// mejores fotos en todas las páginas y de cada una salen sus 5 versiones.
// Y la app crea temas sola: con los próximos eventos, con lo que más te gusta (lo aprende de lo que buscas, guardas y
// aplicas) y con lo que más se aplica en la galería de todos.

import { miniatura } from './nativo.js';
import { paletaDeImagen, cincoVersiones, desdeColor, hexALch } from './color.js';
import { buscarImagenes } from './fuentes.js';
import { proximos, INSPIRACION, EVENTOS, letraPara } from './eventos.js';

export const nuevoId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// Lo que le va a cada versión si el tema no dice otra cosa
const POR_VARIANTE = {
  fiel: { iconos: { coleccion: 'ph', estilo: 'relleno', forma: 'squircle' }, letra: 'montserrat' },
  vivo: { iconos: { coleccion: 'solar', estilo: 'duo', forma: 'circulo' }, letra: 'rubik' },
  noche: { iconos: { coleccion: 'tabler', estilo: 'neon', forma: 'redondeado' }, letra: 'exo-2' },
  pastel: { iconos: { coleccion: 'ph', estilo: 'relleno', forma: 'flor' }, letra: 'quicksand' },
  duotono: { iconos: { coleccion: 'lucide', estilo: 'linea', forma: 'ninguna' }, letra: 'inter' },
};
const FAMILIA = (id) => String(id || '').split('-').map((p) => (/^\d/.test(p) ? p : p[0]?.toUpperCase() + p.slice(1))).join(' ');

// ---------- Lo que te gusta (se aprende solo) ----------
const CLAVE_GUSTOS = 'imaginart-gustos';
export function gustos() {
  try { return { palabras: {}, variantes: {}, formas: {}, letras: {}, colecciones: {}, tonos: {}, usadas: [], ...JSON.parse(localStorage.getItem(CLAVE_GUSTOS) || '{}') }; }
  catch { return { palabras: {}, variantes: {}, formas: {}, letras: {}, colecciones: {}, tonos: {}, usadas: [] }; }
}
const guardarGustos = (g) => { try { localStorage.setItem(CLAVE_GUSTOS, JSON.stringify(g)); } catch { /* sin sitio */ } };
/**
 * Apunta lo que has hecho con un tema o una búsqueda: 'buscar' (1), 'ver' (1), 'guardar' (3), 'aplicar' (5), 'gusta' (4).
 * Pesa más lo reciente: lo antiguo se va olvidando poco a poco.
 */
export function aprender(que, { texto = '', tema = null } = {}) {
  const g = gustos(); const p = { buscar: 1, ver: 1, guardar: 3, aplicar: 5, gusta: 4, quitar: -3 }[que] || 1;
  const sumar = (m, k, n = p) => { if (!k) return; m[k] = Math.max(0, (m[k] || 0) * 0.97 + n); };
  for (const w of String(texto || tema?.busqueda || '').toLowerCase().split(/[,;]+/).map((x) => x.trim()).filter((x) => x.length > 2)) sumar(g.palabras, w);
  if (tema) {
    sumar(g.variantes, tema.variante); sumar(g.formas, tema.iconos?.forma); sumar(g.letras, tema.letra?.id); sumar(g.colecciones, tema.iconos?.coleccion);
    if (tema.colores?.primario) sumar(g.tonos, String(Math.round(hexALch(tema.colores.primario)[2] / 30) * 30));
    for (const e of tema.etiquetas || []) sumar(g.palabras, e.toLowerCase(), p / 2);
  }
  guardarGustos(g);
  return g;
}
const mejores = (m, n = 3) => Object.entries(m || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);

/** El pack de iconos de una versión, a tu gusto si ya se sabe (y con lo que más se aplica en la galería). */
function iconosPara(variante, base, estilos) {
  const g = gustos(); const v = { ...POR_VARIANTE[variante].iconos, ...(base || {}) };
  // La forma que más usas, en la versión fiel (las otras mantienen su carácter)
  const forma = mejores(g.formas, 1)[0] || estilos?.formas?.[0];
  if (variante === 'fiel' && forma && forma !== 'ninguna') v.forma = forma;
  return v;
}

/** Un tema completo de una versión. */
function montar({ version, img, paleta, texto, etiquetas, evento, letra, iconos, origen, sonido, estilos }) {
  const v = version.variante;
  const l = letra || letraPara(texto || '') || (evento && evento.letra) || POR_VARIANTE[v].letra;
  const lv = v === 'duotono' && !letra && !evento ? 'inter' : l;
  return {
    id: nuevoId(), version: 1, variante: v, nombre: `${(texto || evento?.nombre || img?.titulo || 'Mi tema').replace(/^./, (c) => c.toUpperCase())} · ${version.nombre}`,
    descripcion: version.descripcion, busqueda: texto || '', etiquetas: [...new Set([...(etiquetas || []), ...(evento ? [evento.nombre] : []), v])].slice(0, 8),
    origen, evento: evento?.id || '', creado: Date.now(),
    fondo: img ? { url: img.url, vista: img.vista || img.url, ancho: img.ancho || 0, alto: img.alto || 0, tam: img.tam || null, titulo: img.titulo || '', autor: img.autor || '',
      licencia: img.licencia || '', enlace: img.enlace || '', fuente: img.fuente || '', local: img.local || '', foco: img.foco || { x: 0.5, y: 0.5 }, filtro: version.filtro } : null,
    colores: version.colores,
    paleta: (paleta || []).slice(0, 6).map((c) => c.hex),
    iconos: iconosPara(v, iconos, estilos),
    letra: { id: lv, familia: FAMILIA(lv) },
    sonido: sonido || (evento ? { busca: evento.sonido } : texto ? { busca: `${texto} notification` } : null),
  };
}

/** Las 5 versiones de un tema a partir de una imagen ({ url, vista, ancho, alto, titulo… } de fuentes.js, o una foto tuya). */
export async function cincoTemas(img, { texto = '', etiquetas = [], evento = null, letra = null, iconos = null, origen = 'imagen', estilos = null } = {}) {
  const mini = await miniatura(img.vista || img.url, 200);
  const p = await paletaDeImagen(mini);
  return cincoVersiones(p).map((version) => montar({ version, img, paleta: p.colores, texto, etiquetas, evento, letra, iconos, origen, estilos }));
}

/** Las 5 versiones de un tema sin foto: de un color (fondo de degradado). */
export function temasDeColor(hex, { texto = 'Mi color' } = {}) {
  return desdeColor(hex).map((version) => montar({ version, img: null, paleta: [], texto, origen: 'color' }));
}

/** Buscar fotos para un tema de lo que sea: las mejores (las que quedan mejor en esta pantalla), sin repetir. */
export async function ideasDe(texto, { pantalla, fuentes, pagina = 1 } = {}) {
  aprender('buscar', { texto });
  return buscarImagenes(texto, { pantalla, fuentes, pagina });
}

// ---------- Crear sola ----------
const CLAVE_AUTO = 'imaginart-auto';
/** Lo que se va a buscar para crear temas nuevos: próximos eventos, lo que te gusta y algo nuevo para descubrir. */
export function queCrear(n = 4, estilos = null) {
  const g = gustos(); const res = [];
  for (const e of proximos(30).slice(0, 2)) res.push({ texto: e.busca, nombre: e.nombre, evento: EVENTOS.find((x) => x.id === e.id), motivo: e.ahora ? `Es ${e.nombre}` : `${e.nombre} en ${e.dentro} días` });
  for (const p of mejores(g.palabras, 2)) {
    // Lo que te gusta, con un giro: el mismo tema de otra categoría de inspiración o con otro estilo
    const giro = ['night', 'minimalist', 'aesthetic', 'wallpaper 4k', 'neon', 'golden hour'][Math.floor(Math.random() * 6)];
    res.push({ texto: `${p} ${giro}`, nombre: p, motivo: `Porque te gusta «${p}»` });
  }
  // Lo que más se aplica en la galería de todos
  for (const e of (estilos?.palabras || []).slice(0, 1)) res.push({ texto: e, nombre: e, motivo: 'Lo que más se aplica en la galería' });
  const cat = INSPIRACION[Math.floor(Math.random() * INSPIRACION.length)];
  const idea = cat.ideas[Math.floor(Math.random() * cat.ideas.length)];
  res.push({ texto: idea, nombre: idea, motivo: `Para descubrir: ${cat.nombre}`, letra: cat.letra, iconos: { coleccion: cat.iconos } });
  const vistos = new Set();
  return res.filter((r) => { const k = r.texto.toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, n);
}

/**
 * Crea temas nuevos ella sola (una vez al día, al abrir la app): de cada búsqueda de queCrear() coge la mejor foto que
 * no haya usado antes y hace sus 5 versiones. Devuelve [{ motivo, temas }].
 */
export async function crearSola({ pantalla, fuentes, estilos, forzar = false, max = 3 } = {}) {
  let est = {}; try { est = JSON.parse(localStorage.getItem(CLAVE_AUTO) || '{}'); } catch { /* nada */ }
  if (!forzar && est.en && Date.now() - est.en < 20 * 3_600_000) return null;
  const g = gustos(); const usadas = new Set(g.usadas || []);
  const res = [];
  for (const q of queCrear(max + 1, estilos).slice(0, max)) {
    try {
      const { imagenes } = await buscarImagenes(q.texto, { pantalla, fuentes });
      const img = imagenes.find((i) => !usadas.has(i.id) && (i.nota || 0) > 0.55) || imagenes.find((i) => !usadas.has(i.id));
      if (!img) continue;
      usadas.add(img.id);
      const temas = await cincoTemas(img, { texto: q.nombre, evento: q.evento, letra: q.letra, iconos: q.iconos, origen: 'auto', etiquetas: [q.nombre], estilos });
      res.push({ motivo: q.motivo, temas });
    } catch { /* esa búsqueda no ha salido: las demás sí */ }
  }
  g.usadas = [...usadas].slice(-400); guardarGustos(g);
  try { localStorage.setItem(CLAVE_AUTO, JSON.stringify({ en: Date.now() })); } catch { /* nada */ }
  return res;
}
