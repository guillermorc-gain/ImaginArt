// ImaginArt: temas, fondos, iconos, letras y sonidos para el móvil, creados de cualquier foto o de lo que escribas.
import * as nativo from './nativo.js';
import * as nube from './nube.js';
import * as galeria from './galeria.js';
import ManagerStats from './manager-stats.js';
import ManagerPuerta from './manager-puerta.js';
import { APP, NOMBRE, REPO, SERVICIO } from './config.js';
import { filtroCss, lch, hexALch, VARIANTES, contraste } from './color.js';
import { urlPara, vistaDe, buscarSonidos, sonidosIncluidos, letras as todasLetras, archivosLetra, cssLetra, coleccionesIconos, paginas, PAGINAS } from './fuentes.js';
import { proximos, EVENTOS, seLeeBien } from './eventos.js';
import { INSPIRACION, ideasPara, temaDe, eventoDe, barajar } from './ideas.js';
import { dibujar, PACKS, FORMAS, ESTILOS } from './iconos.js';
import { marcaDe, queSeCambia } from './marcas.js';
import { buscarImagenes } from './fuentes.js';
import { cincoTemas, ideasDe, crearSola, aprender, gustos, nuevoId, temasDeColor } from './creador.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ahora = () => Date.now();
const leerLocal = (k, d) => { try { const v = localStorage.getItem(`imaginart-${k}`); return v === null ? d : JSON.parse(v); } catch { return d; } };
const guardarLocal = (k, v) => { try { localStorage.setItem(`imaginart-${k}`, JSON.stringify(v)); } catch { /* sin sitio */ } };
function toast(t, ms = 3200) { const e = $('#toast'); e.textContent = t; e.classList.add('ve'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('ve'), ms); }

const AJUSTES_BASE = {
  apariencia: 'sistema', coloresDelTema: true, autoCrear: true, compartirAuto: true, copiaAuto: true, fuentes: null,
  inicio: { columnas: 4, nombres: true, tamano: 1, dock: true, iconosEn: 'ambos', reloj: true }, actualizado: 0,
};
const conBase = (a) => ({ ...AJUSTES_BASE, ...a, inicio: { ...AJUSTES_BASE.inicio, ...a?.inicio } });
const st = {
  pestana: leerLocal('pestana', 'inicio'), ajustes: conBase(leerLocal('ajustes', {})), hoja: null, version: null, movil: null,
  mis: leerLocal('mis', []), auto: leerLocal('autoTemas', []).filter((g) => g.v === 2), // los de antes eran la misma foto cinco veces
  aplicado: leerLocal('aplicado', null), galeria: [], galeriaOrden: 'aplicado', estilos: null,
  busqueda: { texto: '', imagenes: [], cargando: false, pagina: 1, para: 'crear' }, fondos: { texto: '', imagenes: [], cargando: false, pagina: 1 },
  apps: null, iconosHechos: new Map(), colecciones: null, letras: { lista: null, texto: '', cat: '', alfabeto: 'latin', muestra: 'ImaginArt 12:45', pagina: 1 },
  semilla: new Date().toDateString(), fondosPuestos: leerLocal('fondosPuestos', {}),
  sonidos: { texto: '', lista: [], propios: [], tipo: '', cargando: false, actuales: null, sonando: '' }, nueva: null, esperandoNavegador: false, errorEntrar: '', ocupado: '',
};

// ---------- Apariencia de la app: la del tema aplicado o la de siempre ----------
const BASE_OSCURO = { modo: 'oscuro', primario: '#8B7BFF', secundario: '#FF7AC6', acento: '#3EE6C1', fondo: '#0E0C1A', superficie: '#1A1730', texto: '#F4F2FF', textoSuave: '#B9B4D6', sobrePrimario: '#FFFFFF' };
const BASE_CLARO = { modo: 'claro', primario: '#6A55F5', secundario: '#E0489F', acento: '#0FA88A', fondo: '#F7F6FD', superficie: '#FFFFFF', texto: '#1C1830', textoSuave: '#5E5878', sobrePrimario: '#FFFFFF' };
function aplicarApariencia() {
  const a = st.ajustes.apariencia;
  const oscuro = a === 'oscuro' || (a === 'sistema' && matchMedia('(prefers-color-scheme: dark)').matches);
  let c = oscuro ? BASE_OSCURO : BASE_CLARO;
  const t = st.aplicado?.partes?.colores && st.ajustes.coloresDelTema ? st.aplicado.tema?.colores : null;
  if (t) c = { ...c, ...t };
  const r = document.documentElement.style;
  for (const [k, v] of Object.entries({ prim: c.primario, sec: c.secundario, acento: c.acento, fondo: c.fondo, sup: c.superficie, texto: c.texto, suave: c.textoSuave, sobre: c.sobrePrimario })) r.setProperty(`--${k}`, v);
  r.setProperty('--linea', c.modo === 'claro' ? 'rgba(20,16,40,.1)' : 'rgba(255,255,255,.09)');
  document.documentElement.dataset.modo = c.modo;
  const letra = st.aplicado?.partes?.letra ? st.aplicado.tema?.letra : null;
  if (seLeeBien(letra?.id)) { cargarLetra(letra.id, letra.familia); r.setProperty('--letra-titulos', `'${letra.familia}'`); } else r.removeProperty('--letra-titulos');
  nativo.tema(c.modo === 'oscuro', c.fondo);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', aplicarApariencia);

function cambiarAjuste(k, v) {
  st.ajustes = { ...st.ajustes, [k]: v, actualizado: ahora() };
  guardarLocal('ajustes', st.ajustes);
  if (['apariencia', 'coloresDelTema'].includes(k)) aplicarApariencia();
  if (k === 'inicio') enviarAjustesInicio();
  copiaPronto();
}

// ---------- Letras: se cargan en la página según se van viendo ----------
const letrasCargadas = new Set();
function cargarLetra(id, familia, peso = 400) {
  if (!id || letrasCargadas.has(`${id}-${peso}`)) return;
  letrasCargadas.add(`${id}-${peso}`);
  const s = document.createElement('style'); s.textContent = cssLetra(id, familia, peso); document.head.appendChild(s);
}

// ---------- El móvil ----------
const pantalla = () => ({ ancho: st.movil?.ancho || 1440, alto: st.movil?.alto || 3200 });
const proporcion = () => { const p = pantalla(); return `${Math.min(p.ancho, p.alto)} / ${Math.max(p.ancho, p.alto)}`; };

// ---------- Copia de seguridad ----------
let temporizadorCopia = null;
function copiaPronto() {
  if (!st.ajustes.copiaAuto || !nube.haySesion()) return;
  clearTimeout(temporizadorCopia);
  temporizadorCopia = setTimeout(() => galeria.guardarAjustes(st.ajustes, gustos()).catch(() => {}), 4000);
}
async function hacerCopia() {
  st.ocupado = 'copia'; pintarHoja();
  try {
    await galeria.guardarAjustes(st.ajustes, gustos());
    for (const t of st.mis) await galeria.guardarMio(t);
    st.ajustes = { ...st.ajustes, ultimaCopia: ahora() }; guardarLocal('ajustes', st.ajustes);
    toast(`Copia hecha: ${st.mis.length} temas y tus ajustes`);
  } catch (e) { toast(`No se pudo hacer la copia: ${e.message}`); }
  st.ocupado = ''; pintarHoja();
}
async function restaurarCopia(silencioso = false) {
  try {
    const [d, temas] = await Promise.all([galeria.leerAjustes(), galeria.misTemas()]);
    if (d?.ajustes && (d.ajustes.actualizado || 0) > (st.ajustes.actualizado || 0)) { st.ajustes = conBase(d.ajustes); guardarLocal('ajustes', st.ajustes); }
    if (d?.gustos && !leerLocal('gustos', null)) guardarLocal('gustos', d.gustos);
    const ids = new Set(st.mis.map((t) => t.id));
    const nuevos = temas.filter((t) => !ids.has(t.id));
    if (nuevos.length) { st.mis = [...st.mis, ...nuevos].sort((a, b) => (b.creado || 0) - (a.creado || 0)); guardarLocal('mis', st.mis); }
    if (!silencioso) toast(nuevos.length ? `Recuperados ${nuevos.length} temas de tu copia` : 'Ya tenías todo lo de tu copia');
    aplicarApariencia(); pintar();
  } catch (e) { if (!silencioso) toast(`No se pudo leer tu copia: ${e.message}`); }
}

// ---------- Temas guardados ----------
function guardarTema(t, avisar = true) {
  const i = st.mis.findIndex((x) => x.id === t.id);
  const nuevo = { ...t, guardado: ahora() };
  if (i >= 0) st.mis[i] = nuevo; else st.mis.unshift(nuevo);
  guardarLocal('mis', st.mis.slice(0, 300));
  aprender('guardar', { tema: t });
  ManagerStats.evento('tema_guardado', { v: t.variante });
  if (nube.haySesion()) galeria.guardarMio(nuevo).catch(() => {});
  if (avisar) toast('Guardado en «Mis temas» (y en tu copia de la nube)');
}
function borrarTema(id) {
  aprender('quitar', { tema: st.mis.find((t) => t.id === id) });
  st.mis = st.mis.filter((t) => t.id !== id); guardarLocal('mis', st.mis);
  galeria.borrarMio(id).catch(() => {});
}

// ---------- Aplicar ----------
async function iconosDelTema(t, colores = t.colores) {
  const apps = await misApps();
  const pack = { ...t.iconos };
  const iconos = {};
  for (const a of apps) iconos[a.paquete] = await dibujar(a, pack, colores);
  return iconos;
}
/**
 * Pone un fondo. Si esa versión de la foto no se puede descargar, prueba con las otras (la original y la de vista
 * previa grande): solo falla si no va ninguna.
 */
async function ponerFondoSeguro(f, { donde = 'ambos', filtro = null } = {}) {
  const local = f.local && !/^https?:/.test(f.url);
  const { ancho, alto } = pantalla();
  const urls = local ? [f.url] : [...new Set([urlPara(f, ancho, alto), /\.tiff?$/i.test(f.url) ? '' : f.url, urlPara(f, ancho, Math.round(alto * 0.55)), vistaDe(f, true), vistaDe(f)].filter(Boolean))];
  let error = null;
  for (const url of urls) {
    try {
      await nativo.ponerFondo({ url, donde, foco: f.foco, zoom: f.zoom || 1, filtro });
      const puesto = { vista: vistaDe(f, true), url: f.url, ancho: f.ancho, foco: f.foco, filtro };
      st.fondosPuestos = { ...st.fondosPuestos, ...(donde !== 'bloqueo' ? { inicio: puesto } : {}), ...(donde !== 'inicio' ? { bloqueo: puesto } : {}) };
      guardarLocal('fondosPuestos', st.fondosPuestos);
      return;
    } catch (e) { error = e; }
  }
  ManagerStats.fallo(error, 'fondo');
  throw new Error(/HTTP|conexi/i.test(error?.message) ? 'la página de la foto no la deja descargar: prueba con otra' : error?.message || 'no se pudo');
}
const PARTES = [['fondo', 'Fondo de pantalla'], ['colores', 'Colores'], ['iconos', 'Iconos'], ['letra', 'Letra'], ['sonido', 'Sonido de notificación'], ['tono', 'Tono de llamada'], ['despertador', 'Alarma']];
// Los sonidos de un tema: parte de la hoja → tipo de sonido del móvil
const SONIDOS_TEMA = [['sonido', 'notificacion', 'Sonido de notificación'], ['tono', 'llamada', 'Tono de llamada'], ['despertador', 'alarma', 'Alarma']];
const opcionesDeSonido = new Map();
const palabrasDeSonido = (t) => t.sonido?.busca || t.busqueda || t.nombre || '';
/** Los sonidos que le van a un tema para un tipo, el mejor primero (de los que van en la app: siempre se pueden oír y poner). */
function sonidosPara(t, tipo) {
  const q = palabrasDeSonido(t); const k = `${tipo}|${q}`;
  if (!opcionesDeSonido.has(k)) opcionesDeSonido.set(k, (async () => {
    const delTipo = (l) => l.filter((s) => s.tipo === tipo);
    const van = delTipo(await buscarSonidos(`${q} ${temaDe(t.busqueda || t.nombre)?.en || ''}`, { tipo, soloIncluidos: true }));
    return [...van, ...barajar(delTipo(await sonidosIncluidos()), q).filter((s) => !van.includes(s))];
  })().then((l) => { if (!l.length) opcionesDeSonido.delete(k); return l; }));
  return opcionesDeSonido.get(k);
}
/** El sonido que se pondrá (el mismo que se oye en la muestra): el que se haya elegido o el que mejor le va. */
async function sonidoDelTema(t, tipo) {
  const l = await sonidosPara(t, tipo);
  return l.find((s) => s.id === t.sonidos?.[tipo]) || l[0] || null;
}
async function aplicar(t, partesPedidas) {
  const partes = { ...partesPedidas };
  const pasos = []; const fallos = [];
  const paso = (txt) => { st.ocupado = txt; pintarHoja(); };
  try {
    if (!leerLocal('fondoOriginal', false) && partes.fondo) { const r = await nativo.guardarFondoOriginal(); guardarLocal('fondoOriginal', !!r?.ok || 'fabrica'); }
    if (partes.fondo && t.fondo) {
      paso('Poniendo el fondo a la medida de tu pantalla…');
      try {
        await ponerFondoSeguro(t.fondo, { donde: partes.donde || 'ambos', filtro: t.fondo.filtro });
        pasos.push('fondo');
      } catch (e) { partes.fondo = false; fallos.push(`fondo (${e.message})`); }
    }
    if (partes.iconos) {
      paso('Dibujando los iconos de tus apps…');
      try { const ic = await iconosDelTema(t); await nativo.guardarIconos(t.id, ic); pasos.push('iconos'); } catch (e) { partes.iconos = false; fallos.push(`iconos (${e.message})`); }
    }
    if (partes.letra && t.letra?.id) {
      paso('Descargando la letra…');
      try { const a = await archivosLetra(t.letra.id); if (a.ttf) await nativo.instalarLetra(t.letra.familia, a.ttf); pasos.push('letra'); } catch (e) { partes.letra = false; fallos.push(`letra (${e.message})`); }
    }
    for (const [parte, tipo, nombre] of SONIDOS_TEMA) {
      if (!partes[parte]) continue;
      paso(`Poniendo: ${nombre.toLowerCase()}…`);
      try {
        const s = await sonidoDelTema(t, tipo); if (!s) throw new Error('no hay ninguno');
        const r = await nativo.ponerSonido(s.url, tipo, s.titulo);
        if (r?.permiso === false) {
          // Falta el permiso de Android: vale para todos los sonidos, no se pregunta tres veces
          for (const [x] of SONIDOS_TEMA) if (!pasos.includes(x)) partes[x] = false;
          fallos.push('sonidos (da el permiso a ImaginArt y vuelve a aplicar)'); break;
        }
        pasos.push(parte);
      } catch (e) { partes[parte] = false; fallos.push(`${nombre.toLowerCase()} (${e.message})`); }
    }
    st.aplicado = { tema: t, partes: { ...partes }, en: ahora() };
    guardarLocal('aplicado', st.aplicado);
    enviarAjustesInicio();
    aplicarApariencia();
    aprender('aplicar', { tema: t });
    ManagerStats.evento('tema_aplicado', { v: t.variante, o: t.origen, p: Object.keys(partes).filter((k) => partes[k] === true).join(',') });
    if (t.galeria) galeria.contarAplicado(t.galeria);
    galeria.apuntarAplicado(t, partes, st.movil ? `${st.movil.marca} ${st.movil.modelo}` : '').catch(() => {});
    st.ocupado = '';
    if (fallos.length) toast(`Aplicado. No se pudo: ${fallos.join(', ')}`, 7000);
    else toast('¡Tema aplicado!');
    if (partes.iconos && st.movil && !st.movil.esInicio) st.hoja = { tipo: 'iconosListos', tema: t };
  } catch (e) { st.ocupado = ''; toast(`No se pudo aplicar: ${e.message}`); }
  pintarHoja(); pintar();
}
/** Lo que necesita la pantalla de inicio de ImaginArt (la nativa). */
function enviarAjustesInicio() {
  const a = st.aplicado;
  const l = a?.partes?.letra ? a.tema.letra : null;
  nativo.ajustesInicio({ ...st.ajustes.inicio, colores: a?.partes?.colores ? a.tema.colores : null, letra: l?.familia || null, letraNombres: seLeeBien(l?.id) ? l.familia : null,
    iconos: a?.partes?.iconos ? a.tema.id : (leerLocal('packIconos', null) || null) });
}

/** Volver a lo de siempre: una parte o todo. */
async function volverAlOriginal(que) {
  const todo = que === 'todo';
  try {
    if (todo || que === 'fondo') await nativo.restaurarFondo('ambos');
    if (todo || que === 'iconos') { await nativo.quitarIconos(); guardarLocal('packIconos', null); }
    if (todo || que === 'sonidos') await nativo.restaurarSonidos();
    if (st.aplicado) {
      const p = { ...st.aplicado.partes };
      if (todo) st.aplicado = null; else { if (que === 'sonidos') SONIDOS_TEMA.forEach(([x]) => { p[x] = false; }); else p[que] = false; st.aplicado.partes = p; }
      guardarLocal('aplicado', st.aplicado);
    }
    enviarAjustesInicio(); aplicarApariencia();
    ManagerStats.evento('restaurar', { q: que });
    toast(todo ? 'Todo como venía en tu móvil' : { fondo: 'Fondo original', iconos: 'Iconos originales', letra: 'Letra original', colores: 'Colores originales', sonidos: 'Sonidos originales' }[que]);
  } catch (e) { toast(`No se pudo: ${e.message}`); }
  pintar(); pintarHoja();
}

// ---------- Apps del móvil (para los iconos) ----------
async function misApps() {
  // Si falla no se recuerda (si no, no saldría ningún icono hasta cerrar la app)
  misApps.p ||= nativo.apps().catch(() => []).then((l) => { misApps.p = null; if (l.length) st.apps = l; return l; });
  return st.apps || misApps.p;
}
async function iconoDe(app, pack, colores) {
  const k = `${pack.coleccion}|${pack.estilo}|${pack.forma}|${colores.primario}|${colores.secundario}|${app.paquete}`;
  if (!st.iconosHechos.has(k)) st.iconosHechos.set(k, dibujar(app, pack, colores, 144).catch(() => ''));
  return st.iconosHechos.get(k);
}
/** Rellena los <img data-icono> de la pantalla con los iconos del pack, según se van viendo (sin bloquear). */
async function rellenarIcono(im) {
  // La clave lleva colores («#D4AF37»): el número de la app es lo que va tras la última almohadilla
  const j = im.dataset.icono.lastIndexOf('#'); const p = PACK_DE.get(im.dataset.icono.slice(0, j));
  const a = (await misApps())[Number(im.dataset.icono.slice(j + 1))];
  if (!p) return;
  if (!a) { im.style.visibility = 'hidden'; return; }
  const src = await iconoDe(a, p.pack, p.colores); if (src) im.src = src;
}
const alVerIcono = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { alVerIcono.unobserve(e.target); rellenarIcono(e.target); } }), { rootMargin: '300px' });
function pintarIconos(raiz = document) { for (const im of raiz.querySelectorAll('img[data-icono]:not([src])')) alVerIcono.observe(im); }
const PACK_DE = new Map(); // clave → { pack, colores } para pintarIconos
const claveDe = (pack, colores) => { const k = `${pack.coleccion}|${pack.estilo}|${pack.forma}|${colores.primario}|${colores.secundario}|${colores.modo}`; PACK_DE.set(k, { pack, colores }); return k; };

