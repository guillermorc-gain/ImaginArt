// Crear temas: de una imagen salen 5 versiones (fiel, vivo, noche, pastel y duotono), cada una con sus colores, su
// filtro para el fondo, su pack de iconos y su letra. De un texto («navidad», «ferrari 812», «águila real») se buscan las
// mejores fotos en todas las páginas y de cada una salen sus 5 versiones.
// Y la app crea temas sola: con los próximos eventos, con lo que más te gusta (lo aprende de lo que buscas, guardas y
// aplicas) y con lo que más se aplica en la galería de todos.

import { miniatura } from './nativo.js';
import { paletaDeImagen, cincoVersiones, desdeColor, hexALch } from './color.js';
import { buscarImagenes, buscarIconos, vistaDe } from './fuentes.js';
import { motivoDe, motivo } from './motivos.js';
import { proximos, EVENTOS, letraPara } from './eventos.js';
import { INSPIRACION, ideasPara, temaDe, barajar } from './ideas.js';

export const nuevoId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// Lo que le va a cada versión si el tema no dice otra cosa. Hay varios para cada una y la foto decide cuál: dos temas
// distintos no salen con los mismos iconos y la misma letra.
const POR_VARIANTE = {
  fiel: { iconos: [['ph', 'relleno', 'squircle'], ['fluent', 'relleno', 'redondeado'], ['ri', 'relleno', 'circulo'], ['ph', 'cristal', 'squircle']], letras: ['montserrat', 'raleway', 'josefin-sans', 'playfair-display', 'outfit'] },
  vivo: { iconos: [['solar', 'duo', 'circulo'], ['ph', 'duo', 'gota'], ['ri', 'relleno', 'hexagono'], ['solar', 'duo', 'flor']], letras: ['rubik', 'righteous', 'bebas-neue', 'comfortaa', 'poppins'] },
  noche: { iconos: [['tabler', 'neon', 'redondeado'], ['lucide', 'linea', 'circulo'], ['tabler', 'neon', 'circulo'], ['solar', 'cristal', 'squircle']], letras: ['exo-2', 'space-grotesk', 'rajdhani', 'oswald', 'orbitron'] },
  pastel: { iconos: [['ph', 'relleno', 'flor'], ['fluent', 'relleno', 'hoja'], ['solar', 'relleno', 'squircle'], ['ph', 'duo', 'circulo']], letras: ['quicksand', 'nunito', 'fredoka', 'comfortaa', 'lora'] },
  duotono: { iconos: [['lucide', 'linea', 'ninguna'], ['ph', 'relleno', 'ninguna'], ['ri', 'linea', 'circulo'], ['mdi', 'linea', 'squircle']], letras: ['inter', 'space-grotesk', 'cinzel', 'raleway', 'abril-fatface'] },
};
const cualToca = (lista, clave) => barajar(lista, clave)[0];
const RELOJ_DE = { fiel: 'lineas', vivo: 'grueso', noche: 'tecno', pastel: 'fino', duotono: 'vertical' };
// En cada versión, el color de reloj que le va
const COLOR_RELOJ = { fiel: 'blanco', vivo: 'acento', noche: 'acento', pastel: 'blanco', duotono: 'prim' };
export const FAMILIA = (id) => String(id || '').split('-').map((p) => (/^\d/.test(p) ? p : p[0]?.toUpperCase() + p.slice(1))).join(' ');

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
const NO_SON_TEMAS = new Set([...Object.keys(POR_VARIANTE), 'mi foto', 'mi color', 'foto compartida', 'mi tema']);
const mejores = (m, n = 3) => Object.entries(m || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);

/** El pack de iconos de una versión, a tu gusto si ya se sabe (y con lo que más se aplica en la galería). */
function iconosPara(variante, base, estilos, clave) {
  const [coleccion, estilo, forma0] = cualToca(POR_VARIANTE[variante].iconos, clave);
  const g = gustos(); const v = { coleccion, estilo, forma: forma0, ...(['fiel', 'vivo'].includes(variante) ? base || {} : {}) };
  // La forma que más usas, en la versión fiel (las otras mantienen su carácter)
  const forma = mejores(g.formas, 1)[0] || estilos?.formas?.[0];
  if (variante === 'fiel' && forma && forma !== 'ninguna') v.forma = forma;
  return v;
}