// ---------- Fondo duotono (la vista previa: el móvil hace lo mismo al ponerlo) ----------
const duotonos = new Map();
function vistaFondo(f, grande = false) {
  if (!f) return '';
  if (!f.filtro?.duotono) return vistaDe(f, grande);
  const k = claveDuo(f);
  if (!duotonos.has(k)) {
    duotonos.set(k, '');
    nativo.miniatura(vistaDe(f, true), 900).then((d) => new Promise((ok) => {
      const img = new Image(); img.onload = () => {
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        const px = x.getImageData(0, 0, c.width, c.height); const a = hexRgb(f.filtro.duotono[0]); const b = hexRgb(f.filtro.duotono[1]);
        for (let i = 0; i < px.data.length; i += 4) { const g = (0.3 * px.data[i] + 0.59 * px.data[i + 1] + 0.11 * px.data[i + 2]) / 255; for (let j = 0; j < 3; j++) px.data[i + j] = a[j] + (b[j] - a[j]) * g; }
        x.putImageData(px, 0, 0); ok(c.toDataURL('image/jpeg', 0.9));
      }; img.src = d;
    })).then((u) => { duotonos.set(k, u); document.querySelectorAll(`[data-duo="${CSS.escape(k)}"]`).forEach((e) => { e.style.backgroundImage = `url("${u}")`; }); }).catch(() => {});
  }
  return duotonos.get(k) || vistaDe(f, grande);
}
const hexRgb = (h) => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const claveDuo = (f) => `${f.vista}|${f.filtro.duotono.join()}`;
/** Los atributos del fondo de una vista previa (imagen con su filtro, o degradado si no tiene foto). */
function attrsFondo(f, colores, grande = false) {
  if (!f) return `style="background:linear-gradient(160deg, ${colores.primario}, ${colores.secundario} 60%, ${colores.fondo})"`;
  const u = vistaFondo(f, grande);
  return `style="background-image:url(&quot;${esc(u)}&quot;);background-position:${(f.foco?.x ?? 0.5) * 100}% ${(f.foco?.y ?? 0.5) * 100}%;${f.filtro?.duotono ? '' : `filter:${filtroCss(f.filtro)}`}"${f.filtro?.duotono ? ` data-duo="${esc(claveDuo(f))}"` : ''}`;
}

// ---------- Vista de un tema: un móvil en pequeño ----------
const ICONOS_DE_SIEMPRE = { coleccion: 'ph', estilo: 'original', forma: 'squircle' };
const horaDe = (small) => `12:45<small>${small || new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</small>`;
function movilEnPequeno(t, { grande = false, partes = null } = {}) {
  const c = t.colores; const conIconos = !partes || partes.iconos; const conLetra = !partes || partes.letra;
  const en = st.ajustes.inicio.iconosEn;
  const k = claveDe(conIconos && (!grande || en !== 'cajon') ? t.iconos || PACKS[0] : ICONOS_DE_SIEMPRE, c);
  if (t.letra?.id) cargarLetra(t.letra.id, t.letra.familia);
  const n = grande ? 12 : 4;
  // Como quedará: si el fondo de inicio no se cambia, el que hay
  const cambia = !partes || (partes.fondo && partes.donde !== 'bloqueo');
  const f = cambia ? t.fondo : st.fondosPuestos.inicio;
  const nombres = grande && st.ajustes.inicio.nombres;
  return `<div class="movilito ${grande ? 'grande' : ''}" style="aspect-ratio:${proporcion()};--t-prim:${c.primario};--t-texto:${c.texto};--t-sup:${c.superficie}">
    ${cambia || f ? `<div class="fondo-movil" ${attrsFondo(f, c, grande)}></div>` : '<div class="fondo-movil se-queda"><span>Tu fondo de ahora</span></div>'}
    <div class="reloj" style="${conLetra ? `font-family:'${esc(t.letra?.familia || 'inherit')}',sans-serif` : ''}">${horaDe()}</div>
    <div class="rejilla">${Array.from({ length: n }, (_, i) => `<span><img data-icono="${esc(k)}#${i}" alt="">${nombres ? `<small style="${conLetra && seLeeBien(t.letra?.id) ? `font-family:'${esc(t.letra.familia)}'` : ''}">${esc(st.apps?.[i]?.nombre || '')}</small>` : ''}</span>`).join('')}</div>
    ${grande ? `<div class="dock" style="background:${c.superficie}88">${[0, 1, 2, 3].map((i) => `<img data-icono="${esc(k)}#${i + 12}" alt="">`).join('')}</div>` : ''}
  </div>`;
}
/** La pantalla de bloqueo en pequeño. La hora sale con la letra del móvil: Android no deja cambiarla a las apps. */
function bloqueoEnPequeno(f, colores, cambia = true, arrastrar = false) {
  const x = cambia ? f : st.fondosPuestos.bloqueo;
  return `<div class="movilito grande" ${arrastrar ? 'data-arrastrar' : ''} style="aspect-ratio:${proporcion()}">
    ${cambia || x ? `<div class="fondo-movil" ${attrsFondo(x, colores, true)}></div>` : '<div class="fondo-movil se-queda"><span>Tu fondo de ahora</span></div>'}
    <div class="candado">🔒</div><div class="reloj">${horaDe()}</div>
    <div class="aviso-movil"><b>ImaginArt</b><span>Así se verá la pantalla de bloqueo</span></div></div>`;
}
const dosPantallas = (inicio, bloqueo) => `<div class="dos-pantallas"><figure>${inicio}<figcaption>Inicio</figcaption></figure><figure>${bloqueo}<figcaption>Bloqueo</figcaption></figure></div>`;
/** La muestra de todo lo que trae un tema, antes de aplicarlo: letra, iconos con el nombre de tus apps, colores y sonido. */
function muestraDelTema(t) {
  const c = t.colores; const k = claveDe(t.iconos || PACKS[0], c); const fam = esc(t.letra?.familia || 'inherit');
  return `<div class="muestra-tema" style="background:${c.fondo};color:${c.texto};border-color:${c.superficie}">
    <small style="color:${c.textoSuave}">Letra · ${fam}</small>
    <p class="m-hora" style="font-family:'${fam}'">12:45</p><p class="m-frase" style="font-family:'${fam}'">El veloz murciélago hindú · Aa Bb Ññ 123</p>
    <small style="color:${c.textoSuave}">Iconos · ${esc(ESTILOS.find((e) => e[0] === t.iconos?.estilo)?.[1] || '')}, ${esc(FORMAS.find((e) => e[0] === t.iconos?.forma)?.[1] || '')}</small>
    <div class="m-iconos">${Array.from({ length: 10 }, (_, i) => `<span><img data-icono="${esc(k)}#${i}" alt=""><i>${esc(st.apps?.[i]?.nombre || '')}</i></span>`).join('')}</div>
    <small style="color:${c.textoSuave}">Colores</small>
    <div class="m-colores">${[c.primario, c.secundario, c.acento, c.superficie, c.fondo].map((x) => `<i style="background:${x}"></i>`).join('')}<b style="background:${c.primario};color:${c.sobrePrimario}">Botón</b></div>
</div>`;
}
const tarjetaTema = (t, accion = 'verTema', extra = '') => `<button class="tarjeta-tema" data-accion="${accion}" data-id="${esc(t.id)}" ${extra}>
  ${movilEnPequeno(t)}<span class="nombre-tema">${esc(t.nombre)}</span>
  <span class="puntos">${[t.colores.primario, t.colores.secundario, t.colores.acento, t.colores.fondo].map((x) => `<i style="background:${x}"></i>`).join('')}${t.aplicado ? `<em>✓ ${t.aplicado}</em>` : ''}</span></button>`;

// Un índice de todos los temas que hay en pantalla (por id), para abrirlos
const TEMAS = new Map();
const recordar = (l) => { for (const t of l) TEMAS.set(t.id, t); return l; };

// ---------- Pantallas ----------
const ICONOS_NAV = {
  inicio: '<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  crear: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-.6-.3-1-.6-1.4-.3-.4-.4-.8-.4-1.2 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4c0-4.4-4-7.8-9-7.8z"/><circle cx="7.5" cy="11" r="1.4" fill="var(--fondo)"/><circle cx="10.5" cy="7" r="1.4" fill="var(--fondo)"/><circle cx="15" cy="7.5" r="1.4" fill="var(--fondo)"/>',
  fondos: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 17 5-5 4 4 3-3 6 6" fill="none" stroke="var(--fondo)" stroke-width="2"/><circle cx="16" cy="9" r="2" fill="var(--fondo)"/>',
  iconos: '<rect x="3" y="3" width="8" height="8" rx="2.5"/><rect x="13" y="3" width="8" height="8" rx="4"/><rect x="3" y="13" width="8" height="8" rx="4"/><rect x="13" y="13" width="8" height="8" rx="2.5"/>',
  letras: '<path d="M4 20 10 4h2l6 16h-2.5l-1.6-4.5H7.1L5.5 20zm3.9-6.7h5.2L10.5 6z"/>',
  sonidos: '<path d="M4 9v6h4l5 4V5L8 9zm12.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/><path d="M14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/>',
};
const PESTANAS = [['inicio', 'Inicio'], ['crear', 'Crear'], ['fondos', 'Fondos'], ['iconos', 'Iconos'], ['letras', 'Letras'], ['sonidos', 'Sonidos']];
const svgNav = (k) => `<svg viewBox="0 0 24 24" fill="currentColor">${ICONOS_NAV[k]}</svg>`;

function cabecera() {
  const yo = nube.yo() || {};
  return `<header class="cabecera"><div class="marca"><img src="icono.png" alt=""><b>${NOMBRE}</b></div>
    ${st.nueva ? '<button class="chip aviso" data-accion="actualizar">🚀 Actualizar</button>' : ''}
    <button class="yo" data-accion="ajustes" aria-label="Ajustes">${yo.foto ? `<img src="${esc(yo.foto)}" alt="" referrerpolicy="no-referrer">` : `<span>${esc((yo.nombre || yo.email || '?')[0].toUpperCase())}</span>`}</button></header>`;
}
const buscador = (para, valor, ph) => `<form class="buscador" data-buscar="${para}"><input name="q" value="${esc(valor)}" placeholder="${esc(ph)}" enterkeyhint="search" autocomplete="off"><button aria-label="Buscar">🔎</button></form>`;
const cargando = (t = 'Buscando en todas las páginas…') => `<div class="cargando"><i></i><span>${esc(t)}</span></div>`;