/** Un tema completo de una versión. */
function montar({ version, img, paleta, texto, etiquetas, evento, letra, iconos, origen, sonido, estilos, nombres }) {
  const v = version.variante;
  const clave = `${img?.id || img?.url || texto}${v}`;
  // Si el tema tiene dibujos suyos (Navidad: regalos, campanas…), los iconos, el reloj y los sonidos van con él
  const mot = nombres?.length ? '' : motivoDe(evento ? { evento: evento.id, busqueda: texto || evento.nombre } : texto) || motivoDe((etiquetas || [])[0]); const m = motivo(mot);
  const ic = iconosPara(v, iconos, estilos, clave);
  if (m) Object.assign(ic, { motivo: mot, dibujos: 'tema', forma: m.formas[v === 'pastel' || v === 'duotono' ? 1 : 0] || ic.forma, ...(ic.estilo === 'neon' || ic.estilo === 'linea' ? { estilo: v === 'noche' ? 'neon' : 'cristal' } : {}) });
  else if (nombres?.length) Object.assign(ic, { nombres, dibujos: 'tema' });
  // La letra del tema (la de Navidad, la de un Ferrari…) en las dos primeras; las demás, cada una con la suya
  const lv = (['fiel', 'vivo'].includes(v) && (letra || (evento && evento.letra) || letraPara(texto || ''))) || cualToca(POR_VARIANTE[v].letras, clave);
  return {
    id: nuevoId(), version: 1, variante: v, nombre: `${(texto || evento?.nombre || img?.titulo || 'Mi tema').replace(/^./, (c) => c.toUpperCase())} · ${version.nombre}`,
    descripcion: version.descripcion, busqueda: texto || '', etiquetas: [...new Set([...(etiquetas || []), ...(evento ? [evento.nombre] : []), v])].slice(0, 8),
    origen, evento: evento?.id || '', creado: Date.now(),
    fondo: img ? { url: img.url, vista: vistaDe(img), ancho: img.ancho || 0, alto: img.alto || 0, tam: img.tam || null, titulo: img.titulo || '', autor: img.autor || '',
      licencia: img.licencia || '', enlace: img.enlace || '', fuente: img.fuente || '', local: img.local || '', foco: img.foco || { x: 0.5, y: 0.5 }, filtro: version.filtro } : null,
    colores: version.colores,
    paleta: (paleta || []).slice(0, 6).map((c) => c.hex),
    iconos: ic, motivo: mot,
    reloj: { estilo: (m && ['fiel', 'vivo'].includes(v) ? m.reloj : RELOJ_DE[v]) || 'lineas', color: COLOR_RELOJ[v] || 'blanco', adorno: !!m },
    letra: { id: lv, familia: FAMILIA(lv) },
    sonido: sonido || (evento ? { busca: evento.sonido } : texto ? { busca: texto } : null),
  };
}

/** Los dibujos de lo que no está en motivos.js («pirata»), buscados en Fluent Emoji: hacen falta varios para que no se repitan. */
const dibujosBuscados = new Map();
function dibujosPara(texto) {
  if (!dibujosBuscados.has(texto)) dibujosBuscados.set(texto, Promise.race([buscarIconos(texto, { prefijo: 'fluent-emoji-flat', limite: 24 }), new Promise((ok) => { setTimeout(() => ok([]), 5000); })])
    .then((l) => l.map((x) => x.split(':')[1]).filter((n) => n && !/-(light|medium|dark|medium-light|medium-dark)$/.test(n))).then((l) => (l.length > 3 ? l.slice(0, 16) : null)).catch(() => null));
  return dibujosBuscados.get(texto);
}