function inicio() {
  const ev = proximos(60).slice(0, 8);
  const a = st.aplicado;
  return `<section class="hero">
      <h1>¿Qué tema te apetece?</h1><p>Escribe lo que sea, en cualquier idioma: «navidad», «ferrari 812», «águila real», «桜»…</p>
      ${buscador('crear', '', 'Crea un tema de…')}
      <div class="chips">${ev.slice(0, 3).map((e) => `<button class="chip" data-accion="buscarTema" data-q="${esc(e.nombre)}" data-evento="${e.id}">${e.emoji} ${esc(e.nombre)}</button>`).join('')}
        ${[...ev.slice(0, 2).flatMap((e) => ideasPara(e.nombre, 2, st.semilla)), ...barajar(INSPIRACION, st.semilla).slice(0, 3).flatMap((c) => ideasPara(c.nombre, 1, st.semilla))].map((q) => `<button class="chip" data-accion="buscarTema" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    </section>
    ${st.movil?.esInicio ? `<section class="tarjeta vuelve"><div><b>🏠 Usas el inicio de ImaginArt</b><p class="muted peq">El de tu móvil sigue como lo dejaste.</p></div>${botonInicio()}</section>` : ''}
    ${a ? `<section class="tarjeta aplicado"><div>${movilEnPequeno(a.tema)}</div><div class="cuerpo"><small>Tu tema ahora</small><b>${esc(a.tema.nombre)}</b>
      <span class="muted">${PARTES.filter(([k]) => a.partes[k]).map(([, n]) => n).join(' · ') || 'Nada aplicado'}</span>
      <div class="botones"><button class="boton claro chico" data-accion="verTema" data-id="${esc(a.tema.id)}">Ver</button><button class="boton claro chico" data-accion="original" data-que="todo">↺ Volver a lo original</button></div></div></section>` : ''}
    <section><div class="titulo-seccion"><h2>✨ Creados para ti</h2><button class="enlace" data-accion="crearMas">${st.creandoSola ? 'Creando…' : 'Crear más'}</button></div>
      ${st.creandoSola && st.auto.length ? cargando('Buscando escenas distintas y creando temas…') : ''}${st.auto.length ? st.auto.slice(0, 6).map((g) => `<p class="motivo">${esc(g.motivo)}</p><div class="carrusel">${recordar(g.temas).map((t) => tarjetaTema(t)).join('')}</div>`).join('')
        : st.creandoSola ? cargando('ImaginArt está creando temas para ti…') : '<p class="muted">Pulsa «Crear más»: ImaginArt busca fotos de los próximos eventos y de lo que te gusta y te hace temas.</p>'}</section>
    <section><div class="titulo-seccion"><h2>📅 Próximos eventos</h2></div><div class="carrusel eventos">${ev.map((e) => `<button class="evento" data-accion="buscarTema" data-q="${esc(e.nombre)}" data-evento="${e.id}" style="--c:${e.color}">
      <span class="emoji">${e.emoji}</span><b>${esc(e.nombre)}</b><small>${e.ahora ? 'Ahora' : e.dentro === 1 ? 'Mañana' : `En ${e.dentro} días`} · ${esc(e.donde)}</small></button>`).join('')}</div></section>
    <section><div class="titulo-seccion"><h2>🌍 Galería de todos</h2><div class="segmento">${[['aplicado', 'Más usados'], ['creado', 'Nuevos'], ['meGusta', 'Gustan']].map(([v, n]) => `<button class="${st.galeriaOrden === v ? 'on' : ''}" data-accion="ordenGaleria" data-v="${v}">${n}</button>`).join('')}</div></div>
      ${st.galeria === null ? cargando('Cargando la galería…') : st.galeria.length ? `<div class="rejilla-temas">${recordar(st.galeria).map((t) => tarjetaTema(t)).join('')}</div>` : '<p class="muted">Aún no hay temas compartidos. ¡Comparte el tuyo!</p>'}</section>
    ${inspiracion()}`;
}

const inspiracion = () => `<section id="inspiracion"><div class="titulo-seccion"><h2>💡 Inspiración</h2><button class="enlace" data-accion="otrasIdeas">🎲 Otras ideas</button></div>${INSPIRACION.map((c) => `<div class="inspira"><b>${c.emoji} ${esc(c.nombre)}</b>
  <div class="chips">${ideasPara(c.nombre, 4, st.semilla).map((q) => `<button class="chip" data-accion="buscarTema" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`).join('')}</section>`;

function fotoHtml(im, i, accion) {
  const p = pantalla(); const k = Math.min((im.ancho || 0) / p.ancho, (im.alto || 0) / p.alto);
  return `<button class="foto" data-accion="${accion}" data-i="${i}" style="aspect-ratio:${proporcion()}"><img src="${esc(vistaDe(im))}" alt="" loading="lazy" referrerpolicy="no-referrer">
    <span class="fuente">${esc(im.fuente.replace(/^Openverse · /, ''))}</span>${im.ancho ? `<span class="calidad ${k >= 1 ? 'top' : ''}">${im.ancho >= 3800 || im.alto >= 3800 ? '4K+' : `${Math.max(im.ancho, im.alto)} px`}</span>` : ''}${im.destacada ? '<span class="destacada">★</span>' : ''}</button>`;
}
// Una foto que no carga: se prueba otra vez al rato (a veces la página está saturada) y, si tampoco, se quita
document.addEventListener('error', (ev) => {
  const im = ev.target; if (im.tagName !== 'IMG' || !im.closest('.foto')) return;
  if (im.dataset.otra) { im.closest('.foto').remove(); return; }
  im.dataset.otra = '1'; const u = im.src; setTimeout(() => { im.removeAttribute('src'); im.src = u; }, 1500 + Math.random() * 1500);
}, true);
const botonMas = (b, para) => (b.fin ? '<p class="muted centro peq">No hay más fotos de esto. Prueba una de las ideas de arriba.</p>' : `<button class="boton claro ancho" data-accion="masFotos" data-para="${para}"${b.cargando ? ' disabled' : ''}>${b.cargando ? 'Buscando más…' : 'Ver más'}</button>`);

function rejillaImagenes(b, accion) {
  const para = b === st.fondos ? 'fondos' : 'crear';
  const ideas = b.texto ? `<p class="motivo">Ideas parecidas</p><div class="chips fila">${ideasPara(b.texto, 8, st.semilla).map((q) => `<button class="chip" data-accion="${para === 'fondos' ? 'buscarFondo' : 'buscarTema'}" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : '';
  return ideas + rejillaDe(b, accion, para);
}
function rejillaDe(b, accion, para) {
  if (b.cargando && !b.imagenes.length) return cargando();
  if (!b.imagenes.length) return b.texto ? `<p class="muted">No ha salido nada${b.fallos ? ' (algunas páginas no responden: mira tu conexión)' : ''}. Prueba con otras palabras.</p>` : '';
  return `<div class="rejilla-fotos" data-rejilla="${para}">${b.imagenes.map((im, i) => fotoHtml(im, i, accion)).join('')}</div><div data-mas="${para}">${botonMas(b, para)}</div>`;
}

function crear() {
  const b = st.busqueda;
  return `<section class="hero pequeno"><h1>Crear un tema</h1><p>De una foto tuya o de lo que escribas salen 5 versiones: elige la que más te guste.</p>
      <div class="tres"><button class="grande" data-accion="desdeFoto"><span>📷</span><b>Desde una foto</b><small>De tu galería</small></button>
      <button class="grande" data-accion="enfocarBuscar"><span>🔎</span><b>Desde una idea</b><small>Busca en todo internet</small></button>
      <button class="grande" data-accion="personalizado"><span>🎨</span><b>Personalizado</b><small>Tú eliges cada cosa</small></button></div>
      ${buscador('crear', b.texto, 'Navidad, Ferrari 812, Tokio de noche…')}</section>
    ${b.texto ? `<section><div class="titulo-seccion"><h2>Fotos de «${esc(b.texto)}»</h2><span class="muted peq">Toca una para ver sus 5 temas</span></div>${rejillaImagenes(b, 'temaDeFoto')}</section>` : ''}
    <section><div class="titulo-seccion"><h2>📁 Mis temas</h2><span class="muted peq">${st.mis.length} · con copia en la nube</span></div>
      ${st.mis.length ? `<div class="rejilla-temas">${recordar(st.mis).map((t) => tarjetaTema(t)).join('')}</div>` : '<p class="muted">Los temas que guardes salen aquí (y en tu copia de seguridad).</p>'}</section>`;
}

function fondos() {
  const b = st.fondos; const ev = proximos(40).slice(0, 4);
  return `<section class="hero pequeno"><h1>Fondos de pantalla</h1><p>En la máxima calidad, recortados a tu pantalla (${pantalla().ancho} × ${pantalla().alto}).</p>
    ${buscador('fondos', b.texto, 'Busca fondos de lo que sea…')}
    <div class="chips">${ev.map((e) => `<button class="chip" data-accion="buscarFondo" data-q="${esc(e.nombre)}">${e.emoji} ${esc(e.nombre)}</button>`).join('')}
      ${barajar(['Naturaleza', 'Espacio', 'Minimalista', 'Coches', 'Animales', 'Arte', 'Océano', 'Ciudades', 'Estilos'], st.semilla).flatMap((t) => ideasPara(t, 1, st.semilla)).map((q) => `<button class="chip" data-accion="buscarFondo" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="botones"><button class="boton claro chico" data-accion="original" data-que="fondo">↺ Volver al fondo original</button></div></section>
    <section>${b.texto ? rejillaImagenes(b, 'verFondo') : '<p class="muted">Busca algo o toca una de las ideas de arriba: verás cómo queda en tu pantalla de inicio y en la de bloqueo antes de ponerlo.</p>'}</section>`;
}

function iconos() {
  const t = st.aplicado?.tema; const c = t?.colores || BASE_OSCURO;
  const vista = (p) => { const k = claveDe(p, p.colores || c); return `<div class="muestra-iconos">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<img data-icono="${esc(k)}#${i}" alt="">`).join('')}</div>`; };
  return `<section class="hero pequeno"><h1>Packs de iconos</h1><p>Para todas tus apps (las que no tienen dibujo usan su icono, teñido). ${t ? 'Con los colores de tu tema.' : ''}</p>
      <div class="botones"><button class="boton claro chico" data-accion="original" data-que="iconos">↺ Iconos originales</button>
      ${botonInicio()}</div></section>
    <section><div class="rejilla-packs">${PACKS.map((p) => `<button class="pack" data-accion="verPack" data-id="${p.id}">${vista(p)}<b>${esc(p.nombre)}</b><small>${esc(p.desc)}</small></button>`).join('')}</div></section>
    <section><div class="titulo-seccion"><h2>Más colecciones</h2><span class="muted peq">${st.colecciones ? `${st.colecciones.length} de Iconify` : ''}</span></div>
      ${st.colecciones ? `<div class="lista-colecciones">${st.colecciones.filter((x) => !x.paleta && x.total > 150).slice(0, 80).map((x) => `<button class="coleccion" data-accion="verColeccion" data-p="${esc(x.prefijo)}">
        <span class="muestras">${x.muestras.slice(0, 3).map((m) => `<img src="https://api.iconify.design/${esc(x.prefijo)}/${esc(m)}.svg?color=${encodeURIComponent(c.primario)}" alt="" loading="lazy">`).join('')}</span>
        <span><b>${esc(x.nombre)}</b><small>${x.total.toLocaleString('es')} iconos · ${esc(x.licencia)}</small></span></button>`).join('')}</div>` : `<button class="boton claro ancho" data-accion="cargarColecciones">Ver las colecciones</button>`}</section>`;
}

const CATS_LETRA = [['', 'Todas'], ['sans-serif', 'Sin remates'], ['serif', 'Con remates'], ['handwriting', 'Manuscritas'], ['display', 'Llamativas'], ['monospace', 'Monoespaciadas']];
const ALFABETOS = [['latin', 'Latino'], ['cyrillic', 'Cirílico'], ['greek', 'Griego'], ['arabic', 'Árabe'], ['hebrew', 'Hebreo'], ['devanagari', 'Devanagari'], ['japanese', 'Japonés'], ['korean', 'Coreano'], ['chinese-simplified', 'Chino'], ['thai', 'Tailandés']];
const POPULARES = ['inter', 'roboto', 'montserrat', 'poppins', 'playfair-display', 'orbitron', 'great-vibes', 'bebas-neue', 'pacifico', 'quicksand', 'rubik', 'exo-2', 'cinzel', 'dancing-script', 'lobster', 'raleway', 'nunito', 'oswald', 'press-start-2p', 'righteous', 'comfortaa', 'abril-fatface', 'caveat', 'space-grotesk'];
function letras() {
  const L = st.letras; const actual = st.aplicado?.partes?.letra ? st.aplicado.tema?.letra : null;
  let lista = L.lista || [];
  if (L.texto) lista = lista.filter((f) => f.familia.toLowerCase().includes(L.texto.toLowerCase()));
  if (L.cat) lista = lista.filter((f) => f.categoria === L.cat);
  if (L.alfabeto && L.alfabeto !== 'latin') lista = lista.filter((f) => f.alfabetos.includes(L.alfabeto));
  if (!L.texto && !L.cat && L.alfabeto === 'latin' && L.lista) { const pop = POPULARES.map((id) => L.lista.find((f) => f.id === id)).filter(Boolean); lista = [...pop, ...lista.filter((f) => !POPULARES.includes(f.id))]; }
  const vistas = lista.slice(0, L.pagina * 40);
  for (const f of vistas) cargarLetra(f.id, f.familia);
  return `<section class="hero pequeno"><h1>Letras</h1><p>${L.lista ? `${L.lista.length.toLocaleString('es')} letras libres` : 'Más de 1.700 letras libres'}, para cualquier alfabeto. ${actual ? `Ahora: <b>${esc(actual.familia)}</b>.` : ''}</p>
      ${buscador('letras', L.texto, 'Busca una letra…')}
      <div class="chips">${CATS_LETRA.map(([v, n]) => `<button class="chip ${L.cat === v ? 'on' : ''}" data-accion="catLetra" data-v="${v}">${n}</button>`).join('')}</div>
      <div class="chips">${ALFABETOS.map(([v, n]) => `<button class="chip peq ${L.alfabeto === v ? 'on' : ''}" data-accion="alfabeto" data-v="${v}">${n}</button>`).join('')}</div>
      <input class="muestra-texto" data-muestra value="${esc(L.muestra)}" placeholder="Escribe para probar">
      <div class="botones"><button class="boton claro chico" data-accion="original" data-que="letra">↺ Letra original</button><button class="boton claro chico" data-accion="letrasSistema">Letra de todo el móvil</button></div></section>
    <section>${!L.lista ? cargando('Cargando las letras…') : `<div class="lista-letras">${vistas.map((f) => letraHtml(f, actual)).join('')}</div>
      <div data-mas="letras">${lista.length > vistas.length ? `<button class="boton claro ancho" data-accion="masLetras">Ver más (${(lista.length - vistas.length).toLocaleString('es')})</button>` : ''}</div>`}</section>`;
}
const letraHtml = (f, actual) => `<button class="letra" data-accion="verLetra" data-id="${esc(f.id)}">
      <span class="ejemplo" style="font-family:'${esc(f.familia)}'">${esc(st.letras.muestra || f.familia)}</span><small>${esc(f.familia)} · ${esc({ 'sans-serif': 'Sin remates', serif: 'Con remates', handwriting: 'Manuscrita', display: 'Llamativa', monospace: 'Monoespaciada' }[f.categoria] || f.categoria)}</small>
      ${actual?.id === f.id ? '<span class="chip peq on">En uso</span>' : ''}</button>`;

const TIPOS_SONIDO = [['llamada', '📞 Llamadas'], ['notificacion', '🔔 Notificaciones'], ['alarma', '⏰ Alarma']];
function sonidos() {
  const S = st.sonidos; const act = S.actuales || {};
  return `<section class="hero pequeno"><h1>Sonidos</h1><p>Tonos de llamada, notificaciones y alarma de lo que quieras.</p>
      <div class="sonidos-actuales">${TIPOS_SONIDO.map(([k, n]) => `<div><b>${n}</b><span>${esc(act[k]?.nombre || '—')}</span></div>`).join('')}</div>
      ${act.permiso === false ? '<div class="nota">Para cambiar los tonos, Android pide un permiso una vez: se abre al poner el primero.</div>' : ''}
      ${buscador('sonidos', S.texto, 'Campanas, pájaros, motor Ferrari, 8 bit…')}
      <div class="chips">${['Navidad', 'Olas del mar', 'Piano', 'Arpa', 'Marimba', 'Pájaros', 'Lluvia', '8 bit', 'Guitarra', 'Gong', 'Espacio', 'Halloween'].map((q) => `<button class="chip" data-accion="buscarSonido" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <div class="botones"><button class="boton claro chico" data-accion="original" data-que="sonidos">↺ Sonidos originales</button></div></section>
    <section>${S.texto ? `<div class="titulo-seccion"><h2>«${esc(S.texto)}»</h2><button class="enlace" data-accion="bibliotecaSonidos">Ver la biblioteca</button></div>` : `<div class="titulo-seccion"><h2>🎵 Biblioteca</h2><div class="segmento">${[['', 'Todos'], ['llamada', 'Tonos'], ['notificacion', 'Avisos'], ['alarma', 'Alarmas']].map(([v, n]) => `<button class="${S.tipo === v ? 'on' : ''}" data-accion="tipoSonido" data-v="${v}">${n}</button>`).join('')}</div></div>`}
      ${sonidosALaVista().length ? `<div class="lista-sonidos">${sonidosALaVista().map((s) => `<div class="sonido">
      <button class="play ${S.sonando === s.id ? 'on' : ''}" data-accion="escuchar" data-id="${esc(s.id)}">${S.sonando === s.id ? '❚❚' : '▶'}</button>
      <div class="info"><b>${esc(s.titulo)}</b><small>${esc([s.duracion ? `${Math.max(1, Math.round(s.duracion))} s` : '', s.autor === s.fuente ? '' : s.autor, s.fuente.replace(/^Openverse · /, ''), s.licencia].filter(Boolean).join(' · '))}</small></div>
      <div class="usar">${TIPOS_SONIDO.map(([k, n]) => `<button class="chip peq" data-accion="ponerSonido" data-id="${esc(s.id)}" data-tipo="${k}" title="${n}">${n}</button>`).join('')}</div></div>`).join('')}</div>` : ''}
      ${S.cargando ? cargando('Buscando más en internet…') : S.texto && !S.lista.length ? '<p class="muted">No ha salido nada con esas palabras. Mira la biblioteca o prueba con otra.</p>' : ''}</section>`;
}
const sonidosALaVista = () => { const S = st.sonidos; return S.texto ? S.lista.slice(0, 60) : S.propios.filter((s) => !S.tipo || s.tipo === S.tipo); };

function pantallaEntrar() {
  return `<div class="entrar"><div class="caja"><img src="icono.png" alt=""><h1>${NOMBRE}</h1>
    <p>Tu móvil a tu gusto: temas de cualquier foto o idea, fondos en máxima calidad, iconos, letras y sonidos.</p>
    ${nativo.entorno === 'web' ? '<p class="muted">Abre la app de ImaginArt en tu móvil Android.</p><button class="boton" data-accion="probarWeb">Probar sin cuenta</button>' : `
    <button class="boton" data-accion="entrar"${st.esperandoNavegador ? ' disabled' : ''}>${st.esperandoNavegador ? 'Sigue en la ventana de Google…' : 'Continuar con Google'}</button>
    ${st.esperandoNavegador ? '<p class="mini">Al terminar vuelves aquí solo. <a href="#" data-accion="entrar">Volver a intentarlo</a></p>' : ''}`}
    ${st.errorEntrar ? `<div class="error">${esc(st.errorEntrar)}</div>` : ''}
    <div class="lista-funciones">
      <div><i>📷</i><span><b>De una foto, 5 temas</b><span>Colores, iconos y letra sacados de tu imagen.</span></span></div>
      <div><i>🌍</i><span><b>De cualquier idea</b><span>«Navidad», «Ferrari 812», «águila real»: busca las mejores fotos de internet.</span></span></div>
      <div><i>↺</i><span><b>Siempre puedes volver</b><span>Al fondo, los iconos, la letra y los sonidos originales.</span></span></div>
      <div><i>☁️</i><span><b>Copia en la nube</b><span>Tus temas, en todos tus móviles. Y la galería de todos.</span></span></div>
    </div></div></div>`;
}

const paginaHtml = () => `${cabecera()}<main class="pagina">${({ inicio, crear, fondos, iconos, letras, sonidos }[st.pestana] || inicio)()}</main>
    <nav class="barra">${PESTANAS.map(([k, n]) => `<button class="${st.pestana === k ? 'on' : ''}" data-accion="pestana" data-p="${k}">${svgNav(k)}<span>${n}</span></button>`).join('')}</nav>`;
let pintado = null; // lo último que se pintó: si no ha cambiado nada, no se toca la pantalla (volver a pintarla parpadea)
function pintar() {
  const app = $('#app');
  if (!nube.haySesion() && !st.sinCuenta) { pintado = null; app.innerHTML = pantallaEntrar(); return; }
  const html = paginaHtml();
  if (html === pintado) return;
  const y = window.scrollY;
  pintado = html; app.innerHTML = html;
  window.scrollTo(0, y);
  pintarIconos(app);
}

/** Usar la pantalla de inicio de ImaginArt o, si ya se usa, volver a la que trae el móvil. */
const botonInicio = () => (st.movil?.esInicio ? '<button class="boton chico" data-accion="volverInicio">↩ Volver al inicio de mi móvil</button>' : '<button class="boton claro chico" data-accion="usarInicio">🏠 Usar el inicio de ImaginArt</button>');

// ---------- Hojas ----------
const interruptor = (on, accion, extra = '') => `<button class="interruptor ${on ? 'on' : ''}" data-accion="${accion}" ${extra}></button>`;
const fila = (titulo, sub, ctl) => `<div class="ajuste"><div class="q">${titulo}${sub ? `<span>${sub}</span>` : ''}</div>${ctl}</div>`;
const segmento = (accion, ops, valor, extra = '') => `<div class="segmento">${ops.map(([v, n]) => `<button class="${String(valor) === String(v) ? 'on' : ''}" data-accion="${accion}" data-v="${esc(v)}" ${extra}>${n}</button>`).join('')}</div>`;
const creditos = (f) => (f && f.fuente ? `<p class="creditos">Foto${f.autor ? ` de ${esc(f.autor)}` : ''} · ${esc(f.fuente)}${f.licencia ? ` · ${esc(f.licencia)}` : ''}${f.ancho ? ` · ${f.ancho} × ${f.alto}` : ''}
  ${f.enlace ? ` · <a href="#" data-accion="abrir" data-url="${esc(f.enlace)}">ver original</a>` : ''}</p>` : '');

/** Los sonidos del tema: se oyen (▶), se cambian por otro (🔀) y se elige cuáles se ponen. */
function sonidosDeLaHoja(t, p) {
  const clave = palabrasDeSonido(t);
  const html = SONIDOS_TEMA.map(([parte, tipo, nombre]) => {
    const l = sonidosListos.get(clave)?.[tipo]; const s = l && (l.find((x) => x.id === t.sonidos?.[tipo]) || l[0]);
    return `<div class="sonido"><button class="play ${s && st.sonidos.sonando === s.id ? 'on' : ''}" data-accion="oirTema" data-tipo="${tipo}" data-id="${esc(s?.id || '')}" ${s ? '' : 'disabled'} aria-label="Escuchar">${s && st.sonidos.sonando === s.id ? '❚❚' : '▶'}</button>
      <div class="info"><b>${esc(s?.titulo || '…')}</b><small>${nombre}${s?.duracion ? ` · ${Math.max(1, Math.round(s.duracion))} s` : ''}</small></div>
      <button class="chip peq" data-accion="otroSonido" data-tipo="${tipo}" ${s ? '' : 'disabled'}>🔀 Otro</button>${interruptor(p[parte], 'parte', `data-p="${parte}"`)}</div>`;
  }).join('');
  if (!sonidosListos.has(clave)) {
    sonidosListos.set(clave, null);
    Promise.all(SONIDOS_TEMA.map(([, tipo]) => sonidosPara(t, tipo).then((l) => [tipo, l])))
      .then((x) => { sonidosListos.set(clave, Object.fromEntries(x)); pintarHoja(); }).catch(() => sonidosListos.delete(clave));
  }
  return `<div class="grupo"><h3>🎵 Sonidos</h3><p class="muted peq">Escúchalos antes de aplicar. Solo se cambian los que actives.</p><div class="lista-sonidos">${html}</div></div>`;
}
const sonidosListos = new Map();
const ICONOS_EN = [['ambos', 'Escritorio y cajón'], ['escritorio', 'Solo escritorio'], ['cajon', 'Solo cajón']];
function hojaTema(h) {
  const t = h.temas[h.i]; const p = h.partes; const m = st.movil || {};
  // Aún creando las 5 versiones (o no ha salido): el aviso, sin nada más
  if (!t) return `<div class="hoja-cab"><b>Creando tu tema</b><button class="cerrar" data-accion="cerrar">✕</button></div>${cargando(st.ocupado || 'Un momento…')}`;
  const yaGuardado = st.mis.some((x) => x.id === t.id);
  return `<div class="hoja-cab"><b>${esc(t.nombre)}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <div class="tema-vista">${dosPantallas(movilEnPequeno(t, { grande: true, partes: p }), bloqueoEnPequeno(t.fondo, t.colores, p.fondo && p.donde !== 'inicio'))}</div>
    ${h.temas.length > 1 ? `<div class="variantes">${h.temas.map((x, i) => `<button class="${i === h.i ? 'on' : ''}" data-accion="variante" data-i="${i}"><span class="puntos">${[x.colores.primario, x.colores.secundario, x.colores.fondo].map((c) => `<i style="background:${c}"></i>`).join('')}</span>${esc(VARIANTES.find((v) => v[0] === x.variante)?.[1] || x.variante)}</button>`).join('')}</div>` : ''}
    <p class="muted centro peq">${esc(t.descripcion || '')}${m.esInicio ? '' : '. Los iconos y la letra se ven con la pantalla de inicio de ImaginArt.'}</p>
    ${muestraDelTema(t)}
    <div class="grupo"><h3>Qué cambiar</h3>
      ${fila('Fondo de pantalla', '', `${interruptor(p.fondo, 'parte', 'data-p="fondo"')}`)}
      ${p.fondo && m.bloqueo !== false ? `<div class="sub">${segmento('donde', [['ambos', 'Inicio y bloqueo'], ['inicio', 'Solo inicio'], ['bloqueo', 'Solo bloqueo']], p.donde)}</div>` : ''}
      ${fila('Colores', m.materialYou ? 'Los del sistema salen del fondo nuevo' : 'De ImaginArt y su pantalla de inicio', interruptor(p.colores, 'parte', 'data-p="colores"'))}
      ${fila('Iconos', m.esInicio ? 'En la pantalla de inicio de ImaginArt' : 'Pantalla de inicio de ImaginArt o accesos directos', interruptor(p.iconos, 'parte', 'data-p="iconos"'))}
      ${p.iconos ? `<div class="sub">${segmento('iconosEn', ICONOS_EN, st.ajustes.inicio.iconosEn)}</div>` : ''}
      ${fila('Letra', t.letra?.familia || '', interruptor(p.letra, 'parte', 'data-p="letra"'))}
    </div>
    ${sonidosDeLaHoja(t, p)}
    <p class="nota">🔒 Aplicar un tema no mueve ni quita nada: tus apps y tus widgets se quedan donde están.</p>
    ${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<div class="botones grandes">
      <button class="boton" data-accion="aplicar">Aplicar</button>
      <button class="boton claro" data-accion="guardarTema">${yaGuardado ? '✓ Guardado' : 'Guardar'}</button>
      <button class="boton claro" data-accion="compartirTema">${t.galeria && t.autor === nube.yo()?.uid ? '✓ En la galería' : 'Compartir en la galería'}</button>
      <button class="boton claro" data-accion="editarTema">Personalizar</button>
      ${t.galeria && !st.mis.some((x) => x.id === t.id) ? `<button class="boton claro" data-accion="meGusta">♥ ${t.meGusta || 0}</button>` : ''}
      ${yaGuardado ? '<button class="boton claro peligro" data-accion="borrarTema">Borrar</button>' : ''}</div>`}
    ${creditos(t.fondo)}${t.autorNombre ? `<p class="creditos">Compartido por ${esc(t.autorNombre)}${t.aplicado ? ` · aplicado ${t.aplicado} veces` : ''}</p>` : ''}`;
}

const iconosAhora = () => { const a = st.aplicado; return a?.partes?.iconos ? claveDe(a.tema.iconos, a.tema.colores) : claveDe(ICONOS_DE_SIEMPRE, BASE_OSCURO); };
function hojaFondo(h) {
  const im = h.img; const f = { ...im, foco: h.foco, filtro: null };
  return `<div class="hoja-cab"><b>${esc(im.titulo || 'Fondo')}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <div class="tema-vista">${dosPantallas(`<div class="movilito grande arrastrable" ${h.donde !== 'bloqueo' ? 'data-arrastrar' : ''} style="aspect-ratio:${proporcion()}">
      ${h.donde !== 'bloqueo' || st.fondosPuestos.inicio ? `<div class="fondo-movil" ${attrsFondo(h.donde !== 'bloqueo' ? f : st.fondosPuestos.inicio, BASE_OSCURO, true)}></div>` : '<div class="fondo-movil se-queda"><span>Tu fondo de ahora</span></div>'}
      <div class="reloj">${horaDe()}</div><div class="rejilla">${Array.from({ length: 8 }, (_, i) => `<span><img data-icono="${esc(iconosAhora())}#${i}" alt=""></span>`).join('')}</div></div>`, bloqueoEnPequeno(f, BASE_OSCURO, h.donde !== 'inicio', h.donde !== 'inicio'))}
      <p class="muted centro peq">Arrastra la foto para elegir qué parte se ve</p></div>
    <div class="grupo">${(st.movil?.bloqueo !== false) ? segmento('dondeFondo', [['ambos', 'Inicio y bloqueo'], ['inicio', 'Solo inicio'], ['bloqueo', 'Solo bloqueo']], h.donde) : ''}</div>
    ${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<div class="botones grandes"><button class="boton" data-accion="ponerFondo">Poner de fondo</button>
      <button class="boton claro" data-accion="temaDeFondo">Crear 5 temas con esta foto</button></div>`}
    ${creditos(im)}`;
}

function hojaPack(h) {
  const t = st.aplicado?.tema; const colores = h.colores === 'pack' && h.pack.colores ? h.pack.colores : t?.colores || h.pack.colores || BASE_OSCURO;
  const pack = { ...h.pack, forma: h.forma || h.pack.forma, estilo: h.estilo || h.pack.estilo };
  const k = claveDe(pack, colores); const actual = { ...(t || { letra: null, fondo: null }), colores, iconos: pack, fondo: st.fondosPuestos.inicio || t?.fondo || null };
  return `<div class="hoja-cab"><b>${esc(h.pack.nombre)}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <div class="tema-vista una">${movilEnPequeno(actual, { grande: true })}</div>
    <div class="muestra-iconos grande" style="background:${colores.fondo}">${(st.apps || []).slice(0, 40).map((a, i) => `<span><img data-icono="${esc(k)}#${i}" alt=""><small style="color:${colores.texto}">${esc(a.nombre)}</small></span>`).join('')}</div>
    <div class="grupo"><h3>Forma</h3><div class="chips">${FORMAS.map(([v, n]) => `<button class="chip ${pack.forma === v ? 'on' : ''}" data-accion="formaPack" data-v="${v}">${n}</button>`).join('')}</div>
      <h3>Estilo</h3><div class="chips">${ESTILOS.map(([v, n]) => `<button class="chip ${pack.estilo === v ? 'on' : ''}" data-accion="estiloPack" data-v="${v}">${n}</button>`).join('')}</div>
      ${h.pack.colores && t ? `<h3>Colores</h3>${segmento('coloresPack', [['tema', 'Los de mi tema'], ['pack', 'Los del pack']], h.colores || 'tema')}` : ''}
      <h3>Dónde se ponen</h3>${segmento('iconosEn', ICONOS_EN, st.ajustes.inicio.iconosEn)}<p class="muted peq">Solo cambia el dibujo: no se mueve ni se quita ninguna app ni ningún widget.</p></div>
    ${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<div class="botones grandes"><button class="boton" data-accion="instalarPack">Instalar en todas mis apps</button></div>`}
    <p class="creditos">Iconos de Iconify (${esc(pack.coleccion)}) y logos de Simple Icons.</p>`;
}

function hojaIconosListos(h) {
  return `<div class="hoja-cab"><b>Iconos listos</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <p>Android no deja a una app cambiar los iconos de otra pantalla de inicio. Tienes dos formas de verlos, y ninguna toca tu pantalla de inicio de siempre: todo sigue en su sitio.</p>
    <div class="opcion"><b>🏠 Pantalla de inicio de ImaginArt</b><p class="muted">Tiene su escritorio (con tus widgets), su cajón de aplicaciones y los iconos, la letra y los colores del tema. Al volver a la de tu móvil, la encuentras tal como la dejaste.</p>
      <button class="boton" data-accion="usarInicio">Usarla</button></div>
    <div class="opcion"><b>➕ Accesos directos</b><p class="muted">En tu pantalla de inicio de siempre, un acceso con el icono nuevo por cada app que elijas (Android pregunta por cada uno).</p>
      <div class="elegir-apps">${(st.apps || []).slice(0, 40).map((a, i) => `<label><input type="checkbox" data-acceso="${i}" ><span>${esc(a.nombre)}</span></label>`).join('')}</div>
      <button class="boton claro" data-accion="crearAccesos">Crear accesos</button></div>
    <p class="muted peq">${esc(marcaDe(st.movil).iconos)}</p>`;
}

function hojaLetra(h) {
  const f = h.letra; cargarLetra(f.id, f.familia);
  for (const p of f.pesos.slice(0, 6)) cargarLetra(f.id, f.familia, p);
  const b = marcaDe(st.movil);
  return `<div class="hoja-cab"><b>${esc(f.familia)}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <div class="tema-vista una">${movilEnPequeno({ ...(st.aplicado?.tema || {}), colores: st.aplicado?.tema?.colores || BASE_OSCURO, iconos: st.aplicado?.partes?.iconos ? st.aplicado.tema.iconos : ICONOS_DE_SIEMPRE, fondo: st.fondosPuestos.inicio || st.aplicado?.tema?.fondo || null, letra: { id: f.id, familia: f.familia } }, { grande: true })}</div>
    ${seLeeBien(f.id, f.categoria) ? '' : '<p class="muted peq centro">Es una letra de adorno: se usa en el reloj; los nombres de las apps siguen con una que se lee bien.</p>'}
    <div class="letra-grande" style="font-family:'${esc(f.familia)}'">${f.pesos.slice(0, 6).map((p) => `<p style="font-weight:${p}">${esc(st.letras.muestra || 'ImaginArt 12:45')}</p>`).join('')}
      <p class="abc">ABCDEFGHIJKLMNÑOPQRSTUVWXYZ<br>abcdefghijklmnñopqrstuvwxyz<br>0123456789 ¿?¡!@€&</p></div>
    ${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<div class="botones grandes"><button class="boton" data-accion="usarLetra">Usar en ImaginArt y su pantalla de inicio</button>
      <button class="boton claro" data-accion="letrasSistema">Para todo el móvil (${esc(b.nombre)})</button></div>`}
    <p class="muted peq">${esc(b.letras)}</p><p class="creditos">${f.tipo === 'google' ? 'Google Fonts' : 'Fontsource'} · licencia libre (OFL)</p>`;
}

function hojaEditor(h) {
  const t = h.tema; const c = t.colores;
  const color = (k, n) => `<label class="color"><input type="color" value="${esc(c[k])}" data-color="${k}"><span>${n}</span></label>`;
  return `<div class="hoja-cab"><b>Tema personalizado</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <div class="tema-vista">${movilEnPequeno(t, { grande: true })}</div>
    <div class="grupo"><h3>Nombre</h3><input class="campo" data-campo="nombre" value="${esc(t.nombre)}">
      <h3>Fondo</h3><div class="chips"><button class="chip" data-accion="editorFotoMovil">📷 Foto del móvil</button><button class="chip" data-accion="editorBuscarFoto">🔎 Buscar foto</button><button class="chip" data-accion="editorSinFoto">🎨 Degradado</button></div>
      ${t.fondo ? `<div class="sub">${segmento('editorFiltro', [['', 'Tal cual'], ['vivo', 'Vivo'], ['noche', 'Oscuro'], ['pastel', 'Pastel'], ['duotono', 'Duotono']], h.filtro || '')}</div>` : ''}
      <h3>Colores</h3><div class="colores">${color('primario', 'Principal')}${color('secundario', 'Secundario')}${color('acento', 'Acento')}${color('fondo', 'Fondo')}${color('superficie', 'Tarjetas')}${color('texto', 'Texto')}</div>
      ${segmento('editorModo', [['oscuro', 'Oscuro'], ['claro', 'Claro']], c.modo)}
      <h3>Iconos</h3><div class="chips">${[['ph', 'Phosphor'], ['solar', 'Solar'], ['mdi', 'Material'], ['tabler', 'Tabler'], ['lucide', 'Lucide'], ['ri', 'Remix'], ['fluent', 'Fluent']].map(([v, n]) => `<button class="chip ${t.iconos.coleccion === v ? 'on' : ''}" data-accion="editorColeccion" data-v="${v}">${n}</button>`).join('')}</div>
      <div class="chips">${ESTILOS.map(([v, n]) => `<button class="chip peq ${t.iconos.estilo === v ? 'on' : ''}" data-accion="editorEstilo" data-v="${v}">${n}</button>`).join('')}</div>
      <div class="chips">${FORMAS.map(([v, n]) => `<button class="chip peq ${t.iconos.forma === v ? 'on' : ''}" data-accion="editorForma" data-v="${v}">${n}</button>`).join('')}</div>
      <h3>Letra</h3><div class="chips">${POPULARES.slice(0, 16).map((id) => { const fam = id.split('-').map((x) => x[0].toUpperCase() + x.slice(1)).join(' '); cargarLetra(id, fam);
        return `<button class="chip ${t.letra?.id === id ? 'on' : ''}" data-accion="editorLetra" data-v="${id}" style="font-family:'${fam}'">${fam}</button>`; }).join('')}</div>
      <h3>Sonido de notificación</h3><input class="campo" data-campo="sonido" value="${esc(t.sonido?.busca || '')}" placeholder="Qué sonido buscar (campanas, piano…)"></div>
    <div class="botones grandes"><button class="boton" data-accion="editorListo">Ver y aplicar</button><button class="boton claro" data-accion="editorGuardar">Guardar</button></div>`;
}

function hojaAjustes() {
  const a = st.ajustes; const yo = nube.yo() || {}; const m = st.movil || {}; const b = marcaDe(m); const v = st.version || {};
  const abierto = leerLocal('abiertos', { cuenta: true });
  const grupo = (id, t, html) => `<div class="plegable ${abierto[id] ? 'abierto' : ''}"><button class="titulo-grupo" data-accion="plegar" data-id="${id}">${t}<span class="chev">⌄</span></button><div class="grupo">${html}</div></div>`;
  return `<div class="hoja-cab"><b>Ajustes</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    ${grupo('cuenta', 'Tu cuenta', `<div class="cuenta">${yo.foto ? `<img src="${esc(yo.foto)}" alt="" referrerpolicy="no-referrer">` : ''}<div><b>${esc(yo.nombre || 'Sin cuenta')}</b><small>${esc(yo.email || '')}</small></div></div>
      ${nube.haySesion() ? '<button class="boton claro chico" data-accion="salir">Salir</button>' : '<button class="boton chico" data-accion="entrar">Entrar con Google</button>'}`)}
    ${grupo('original', '↺ Volver a lo original', `<p class="muted peq">Lo que venía en tu móvil antes de ImaginArt.</p><div class="botones">
      ${[['fondo', 'Fondo'], ['iconos', 'Iconos'], ['letra', 'Letra'], ['colores', 'Colores'], ['sonidos', 'Sonidos']].map(([k, n]) => `<button class="boton claro chico" data-accion="original" data-que="${k}">${n}</button>`).join('')}
      <button class="boton chico peligro" data-accion="original" data-que="todo">Todo</button></div>`)}
    ${grupo('copia', '☁️ Copia de seguridad', `${fila('Copia automática', 'Tus temas, lo aplicado y tus ajustes, en la nube', interruptor(a.copiaAuto, 'alternar', 'data-k="copiaAuto"'))}
      <p class="muted peq">${a.ultimaCopia ? `Última copia completa: ${new Date(a.ultimaCopia).toLocaleString('es')}` : 'Aún no has hecho una copia completa'} · ${st.mis.length} temas</p>
      <div class="botones">${st.ocupado === 'copia' ? cargando('Haciendo la copia…') : '<button class="boton chico" data-accion="hacerCopia">Hacer copia ahora</button><button class="boton claro chico" data-accion="restaurarCopia">Recuperar de la copia</button>'}</div>`)}
    ${grupo('apariencia', 'Apariencia de la app', `${fila('Modo', '', segmento('apariencia', [['sistema', 'Sistema'], ['claro', 'Claro'], ['oscuro', 'Oscuro']], a.apariencia))}
      ${fila('Con los colores de mi tema', 'La app se pone del color del tema que apliques', interruptor(a.coloresDelTema, 'alternar', 'data-k="coloresDelTema"'))}`)}
    ${grupo('inicio', '🏠 Pantalla de inicio de ImaginArt', `<p class="muted peq">Mantén pulsado el escritorio para añadir apps o widgets, y una app para moverla o quitarla. Nada se mueve solo. Con ella, los iconos, la letra y los colores del tema se ven en todo el móvil, sea de la marca que sea.</p>
      ${fila(m.esInicio ? '✓ La estás usando' : 'No la estás usando', '', botonInicio())}
      ${fila('Iconos del tema en', '', '')}<div class="sub">${segmento('iconosEn', ICONOS_EN, a.inicio.iconosEn)}</div>
      ${fila('Reloj grande', 'Arriba del escritorio', interruptor(a.inicio.reloj, 'alternarInicio', 'data-k="reloj"'))}
      ${fila('Columnas', '', segmento('columnas', [[4, '4'], [5, '5'], [6, '6']], a.inicio.columnas))}
      ${fila('Nombres de las apps', '', interruptor(a.inicio.nombres, 'alternarInicio', 'data-k="nombres"'))}
      ${fila('Barra de abajo', 'Las apps que pongas tú', interruptor(a.inicio.dock, 'alternarInicio', 'data-k="dock"'))}
      ${fila('Tamaño de los iconos', '', segmento('tamano', [[0.85, 'Pequeño'], [1, 'Normal'], [1.2, 'Grande']], a.inicio.tamano))}`)}
    ${grupo('auto', '✨ Creación automática', `${fila('Crear temas sola', 'Una vez al día: próximos eventos y lo que te gusta', interruptor(a.autoCrear, 'alternar', 'data-k="autoCrear"'))}
      ${fila('Compartirlos en la galería', 'Para que los demás también puedan usarlos', interruptor(a.compartirAuto, 'alternar', 'data-k="compartirAuto"'))}
      <p class="muted peq">Lo que ha aprendido de ti: ${esc(Object.entries(gustos().palabras).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k]) => k).join(', ') || 'aún nada')}</p>
      <button class="boton claro chico" data-accion="olvidarGustos">Olvidar lo aprendido</button>`)}
    ${grupo('paginas', '🌐 Páginas de donde saca el contenido', st.paginas ? `<p class="muted peq">${st.paginas.length} páginas, de todo el mundo. La lista crece sola.</p>
      <div class="lista-paginas">${st.paginas.map((p) => `<div class="pagina-fuente">${p.fija && p.tipo === 'imagenes' ? interruptor(!a.fuentes || a.fuentes.includes(p.id), 'fuente', `data-id="${p.id}"`) : '<span class="punto"></span>'}
        <div><b>${esc(p.nombre)}</b><small>${esc(p.que)}${p.idiomas ? ` · ${esc(p.idiomas)}` : ''}</small></div>${p.web ? `<button class="enlace" data-accion="abrir" data-url="${esc(p.web)}">Web</button>` : ''}</div>`).join('')}</div>` : '<button class="boton claro chico" data-accion="verPaginas">Ver la lista</button>')}
    ${grupo('creditos', '🎵 Créditos', `<p class="muted peq">Sonidos: composiciones de ImaginArt con muestras de instrumentos de tonejs-instruments (CC BY 3.0) y sonidos de Android (AOSP, Apache 2.0).
      Iconos: Phosphor, Material Design Icons, Tabler, Remix, Lucide, Fluent, Solar (480 Design, CC BY 4.0) y Simple Icons, a través de Iconify. Los logos son de sus marcas. Cada foto lleva su autor y su licencia al abrirla.</p>`)}
    ${grupo('movil', `📱 Tu móvil: ${esc(m.marca || '')} ${esc(m.modelo || '')}`, `<p class="muted peq">${esc(b.capa)} · Android ${esc(m.android || '?')} · pantalla ${m.ancho} × ${m.alto}</p>
      <div class="lista-cambios">${queSeCambia(m).map((x) => `<div><span>${x.solo ? '✅' : '👉'}</span><div><b>${esc(x.que)}</b><small>${esc(x.como)}</small></div></div>`).join('')}</div>
      ${m.tiendaTemas ? `<button class="boton claro chico" data-accion="temasMarca">Abrir ${esc(b.temas)}</button>` : ''}`)}
    ${grupo('version', 'Actualizar', `${fila(`${NOMBRE} ${esc(v.version || '')}`, st.nueva ? `Hay una versión nueva: ${esc(st.nueva.tag)}` : st.ultimaComprobacion?.ok ? 'Tienes la última versión' : '', st.nueva ? '<button class="boton chico" data-accion="actualizar">Actualizar</button>' : '<button class="boton claro chico" data-accion="buscarVersion">Buscar</button>')}`)}`;
}

function pintarHoja() {
  let d = $('#hoja');
  if (!st.hoja) { d?.remove(); document.body.classList.remove('con-hoja'); return; }
  if (!d) { d = document.createElement('div'); d.id = 'hoja'; d.innerHTML = '<div class="velo" data-accion="cerrar"></div><div class="panel"></div>'; document.body.appendChild(d); }
  document.body.classList.add('con-hoja');
  const h = st.hoja; const panel = d.querySelector('.panel'); const y = panel.scrollTop;
  try {
    panel.innerHTML = ({ tema: hojaTema, fondo: hojaFondo, pack: hojaPack, letra: hojaLetra, editor: hojaEditor, ajustes: hojaAjustes, iconosListos: hojaIconosListos }[h.tipo] || (() => ''))(h);
  } catch (e) {
    // Que nunca se quede la hoja en blanco: el error a la vista y a Manager Dev
    ManagerStats.fallo(e, `hoja ${h.tipo}`);
    panel.innerHTML = `<div class="hoja-cab"><b>Algo ha fallado</b><button class="cerrar" data-accion="cerrar">✕</button></div><p class="error">${esc(e.message)}</p>`;
  }
  panel.scrollTop = y;
  pintarIconos(panel);
  if (!st.apps && ['tema', 'fondo', 'pack', 'letra', 'editor'].includes(h.tipo)) misApps().then((l) => { if (l.length && st.hoja === h) pintarHoja(); });
  if (h.tipo === 'fondo') prepararArrastre(panel);
}
function abrirHoja(h) { st.hoja = h; st.ocupado = ''; const p = document.querySelector('#hoja .panel'); if (p) p.scrollTop = 0; pintarHoja(); }
function cerrarHoja() { callar(); st.hoja = null; pintarHoja(); }

/** En la hoja de un fondo: arrastrar la imagen para elegir qué parte se ve en la pantalla. */
function prepararArrastre(panel) {
  for (const e of panel.querySelectorAll('[data-arrastrar]')) {
    let ini = null;
    e.addEventListener('pointerdown', (ev) => { ini = { x: ev.clientX, y: ev.clientY, f: { ...st.hoja.foco } }; e.setPointerCapture(ev.pointerId); });
    e.addEventListener('pointermove', (ev) => {
      if (!ini) return;
      const r = e.getBoundingClientRect();
      st.hoja.foco = { x: Math.min(1, Math.max(0, ini.f.x - (ev.clientX - ini.x) / r.width)), y: Math.min(1, Math.max(0, ini.f.y - (ev.clientY - ini.y) / r.height)) };
      panel.querySelectorAll('[data-arrastrar] .fondo-movil').forEach((x) => { x.style.backgroundPosition = `${st.hoja.foco.x * 100}% ${st.hoja.foco.y * 100}%`; });
    });
    e.addEventListener('pointerup', () => { ini = null; }); e.addEventListener('pointercancel', () => { ini = null; });
  }
}

// ---------- Flujos ----------
function irA(p) { st.pestana = p; guardarLocal('pestana', p); window.scrollTo(0, 0); pintar(); cargarPestana(); }
function cargarPestana() {
  if (st.pestana === 'letras' && !st.letras.lista) todasLetras().then((l) => { st.letras.lista = l; pintar(); }).catch((e) => { st.letras.lista = []; toast(`No se pudieron cargar las letras: ${e.message}`); pintar(); });
  if (st.pestana === 'iconos') misApps().then(() => pintarIconos());
  if (st.pestana === 'sonidos' && !st.sonidos.propios.length) sonidosIncluidos().then((l) => { st.sonidos.propios = l; pintar(); });
  if (st.pestana === 'sonidos') nativo.sonidos().then((s) => { st.sonidos.actuales = s; pintar(); }).catch(() => {});
  if (st.pestana === 'inicio' && !st.galeriaCargada && nube.haySesion()) cargarGaleria();
  if (!nube.haySesion()) st.galeria = st.galeria || [];
}
async function cargarGaleria() {
  st.galeriaCargada = true; st.galeria = null; pintar();
  try { st.galeria = await galeria.listar({ orden: st.galeriaOrden }); st.estilos = galeria.estilosDe(st.galeria); } catch (e) { st.galeria = []; if (!/permiso/i.test(e.message)) toast(`Galería: ${e.message}`); }
  if (st.pestana === 'inicio') pintar();
}
async function buscar(para, texto, { evento = null } = {}) {
  const b = para === 'fondos' ? st.fondos : st.busqueda;
  const vez = (b.vez || 0) + 1;
  Object.assign(b, { vez, texto, imagenes: [], pagina: 1, evento: evento || eventoDe(texto)?.id || null, cargando: true, fin: false });
  if (st.pestana !== para) { st.pestana = para; guardarLocal('pestana', para); }
  window.scrollTo(0, 0); pintar();
  ManagerStats.evento('buscar', { p: para });
  try {
    const r = await ideasDe(b.texto, { pantalla: pantalla(), fuentes: st.ajustes.fuentes });
    if (b.vez !== vez) return; // ya se está buscando otra cosa
    b.imagenes = r.imagenes; b.traduccion = r.traduccion; b.fallos = r.fallos;
    if (r.fallos === r.total) toast('No se ha podido conectar con las páginas de fotos');
  } catch (e) { if (b.vez !== vez) return; toast(`No se pudo buscar: ${e.message}`); }
  b.cargando = false; if (st.pestana === para) pintar();
}
/** «Ver más»: las fotos nuevas se añaden debajo; lo que ya se ve no se vuelve a pintar (así no parpadea). */
async function masFotos(para) {
  const b = para === 'fondos' ? st.fondos : st.busqueda; const { vez } = b;
  if (b.cargando || b.fin) return;
  const boton = () => { const m = $(`[data-mas="${para}"]`); if (m) m.innerHTML = botonMas(b, para); };
  b.cargando = true; boton();
  const antes = b.imagenes.length;
  try {
    for (let i = 0; i < 3 && b.imagenes.length - antes < 6; i++) {
      const r = await buscarImagenes(b.texto, { pantalla: pantalla(), fuentes: st.ajustes.fuentes, pagina: b.pagina + 1 });
      if (b.vez !== vez) return;
      if (r.total && r.fallos === r.total) throw new Error('sin conexión con las páginas de fotos');
      b.pagina++;
      const vistos = new Set(b.imagenes.flatMap((x) => [x.id, x.url]));
      b.imagenes = [...b.imagenes, ...r.imagenes.filter((x) => !vistos.has(x.id) && !vistos.has(x.url))];
    }
    b.fin = b.imagenes.length === antes;
  } catch (e) { if (b.vez !== vez) return; toast(`No se pudo buscar más: ${e.message}`); }
  b.cargando = false;
  const rejilla = $(`[data-rejilla="${para}"]`); if (!rejilla) return;
  rejilla.insertAdjacentHTML('beforeend', b.imagenes.slice(antes).map((im, i) => fotoHtml(im, antes + i, para === 'fondos' ? 'verFondo' : 'temaDeFoto')).join(''));
  boton(); pintado = paginaHtml();
}
async function abrirTemaDeImagen(img, { texto = '', evento = null } = {}) {
  abrirHoja({ tipo: 'tema', temas: [], i: 0, partes: partesBase() }); st.ocupado = 'Sacando los colores de la foto y creando 5 versiones…'; pintarHoja();
  try {
    const temas = await Promise.race([new Promise((_, mal) => setTimeout(() => mal(new Error('la foto tarda demasiado en descargarse')), 45_000)), cincoTemas(img, { texto: texto || img.titulo, evento: evento && EVENTOS.find((e) => e.id === evento), estilos: st.estilos, origen: img.local ? 'foto' : 'imagen' })]);
    recordar(temas); aprender('ver', { texto });
    const g = gustos(); const fav = Object.entries(g.variantes).sort((a, b) => b[1] - a[1])[0]?.[0];
    st.hoja = { tipo: 'tema', temas, i: Math.max(0, temas.findIndex((t) => t.variante === fav)), partes: partesBase() }; st.ocupado = '';
    ManagerStats.evento('tema_creado', { o: img.local ? 'foto' : 'imagen' });
  } catch (e) { st.ocupado = ''; cerrarHoja(); toast(`No se pudo crear el tema: ${e.message}`); }
  pintarHoja();
}
const partesBase = () => ({ fondo: true, colores: true, iconos: true, letra: true, sonido: false, tono: false, despertador: false, donde: 'ambos', ...leerLocal('partes', {}) });
async function desdeFoto() {
  try {
    const f = await nativo.elegirFoto();
    await abrirTemaDeImagen({ id: `local-${f.id}`, url: f.url, vista: f.miniatura || f.url, ancho: f.ancho, alto: f.alto, titulo: 'Mi foto', fuente: 'Tu foto', local: f.id }, { texto: 'Mi foto' });
  } catch (e) { if (!/Sin foto|cancel/i.test(e.message)) toast(e.message); }
}
async function crearMas(forzar = true) {
  if (st.creandoSola) return;
  st.creandoSola = true; if (st.pestana === 'inicio') pintar();
  try {
    const r = await crearSola({ pantalla: pantalla(), fuentes: st.ajustes.fuentes, estilos: st.estilos, forzar,
      alCrear: (g) => { st.auto = [g, ...st.auto].slice(0, 12); guardarLocal('autoTemas', st.auto); if (st.pestana === 'inicio') pintar(); } });
    if (forzar && r && !r.length) toast('No se han podido descargar fotos ahora. Prueba en un rato.');
    if (r?.length) {
      ManagerStats.evento('auto_creado', { n: r.length });
      // Los que crea ImaginArt sola van también a la galería de todos (la versión fiel de cada uno)
      if (st.ajustes.compartirAuto && nube.haySesion()) for (const g of r) galeria.publicar(g.temas[0], { creadoPor: 'imaginart' }).catch(() => {});
    }
  } catch (e) { if (forzar) toast(`No se pudieron crear: ${e.message}`); }
  st.creandoSola = false; if (st.pestana === 'inicio') pintar();
}
function temaPersonalizado(base) {
  const t = base ? JSON.parse(JSON.stringify(base)) : { ...temasDeColor(st.aplicado?.tema?.colores?.primario || '#7C5CFF', { texto: 'Mi tema' })[0], nombre: 'Mi tema' };
  t.id = base && st.mis.some((x) => x.id === base.id) ? base.id : nuevoId(); t.origen = 'personalizado'; delete t.galeria; delete t.autor; delete t.autorNombre;
  abrirHoja({ tipo: 'editor', tema: t, filtro: '' });
}
async function instalarPack(h) {
  const colores = h.colores === 'pack' && h.pack.colores ? h.pack.colores : st.aplicado?.tema?.colores || h.pack.colores || BASE_OSCURO;
  const pack = { ...h.pack, forma: h.forma || h.pack.forma, estilo: h.estilo || h.pack.estilo };
  st.ocupado = 'Dibujando los iconos de todas tus apps…'; pintarHoja();
  try {
    const apps = await misApps(); const ic = {};
    for (const a of apps) ic[a.paquete] = await dibujar(a, pack, colores);
    await nativo.guardarIconos(pack.id, ic);
    guardarLocal('packIconos', pack.id); enviarAjustesInicio();
    ManagerStats.evento('iconos_instalados', { p: pack.id });
    st.ocupado = ''; toast(`${apps.length} iconos listos`);
    if (!st.movil?.esInicio) { st.hoja = { tipo: 'iconosListos', pack }; } else cerrarHoja();
  } catch (e) { st.ocupado = ''; toast(`No se pudo: ${e.message}`); }
  pintarHoja();
}
async function crearAccesosDirectos() {
  const marcadas = [...document.querySelectorAll('[data-acceso]:checked')].map((x) => st.apps[Number(x.dataset.acceso)]).filter(Boolean);
  if (!marcadas.length) return toast('Elige alguna app');
  const t = st.hoja.tema; const pack = t ? t.iconos : { ...st.hoja.pack };
  const colores = t?.colores || st.aplicado?.tema?.colores || st.hoja.pack?.colores || BASE_OSCURO;
  const lista = [];
  for (const a of marcadas) lista.push({ paquete: a.paquete, nombre: a.nombre, icono: await dibujar(a, pack, colores) });
  try { const r = await nativo.crearAccesos(lista); toast(`Pedidos ${r.n || lista.length} accesos: acepta cada uno en tu pantalla de inicio`); } catch (e) { toast(e.message); }
}
async function usarLetra(f) {
  st.ocupado = 'Descargando la letra…'; pintarHoja();
  try {
    const a = await archivosLetra(f.id); if (!a.ttf) throw new Error('Esta letra no tiene archivo para Android');
    await nativo.instalarLetra(f.familia, a.ttf);
    const base = st.aplicado?.tema || { id: 'letra', nombre: f.familia, colores: BASE_OSCURO, iconos: PACKS[0], variante: '' };
    st.aplicado = { tema: { ...base, letra: { id: f.id, familia: f.familia } }, partes: { ...(st.aplicado?.partes || {}), letra: true }, en: ahora() };
    guardarLocal('aplicado', st.aplicado); enviarAjustesInicio(); aplicarApariencia();
    ManagerStats.evento('letra_instalada', { l: f.id }); toast(`${f.familia} puesta en ImaginArt y su pantalla de inicio`);
  } catch (e) { toast(`No se pudo: ${e.message}`); }
  st.ocupado = ''; pintarHoja(); pintar();
}
const audio = new Audio();
const marcarSonando = (id) => { st.sonidos.sonando = id; document.querySelectorAll('.play[data-id]').forEach((e) => { const on = e.dataset.id === id; e.classList.toggle('on', on); e.textContent = on ? '❚❚' : '▶'; }); if (st.pestana === 'sonidos') pintado = paginaHtml(); };
audio.addEventListener('ended', () => marcarSonando(''));
let urlAudio = '';
const callar = () => { if (st.sonidos.sonando) { audio.pause(); marcarSonando(''); } };
async function escuchar(s) {
  if (st.sonidos.sonando === s.id) { audio.pause(); marcarSonando(''); return; }
  audio.pause(); marcarSonando(s.id);
  try {
    let src = s.url;
    // Los de la app se leen enteros: servidos desde la APK, el reproductor no puede ir pidiéndolos a trozos
    if (s.incluido) { const b = await (await fetch(s.url)).blob(); if (st.sonidos.sonando !== s.id) return; if (urlAudio) URL.revokeObjectURL(urlAudio); src = urlAudio = URL.createObjectURL(b); }
    audio.src = src; await audio.play();
  } catch (e) { if (e.name === 'AbortError') return; if (st.sonidos.sonando === s.id) marcarSonando(''); toast('No se puede reproducir'); }
}

// ---------- Actualizar la app ----------
async function buscarActualizacion(silencioso) {
  if (nativo.entorno === 'web') return;
  const nombre = 'ImaginArt.apk';
  try {
    st.version = st.version || await nativo.version();
    const r = await nativo.pedir(`${SERVICIO}/v/${REPO}?archivo=${nombre}&app=${APP}&correo=${encodeURIComponent(nube.yo()?.email || '')}`);
    if (!r.ok) throw new Error(r.status === 404 ? 'aún no hay ninguna versión publicada' : `el servidor responde ${r.status}`);
    const v = r.json(); const a = (v.archivos || []).find((x) => x.nombre === nombre);
    st.nueva = a && Number(v.numero) > (st.version.numero || 0) ? { tag: v.tag, url: a.url, notas: v.notas } : null;
    st.ultimaComprobacion = { ok: true, tag: v.tag, cuando: ahora() };
    if (st.nueva && silencioso) toast(`Hay una versión nueva de ImaginArt (${v.tag})`);
    if (!silencioso && !st.nueva) toast('Tienes la última versión');
  } catch (e) { st.ultimaComprobacion = { ok: false, error: e.message }; if (!silencioso) toast(`No se pudo comprobar: ${e.message}`); }
  pintar(); pintarHoja();
}
window.managerActualizando = (t) => toast(t, 6000);

// ---------- Botones ----------
document.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-accion]'); if (!el) return;
  const a = el.dataset.accion; const h = st.hoja;
  if (el.tagName === 'A') ev.preventDefault();
  switch (a) {
    case 'pestana': irA(el.dataset.p); break;
    case 'cerrar': if (ev.target === el || el.classList.contains('cerrar')) cerrarHoja(); break;
    case 'ajustes': abrirHoja({ tipo: 'ajustes' }); buscarActualizacion(true); break;
    case 'entrar': st.errorEntrar = ''; st.esperandoNavegador = true; nativo.entrarConGoogle(); pintar(); break;
    case 'probarWeb': st.sinCuenta = true; pintar(); cargarPestana(); break;
    case 'salir': salir(); break;
    case 'abrir': nativo.abrir(el.dataset.url); break;
    case 'actualizar': if (st.nueva) { ManagerStats.evento('actualizar', { a: st.nueva.tag }); nativo.actualizar(st.nueva.url, st.nueva.tag); toast('Descargando la actualización…'); } break;
    case 'buscarVersion': buscarActualizacion(false); break;
    case 'buscarTema': buscar('crear', el.dataset.q, { evento: el.dataset.evento || null }); break;
    case 'buscarFondo': buscar('fondos', el.dataset.q); break;
    case 'buscarSonido': buscarSonido(el.dataset.q); break;
    case 'masFotos': masFotos(el.dataset.para); break;
    case 'otrasIdeas': { st.semilla = String(Math.random()); const x = $('#inspiracion'); if (x) x.outerHTML = inspiracion(); break; }
    case 'iconosEn': cambiarAjuste('inicio', { ...st.ajustes.inicio, iconosEn: el.dataset.v }); pintarHoja(); break;
    case 'enfocarBuscar': $('.buscador input')?.focus(); break;
    case 'desdeFoto': desdeFoto(); break;
    case 'personalizado': temaPersonalizado(null); break;
    case 'temaDeFoto': abrirTemaDeImagen(st.busqueda.imagenes[Number(el.dataset.i)], { texto: st.busqueda.texto, evento: st.busqueda.evento }); break;
    case 'verTema': { const t = TEMAS.get(el.dataset.id) || st.mis.find((x) => x.id === el.dataset.id) || (st.aplicado?.tema?.id === el.dataset.id ? st.aplicado.tema : null);
      if (!t) break; const grupo = st.auto.find((g) => g.temas.some((x) => x.id === t.id))?.temas;
      abrirHoja({ tipo: 'tema', temas: grupo || [t], i: grupo ? grupo.findIndex((x) => x.id === t.id) : 0, partes: partesBase() }); aprender('ver', { tema: t }); break; }
    case 'variante': callar(); h.i = Number(el.dataset.i); pintarHoja(); break;
    case 'parte': h.partes[el.dataset.p] = !h.partes[el.dataset.p]; guardarLocal('partes', h.partes); pintarHoja(); break;
    case 'donde': h.partes.donde = el.dataset.v; guardarLocal('partes', h.partes); pintarHoja(); break;
    case 'aplicar': aplicar(h.temas[h.i], h.partes); break;
    case 'guardarTema': guardarTema(h.temas[h.i]); pintarHoja(); break;
    case 'borrarTema': borrarTema(h.temas[h.i].id); cerrarHoja(); pintar(); toast('Tema borrado'); break;
    case 'compartirTema': {
      if (!nube.haySesion()) { toast('Entra con Google para compartir'); break; }
      st.ocupado = 'Compartiendo en la galería…'; pintarHoja();
      try { const p = await galeria.publicar(h.temas[h.i]); h.temas[h.i] = p; recordar([p]); if (st.mis.some((x) => x.id === p.id)) guardarTema(p, false);
        ManagerStats.evento('tema_compartido'); toast('¡Compartido! Ya lo pueden aplicar los demás'); st.galeriaCargada = false; }
      catch (e) { toast(`No se pudo compartir: ${e.message}`, 6000); }
      st.ocupado = ''; pintarHoja(); break; }
    case 'meGusta': { const t = h.temas[h.i]; const ya = leerLocal('gustan', []); if (ya.includes(t.galeria)) break;
      guardarLocal('gustan', [...ya, t.galeria]); t.meGusta = (t.meGusta || 0) + 1; galeria.contarMeGusta(t.galeria); aprender('gusta', { tema: t }); pintarHoja(); break; }
    case 'editarTema': temaPersonalizado(h.temas[h.i]); break;
    case 'ordenGaleria': st.galeriaOrden = el.dataset.v; cargarGaleria(); break;
    case 'crearMas': crearMas(true); break;
    case 'original': volverAlOriginal(el.dataset.que); break;
    case 'verFondo': abrirHoja({ tipo: 'fondo', img: st.fondos.imagenes[Number(el.dataset.i)], foco: { x: 0.5, y: 0.5 }, donde: 'ambos' }); break;
    case 'dondeFondo': h.donde = el.dataset.v; pintarHoja(); break;
    case 'ponerFondo': {
      st.ocupado = 'Poniendo el fondo a la medida de tu pantalla…'; pintarHoja();
      try { if (!leerLocal('fondoOriginal', false)) { const r = await nativo.guardarFondoOriginal(); guardarLocal('fondoOriginal', !!r?.ok || 'fabrica'); }
        await ponerFondoSeguro({ ...h.img, foco: h.foco }, { donde: h.donde }); ManagerStats.evento('fondo_puesto', { f: h.img.fuente }); toast('¡Fondo puesto!'); }
      catch (e) { toast(`No se pudo: ${e.message}`); }
      st.ocupado = ''; pintarHoja(); break; }
    case 'temaDeFondo': { const img = { ...h.img, foco: h.foco }; abrirTemaDeImagen(img, { texto: st.fondos.texto }); break; }
    case 'verPack': abrirHoja({ tipo: 'pack', pack: PACKS.find((p) => p.id === el.dataset.id), colores: 'tema' }); misApps().then(() => pintarHoja()); break;
    case 'verColeccion': { const c = st.colecciones.find((x) => x.prefijo === el.dataset.p);
      abrirHoja({ tipo: 'pack', pack: { id: `col-${c.prefijo}`, nombre: c.nombre, coleccion: c.prefijo, estilo: 'relleno', forma: 'squircle', desc: '' }, colores: 'tema' }); misApps().then(() => pintarHoja()); break; }
    case 'cargarColecciones': coleccionesIconos().then((l) => { st.colecciones = l; pintar(); }).catch((e) => toast(e.message)); break;
    case 'formaPack': h.forma = el.dataset.v; pintarHoja(); break;
    case 'estiloPack': h.estilo = el.dataset.v; pintarHoja(); break;
    case 'coloresPack': h.colores = el.dataset.v; pintarHoja(); break;
    case 'instalarPack': instalarPack(h); break;
    case 'crearAccesos': crearAccesosDirectos(); break;
    case 'volverInicio': nativo.volverInicio().then(() => toast('Ya tienes la pantalla de inicio de tu móvil. Si Android pregunta, elige la suya.', 5000)).catch(() => nativo.elegirInicio()); break;
    case 'usarInicio': nativo.elegirInicio(); toast('Elige «ImaginArt» como pantalla de inicio (y «Siempre»)', 5000); break;
    case 'temasMarca': nativo.abrirTemasMarca(); break;
    case 'catLetra': st.letras.cat = el.dataset.v; st.letras.pagina = 1; pintar(); break;
    case 'alfabeto': st.letras.alfabeto = el.dataset.v; st.letras.pagina = 1; pintar(); break;
    case 'masLetras': {
      // Las nuevas, debajo: sin volver a pintar las que ya se ven
      const nuevo = document.createElement('div'); const antes = document.querySelectorAll('.lista-letras .letra').length; st.letras.pagina++;
      pintado = paginaHtml(); nuevo.innerHTML = pintado;
      $('.lista-letras').append(...[...nuevo.querySelectorAll('.lista-letras .letra')].slice(antes)); $('[data-mas="letras"]').replaceWith(nuevo.querySelector('[data-mas="letras"]')); break; }
    case 'verLetra': abrirHoja({ tipo: 'letra', letra: st.letras.lista.find((f) => f.id === el.dataset.id) }); break;
    case 'usarLetra': usarLetra(h.letra); break;
    case 'letrasSistema': { const r = await nativo.abrirLetrasSistema().catch(() => null); if (!r?.ok) toast(marcaDe(st.movil).letras, 6000); break; }
    case 'escuchar': { const s = sonidosALaVista().find((x) => x.id === el.dataset.id); if (s) escuchar(s); break; }
    case 'oirTema': { const s = await sonidoDelTema(h.temas[h.i], el.dataset.tipo); if (s) escuchar(s); break; }
    case 'otroSonido': {
      const t = h.temas[h.i]; const { tipo } = el.dataset; const l = await sonidosPara(t, tipo); const ya = await sonidoDelTema(t, tipo);
      const s = l[(l.indexOf(ya) + 1) % l.length]; t.sonidos = { ...t.sonidos, [tipo]: s.id }; pintarHoja(); escuchar(s); break; }
    case 'tipoSonido': st.sonidos.tipo = el.dataset.v; pintar(); break;
    case 'bibliotecaSonidos': st.sonidos.texto = ''; st.sonidos.lista = []; pintar(); break;
    case 'ponerSonido': { const s = sonidosALaVista().find((x) => x.id === el.dataset.id); if (!s) break; const tipo = el.dataset.tipo;
      toast('Poniendo el sonido…');
      try { const r = await nativo.ponerSonido(s.url, tipo, s.titulo);
        if (r?.permiso === false) toast('Da permiso a ImaginArt para «Modificar ajustes del sistema» y vuelve a pulsar', 6000);
        else { toast(`¡Puesto como ${({ llamada: 'tono de llamada', notificacion: 'sonido de notificación', alarma: 'alarma' })[tipo]}!`); ManagerStats.evento('sonido_puesto', { t: tipo }); st.sonidos.actuales = await nativo.sonidos(); pintar(); } }
      catch (e) { toast(`No se pudo: ${e.message}`); } break; }
    // Editor
    case 'editorFotoMovil': try { const f = await nativo.elegirFoto(); h.tema.fondo = { url: f.url, vista: f.miniatura || f.url, ancho: f.ancho, alto: f.alto, local: f.id, fuente: 'Tu foto', foco: { x: 0.5, y: 0.5 }, filtro: null }; pintarHoja(); } catch { /* sin foto */ } break;
    case 'editorBuscarFoto': cerrarHoja(); irA('fondos'); toast('Elige una foto y pulsa «Crear 5 temas con esta foto»', 5000); break;
    case 'editorSinFoto': h.tema.fondo = null; pintarHoja(); break;
    case 'editorFiltro': { h.filtro = el.dataset.v; const t = h.tema;
      const f = { '': null, vivo: { saturacion: 1.28, contraste: 1.08 }, noche: { saturacion: 0.9, oscurecer: 0.38 }, pastel: { saturacion: 0.72, brillo: 1.1, contraste: 0.92 },
        duotono: { duotono: [lch(0.16, 0.06, hexALch(t.colores.primario)[2]), lch(0.86, 0.15, hexALch(t.colores.primario)[2])] } }[h.filtro];
      t.fondo.filtro = f; pintarHoja(); break; }
    case 'editorModo': h.tema.colores.modo = el.dataset.v; pintarHoja(); break;
    case 'editorColeccion': h.tema.iconos = { ...h.tema.iconos, coleccion: el.dataset.v }; pintarHoja(); break;
    case 'editorEstilo': h.tema.iconos = { ...h.tema.iconos, estilo: el.dataset.v }; pintarHoja(); break;
    case 'editorForma': h.tema.iconos = { ...h.tema.iconos, forma: el.dataset.v }; pintarHoja(); break;
    case 'editorLetra': h.tema.letra = { id: el.dataset.v, familia: el.dataset.v.split('-').map((x) => x[0].toUpperCase() + x.slice(1)).join(' ') }; pintarHoja(); break;
    case 'editorGuardar': guardarTema(h.tema); break;
    case 'editorListo': recordar([h.tema]); abrirHoja({ tipo: 'tema', temas: [h.tema], i: 0, partes: partesBase() }); break;
    // Ajustes
    case 'plegar': { const ab = leerLocal('abiertos', {}); ab[el.dataset.id] = !ab[el.dataset.id]; guardarLocal('abiertos', ab);
      if (el.dataset.id === 'paginas' && ab.paginas && !st.paginas) paginas().then((l) => { st.paginas = l; pintarHoja(); }).catch(() => { st.paginas = PAGINAS; pintarHoja(); }); pintarHoja(); break; }
    case 'verPaginas': paginas().then((l) => { st.paginas = l; pintarHoja(); }).catch(() => { st.paginas = PAGINAS; pintarHoja(); }); break;
    case 'alternar': cambiarAjuste(el.dataset.k, !st.ajustes[el.dataset.k]); pintarHoja(); break;
    case 'alternarInicio': cambiarAjuste('inicio', { ...st.ajustes.inicio, [el.dataset.k]: !st.ajustes.inicio[el.dataset.k] }); pintarHoja(); break;
    case 'columnas': cambiarAjuste('inicio', { ...st.ajustes.inicio, columnas: Number(el.dataset.v) }); pintarHoja(); break;
    case 'tamano': cambiarAjuste('inicio', { ...st.ajustes.inicio, tamano: Number(el.dataset.v) }); pintarHoja(); break;
    case 'apariencia': cambiarAjuste('apariencia', el.dataset.v); pintarHoja(); break;
    case 'fuente': { const todas = PAGINAS.filter((p) => p.tipo === 'imagenes').map((p) => p.id); const ahoraF = st.ajustes.fuentes || todas;
      const nuevas = ahoraF.includes(el.dataset.id) ? ahoraF.filter((x) => x !== el.dataset.id) : [...ahoraF, el.dataset.id];
      cambiarAjuste('fuentes', nuevas.length === todas.length ? null : nuevas.length ? nuevas : null); pintarHoja(); break; }
    case 'hacerCopia': hacerCopia(); break;
    case 'restaurarCopia': restaurarCopia(false); break;
    case 'olvidarGustos': guardarLocal('gustos', null); try { localStorage.removeItem('imaginart-gustos'); } catch { /* nada */ } toast('Olvidado'); pintarHoja(); break;
    default: break;
  }
});
document.addEventListener('submit', (ev) => {
  const f = ev.target.closest('[data-buscar]'); if (!f) return;
  ev.preventDefault();
  const q = String(new FormData(f).get('q') || '').trim(); f.querySelector('input')?.blur();
  const para = f.dataset.buscar;
  if (para === 'letras') { st.letras.texto = q; st.letras.pagina = 1; pintar(); return; }
  if (!q) return;
  if (para === 'sonidos') buscarSonido(q); else buscar(para, q);
});
document.addEventListener('input', (ev) => {
  const e = ev.target;
  if (e.matches('[data-muestra]')) { st.letras.muestra = e.value; document.querySelectorAll('.lista-letras .ejemplo').forEach((x) => { x.textContent = e.value || x.closest('.letra').querySelector('small').textContent.split(' · ')[0]; }); }
  if (e.matches('[data-color]') && st.hoja?.tipo === 'editor') { st.hoja.tema.colores[e.dataset.color] = e.value.toUpperCase(); clearTimeout(e.t); e.t = setTimeout(pintarHoja, 250); }
  if (e.matches('[data-campo]') && st.hoja?.tipo === 'editor') { if (e.dataset.campo === 'nombre') st.hoja.tema.nombre = e.value; if (e.dataset.campo === 'sonido') st.hoja.tema.sonido = e.value ? { busca: e.value } : null; }
});
async function buscarSonido(q) {
  const S = st.sonidos; const vez = S.vez = (S.vez || 0) + 1;
  S.texto = q; S.cargando = true; S.lista = await buscarSonidos(q, { soloIncluidos: true }); pintar();
  try { const l = await buscarSonidos(q); if (S.vez !== vez) return; S.lista = l; } catch (e) { toast(`No se pudo buscar: ${e.message}`); }
  if (S.vez !== vez) return;
  S.cargando = false; if (st.pestana === 'sonidos') pintar();
}

// ---------- Entrar ----------
function salir() {
  ManagerStats.salir(); nube.salir(); nativo.salirDeGoogle();
  st.hoja = null; st.sinCuenta = false; pintarHoja(); pintar();
}
window.managerEsperandoNavegador = () => { st.esperandoNavegador = true; pintar(); };
window.managerGoogleError = (m) => { st.esperandoNavegador = false; st.errorEntrar = m || ''; pintar(); };
window.managerGoogle = async (token) => { try { await nube.entrarConTokenGoogle(token); await dentro(); } catch (e) { window.managerGoogleError(e.message); } };
window.managerVuelve = () => { nativo.movil().then((m) => { const antes = st.movil?.esInicio; st.movil = m; if (antes !== m.esInicio) { pintar(); pintarHoja(); } }).catch(() => {}); };
window.managerAtras = () => { if (st.hoja) { cerrarHoja(); return true; } if (st.pestana !== 'inicio') { irA('inicio'); return true; } return false; };
window.managerIr = (p) => { if (p === 'ajustes') abrirHoja({ tipo: 'ajustes' }); else if (PESTANAS.some(([k]) => k === p)) irA(p); };
/** Una foto o un texto compartido desde otra app («Compartir › ImaginArt»). */
window.managerCompartido = (d) => {
  if (d?.foto) abrirTemaDeImagen({ id: `local-${d.foto.id}`, url: d.foto.url, vista: d.foto.miniatura || d.foto.url, ancho: d.foto.ancho, alto: d.foto.alto, titulo: 'Foto compartida', fuente: 'Tu foto', local: d.foto.id });
  else if (d?.texto) buscar('crear', String(d.texto).slice(0, 80));
};
window.addEventListener('error', (e) => ManagerStats.fallo(e.error || e.message, 'ventana'));
window.addEventListener('unhandledrejection', (e) => ManagerStats.fallo(e.reason, 'promesa'));

async function dentro() {
  st.esperandoNavegador = false; st.errorEntrar = '';
  const yo = nube.yo();
  ManagerStats.usuario({ id: yo.uid, correo: yo.email, nombre: yo.nombre, foto: yo.foto, datos: { temas: st.mis.length } });
  ManagerPuerta.vigilar({ app: APP, nombre: NOMBRE, correo: () => nube.yo()?.email, nombreUsuario: () => nube.yo()?.nombre, salir });
  pintar(); cargarPestana();
  await restaurarCopia(true);
  buscarActualizacion(true);
  if (st.ajustes.autoCrear) setTimeout(() => crearMas(false), 2500);
}

async function arrancar() {
  aplicarApariencia();
  [st.version, st.movil] = await Promise.all([nativo.version(), nativo.movil().catch(() => null)]);
  ManagerStats.iniciar({ app: APP, version: st.version.version, plataforma: st.version.plataforma === 'android' ? 'Android' : 'web', dispositivo: st.version.dispositivo });
  enviarAjustesInicio();
  if (nube.haySesion()) await dentro(); else pintar();
}
arrancar();