/** Las 5 versiones de un tema a partir de una imagen ({ url, vista, ancho, alto, titulo… } de fuentes.js, o una foto tuya). */
export async function cincoTemas(img, { texto = '', etiquetas = [], evento = null, letra = null, iconos = null, origen = 'imagen', estilos = null, detalleMinimo = 0 } = {}) {
  const mini = await miniatura(vistaDe(img), 200);
  const p = await paletaDeImagen(mini);
  if (p.detalle < detalleMinimo) throw new Error('Es un dibujo demasiado simple');
  const nombres = texto && origen !== 'foto' && !motivoDe(evento?.id || texto) && !motivoDe(etiquetas[0]) ? await dibujosPara(texto) : null;
  // Si no se ha elegido a mano, la parte de la foto con más cosas que ver
  if (!img.foco) img = { ...img, foco: p.foco };
  return cincoVersiones(p).map((version) => montar({ version, img, paleta: p.colores, texto, etiquetas, evento, letra, iconos, origen, estilos, nombres }));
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
/**
 * Los grupos de temas que toca crear: un evento de estos días, lo que te gusta, lo que más se usa y algo por descubrir.
 * Cada grupo lleva varias escenas distintas del mismo tema (no la misma foto con cinco filtros).
 */
export function queCrear(n = 3, estilos = null) {
  const g = gustos(); const res = []; const azar = Math.random().toString(36);
  const de = (nombre) => { const usadas = new Set(g.ideas || []); const l = ideasPara(nombre, 20, azar); return [...l.filter((i) => !usadas.has(i)), ...l.filter((i) => usadas.has(i))].slice(0, 8); };
  const ev = barajar(proximos(21).filter((e) => temaDe(e.nombre) || e.dentro < 5), azar)[0];
  if (ev) res.push({ nombre: ev.nombre, evento: EVENTOS.find((x) => x.id === ev.id), motivo: ev.ahora ? `Es ${ev.nombre}` : `${ev.nombre}, en ${ev.dentro} ${ev.dentro === 1 ? 'día' : 'días'}` });
  const gusta = barajar(mejores(g.palabras, 12).filter((p) => !NO_SON_TEMAS.has(p)).slice(0, 5), azar)[0];
  if (gusta) res.push({ nombre: gusta, motivo: `Porque te gusta «${gusta}»` });
  const cat = barajar(INSPIRACION, azar);
  res.push({ nombre: cat[0].nombre, motivo: `Para descubrir: ${cat[0].nombre}`, iconos: { coleccion: cat[0].iconos } });
  const popular = (estilos?.palabras || []).find((p) => !NO_SON_TEMAS.has(String(p).toLowerCase()));
  if (popular) res.push({ nombre: popular, motivo: 'Lo que más se aplica en la galería' });
  res.push({ nombre: cat[1].nombre, motivo: `Para descubrir: ${cat[1].nombre}`, iconos: { coleccion: cat[1].iconos } });
  const vistos = new Set();
  return res.filter((r) => { const k = temaDe(r.nombre)?.id || r.nombre.toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, n).map((r) => ({ ...r, ideas: de(r.nombre) }));
}

/**
 * Crea temas nuevos ella sola (una vez al día, al abrir la app): de cada grupo de queCrear(), 5 temas con 5 escenas
 * distintas, cada uno con sus colores, sus iconos y su letra. Descarta dibujos planos y fotos ya usadas.
 * alCrear: se llama con cada grupo en cuanto está listo. Devuelve [{ v: 2, motivo, temas }].
 */
export async function crearSola({ pantalla, fuentes, estilos, forzar = false, max = 3, alCrear = null } = {}) {
  let est = {}; try { est = JSON.parse(localStorage.getItem(CLAVE_AUTO) || '{}'); } catch { /* nada */ }
  if (!forzar && est.v === 2 && est.en && Date.now() - est.en < 20 * 3_600_000) return null;
  const usadas = new Set(gustos().usadas || []); const res = []; const ideasUsadas = [];
  const variantes = Object.keys(POR_VARIANTE);
  for (const q of queCrear(max, estilos)) {
    const temas = [];
    for (const idea of q.ideas) {
      if (temas.length >= variantes.length) break;
      try {
        const { imagenes } = await buscarImagenes(idea, { pantalla, fuentes, ligera: true });
        for (const img of imagenes.filter((i) => !usadas.has(i.id) && (i.nota || 0) > 0.5).slice(0, 3)) {
          usadas.add(img.id);
          try {
            const cinco = await cincoTemas(img, { texto: idea, evento: q.evento, iconos: q.iconos, origen: 'auto', etiquetas: [q.nombre], estilos, detalleMinimo: 0.4 });
            temas.push({ ...cinco[temas.length], nombre: idea }); ideasUsadas.push(idea); break;
          } catch { /* dibujo plano o no se descarga: la siguiente */ }
        }
      } catch { /* esa idea no ha salido: la siguiente */ }
    }
    if (temas.length < 2) continue;
    const grupo = { v: 2, motivo: q.motivo, temas }; res.push(grupo); alCrear?.(grupo);
  }
  const g = gustos(); g.usadas = [...usadas].slice(-400); g.ideas = [...(g.ideas || []), ...ideasUsadas].slice(-80); guardarGustos(g);
  if (res.length) { try { localStorage.setItem(CLAVE_AUTO, JSON.stringify({ en: Date.now(), v: 2 })); } catch { /* nada */ } }
  return res;
}
