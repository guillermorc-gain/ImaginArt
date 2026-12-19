// ImaginArt: temas, fondos, iconos, letras y sonidos para el móvil, creados de cualquier foto o de lo que escribas.
import * as nativo from './nativo.js';
import * as nube from './nube.js';
import * as galeria from './galeria.js';
import ManagerStats from './manager-stats.js';
import ManagerPuerta from './manager-puerta.js';
import { APP, NOMBRE, REPO, SERVICIO } from './config.js';
import { filtroCss, lch, hexALch, VARIANTES, contraste } from './color.js';
import { urlPara, buscarSonidos, letras as todasLetras, archivosLetra, cssLetra, coleccionesIconos, paginas, PAGINAS } from './fuentes.js';
import { proximos, INSPIRACION, EVENTOS } from './eventos.js';
import { dibujar, PACKS, FORMAS, ESTILOS } from './iconos.js';
import { marcaDe, queSeCambia } from './marcas.js';
import { cincoTemas, ideasDe, crearSola, aprender, gustos, nuevoId, temasDeColor } from './creador.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ahora = () => Date.now();
const leerLocal = (k, d) => { try { const v = localStorage.getItem(`imaginart-${k}`); return v === null ? d : JSON.parse(v); } catch { return d; } };
const guardarLocal = (k, v) => { try { localStorage.setItem(`imaginart-${k}`, JSON.stringify(v)); } catch { /* sin sitio */ } };
function toast(t, ms = 3200) { const e = $('#toast'); e.textContent = t; e.classList.add('ve'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('ve'), ms); }

const AJUSTES_BASE = {
  apariencia: 'sistema', coloresDelTema: true, autoCrear: true, compartirAuto: true, copiaAuto: true, fuentes: null,
  inicio: { columnas: 4, nombres: true, tamano: 1, dock: true }, actualizado: 0,
};
const st = {
  pestana: leerLocal('pestana', 'inicio'), ajustes: { ...AJUSTES_BASE, ...leerLocal('ajustes', {}) }, hoja: null, version: null, movil: null,
  mis: leerLocal('mis', []), auto: leerLocal('autoTemas', []), aplicado: leerLocal('aplicado', null), galeria: [], galeriaOrden: 'aplicado', estilos: null,
  busqueda: { texto: '', imagenes: [], cargando: false, pagina: 1, para: 'crear' }, fondos: { texto: '', imagenes: [], cargando: false, pagina: 1 },
  apps: null, iconosHechos: new Map(), colecciones: null, letras: { lista: null, texto: '', cat: '', alfabeto: 'latin', muestra: 'ImaginArt 12:45', pagina: 1 },
  sonidos: { texto: '', lista: [], cargando: false, actuales: null, sonando: '' }, nueva: null, esperandoNavegador: false, errorEntrar: '', ocupado: '',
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
  if (letra?.id) { cargarLetra(letra.id, letra.familia); r.setProperty('--letra-titulos', `'${letra.familia}'`); } else r.removeProperty('--letra-titulos');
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
    if (d?.ajustes && (d.ajustes.actualizado || 0) > (st.ajustes.actualizado || 0)) { st.ajustes = { ...AJUSTES_BASE, ...d.ajustes }; guardarLocal('ajustes', st.ajustes); }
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
  st.mis = st.mis.filter((t) => t.id !== id); guardarLocal('mis', st.mis);
  galeria.borrarMio(id).catch(() => {});
  aprender('quitar', { tema: st.mis.find((t) => t.id === id) });
}

// ---------- Aplicar ----------
const PARTES = [['fondo', 'Fondo de pantalla'], ['colores', 'Colores'], ['iconos', 'Iconos'], ['letra', 'Letra'], ['sonido', 'Sonido de notificación']];
async function iconosDelTema(t, colores = t.colores) {
  const apps = await misApps();
  const pack = { ...t.iconos };
  const iconos = {};
  for (const a of apps) iconos[a.paquete] = await dibujar(a, pack, colores);
  return iconos;
}
async function aplicar(t, partes) {
  const pasos = []; const fallos = [];
  const paso = (txt) => { st.ocupado = txt; pintarHoja(); };
  try {
    if (!leerLocal('fondoOriginal', false) && partes.fondo) { const r = await nativo.guardarFondoOriginal(); guardarLocal('fondoOriginal', !!r?.ok || 'fabrica'); }
    if (partes.fondo && t.fondo) {
      paso('Poniendo el fondo a la medida de tu pantalla…');
      try {
        const url = t.fondo.local && !/^https?:/.test(t.fondo.url) ? t.fondo.url : urlPara(t.fondo, pantalla().ancho, pantalla().alto);
        await nativo.ponerFondo({ url, donde: partes.donde || 'ambos', foco: t.fondo.foco, zoom: t.fondo.zoom || 1, filtro: t.fondo.filtro });
        pasos.push('fondo');
      } catch (e) { fallos.push(`fondo (${e.message})`); }
    }
    if (partes.iconos) {
      paso('Dibujando los iconos de tus apps…');
      try { const ic = await iconosDelTema(t); await nativo.guardarIconos(t.id, ic); pasos.push('iconos'); } catch (e) { fallos.push(`iconos (${e.message})`); }
    }
    if (partes.letra && t.letra?.id) {
      paso('Descargando la letra…');
      try { const a = await archivosLetra(t.letra.id); if (a.ttf) await nativo.instalarLetra(t.letra.familia, a.ttf); pasos.push('letra'); } catch (e) { fallos.push(`letra (${e.message})`); }
    }
    if (partes.sonido && t.sonido) {
      paso('Buscando el sonido…');
      try {
        let s = t.sonido.url ? t.sonido : (await buscarSonidos(t.sonido.busca || t.busqueda || t.nombre, { tipo: 'notificacion' }))[0];
        if (s) { const r = await nativo.ponerSonido(s.url, 'notificacion', s.titulo || t.nombre); if (r?.permiso === false) fallos.push('sonido (da el permiso y vuelve a aplicar)'); else pasos.push('sonido'); }
      } catch (e) { fallos.push(`sonido (${e.message})`); }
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
  nativo.ajustesInicio({ ...st.ajustes.inicio, colores: a?.partes?.colores ? a.tema.colores : null, letra: a?.partes?.letra ? a.tema.letra?.familia : null,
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
      if (todo) st.aplicado = null; else { if (que === 'sonidos') p.sonido = false; else p[que] = false; st.aplicado.partes = p; }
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
  if (!st.apps) st.apps = await nativo.apps().catch(() => []);
  return st.apps;
}
async function iconoDe(app, pack, colores) {
  const k = `${pack.coleccion}|${pack.estilo}|${pack.forma}|${colores.primario}|${colores.secundario}|${app.paquete}`;
  if (!st.iconosHechos.has(k)) st.iconosHechos.set(k, dibujar(app, pack, colores, 144).catch(() => ''));
  return st.iconosHechos.get(k);
}
/** Rellena los <img data-icono> de la pantalla con los iconos del pack (sin bloquear). */
async function pintarIconos(raiz = document) {
  const apps = await misApps();
  for (const im of raiz.querySelectorAll('img[data-icono]')) {
    const [clave, i] = im.dataset.icono.split('#');
    const p = PACK_DE.get(clave); const a = apps[Number(i)];
    if (!p || !a) continue;
    iconoDe(a, p.pack, p.colores).then((src) => { if (src) im.src = src; });
  }
}
const PACK_DE = new Map(); // clave → { pack, colores } para pintarIconos
const claveDe = (pack, colores) => { const k = `${pack.coleccion}|${pack.estilo}|${pack.forma}|${colores.primario}|${colores.secundario}|${colores.modo}`; PACK_DE.set(k, { pack, colores }); return k; };

// ---------- Fondo duotono (la vista previa: el móvil hace lo mismo al ponerlo) ----------
const duotonos = new Map();
function vistaFondo(f) {
  if (!f) return '';
  if (!f.filtro?.duotono) return f.vista || f.url;
  const k = claveDuo(f);
  if (!duotonos.has(k)) {
    duotonos.set(k, '');
    nativo.miniatura(f.vista || f.url, 900).then((d) => new Promise((ok) => {
      const img = new Image(); img.onload = () => {
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        const px = x.getImageData(0, 0, c.width, c.height); const a = hexRgb(f.filtro.duotono[0]); const b = hexRgb(f.filtro.duotono[1]);
        for (let i = 0; i < px.data.length; i += 4) { const g = (0.3 * px.data[i] + 0.59 * px.data[i + 1] + 0.11 * px.data[i + 2]) / 255; for (let j = 0; j < 3; j++) px.data[i + j] = a[j] + (b[j] - a[j]) * g; }
        x.putImageData(px, 0, 0); ok(c.toDataURL('image/jpeg', 0.9));
      }; img.src = d;
    })).then((u) => { duotonos.set(k, u); document.querySelectorAll(`[data-duo="${CSS.escape(k)}"]`).forEach((e) => { e.style.backgroundImage = `url("${u}")`; }); }).catch(() => {});
  }
  return duotonos.get(k) || f.vista || f.url;
}
const hexRgb = (h) => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const claveDuo = (f) => `${f.vista}|${f.filtro.duotono.join()}`;
/** Los atributos del fondo de una vista previa (imagen con su filtro, o degradado si no tiene foto). */
function attrsFondo(f, colores) {
  if (!f) return `style="background:linear-gradient(160deg, ${colores.primario}, ${colores.secundario} 60%, ${colores.fondo})"`;
  const u = vistaFondo(f);
  return `style="background-image:url(&quot;${esc(u)}&quot;);background-position:${(f.foco?.x ?? 0.5) * 100}% ${(f.foco?.y ?? 0.5) * 100}%;${f.filtro?.duotono ? '' : `filter:${filtroCss(f.filtro)}`}"${f.filtro?.duotono ? ` data-duo="${esc(claveDuo(f))}"` : ''}`;
}

// ---------- Vista de un tema: un móvil en pequeño ----------
function movilEnPequeno(t, { grande = false } = {}) {
  const c = t.colores; const k = claveDe(t.iconos || PACKS[0], c);
  if (t.letra?.id) cargarLetra(t.letra.id, t.letra.familia);
  const n = grande ? 12 : 4;
  return `<div class="movilito ${grande ? 'grande' : ''}" style="aspect-ratio:${proporcion()};--t-prim:${c.primario};--t-texto:${c.texto};--t-sup:${c.superficie}">
    <div class="fondo-movil" ${attrsFondo(t.fondo, c)}></div>
    <div class="reloj" style="font-family:'${esc(t.letra?.familia || 'inherit')}',sans-serif;color:${contraste('#FFFFFF', c.fondo) > 3 ? '#fff' : c.texto}">12:45<small>${new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })}</small></div>
    <div class="rejilla">${Array.from({ length: n }, (_, i) => `<img data-icono="${esc(k)}#${i}" alt="">`).join('')}</div>
    ${grande ? `<div class="dock" style="background:${c.superficie}cc">${[0, 1, 2, 3].map((i) => `<img data-icono="${esc(k)}#${i + 12}" alt="">`).join('')}</div>` : ''}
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
      <div class="chips">${ev.slice(0, 4).map((e) => `<button class="chip" data-accion="buscarTema" data-q="${esc(e.busca)}" data-evento="${e.id}">${e.emoji} ${esc(e.nombre)}</button>`).join('')}
        ${['Ferrari 812', 'Águila real', 'Aurora boreal', 'Cyberpunk neón'].map((q) => `<button class="chip" data-accion="buscarTema" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    </section>
    ${a ? `<section class="tarjeta aplicado"><div>${movilEnPequeno(a.tema)}</div><div class="cuerpo"><small>Tu tema ahora</small><b>${esc(a.tema.nombre)}</b>
      <span class="muted">${PARTES.filter(([k]) => a.partes[k]).map(([, n]) => n).join(' · ') || 'Nada aplicado'}</span>
      <div class="botones"><button class="boton claro chico" data-accion="verTema" data-id="${esc(a.tema.id)}">Ver</button><button class="boton claro chico" data-accion="original" data-que="todo">↺ Volver a lo original</button></div></div></section>` : ''}
    <section><div class="titulo-seccion"><h2>✨ Creados para ti</h2><button class="enlace" data-accion="crearMas">${st.creandoSola ? 'Creando…' : 'Crear más'}</button></div>
      ${st.auto.length ? st.auto.slice(0, 6).map((g) => `<p class="motivo">${esc(g.motivo)}</p><div class="carrusel">${recordar(g.temas).map((t) => tarjetaTema(t)).join('')}</div>`).join('')
        : st.creandoSola ? cargando('ImaginArt está creando temas para ti…') : '<p class="muted">Pulsa «Crear más»: ImaginArt busca fotos de los próximos eventos y de lo que te gusta y te hace temas.</p>'}</section>
    <section><div class="titulo-seccion"><h2>📅 Próximos eventos</h2></div><div class="carrusel eventos">${ev.map((e) => `<button class="evento" data-accion="buscarTema" data-q="${esc(e.busca)}" data-evento="${e.id}" style="--c:${e.color}">
      <span class="emoji">${e.emoji}</span><b>${esc(e.nombre)}</b><small>${e.ahora ? 'Ahora' : e.dentro === 1 ? 'Mañana' : `En ${e.dentro} días`} · ${esc(e.donde)}</small></button>`).join('')}</div></section>
    <section><div class="titulo-seccion"><h2>🌍 Galería de todos</h2><div class="segmento">${[['aplicado', 'Más usados'], ['creado', 'Nuevos'], ['meGusta', 'Gustan']].map(([v, n]) => `<button class="${st.galeriaOrden === v ? 'on' : ''}" data-accion="ordenGaleria" data-v="${v}">${n}</button>`).join('')}</div></div>
      ${st.galeria === null ? cargando('Cargando la galería…') : st.galeria.length ? `<div class="rejilla-temas">${recordar(st.galeria).map((t) => tarjetaTema(t)).join('')}</div>` : '<p class="muted">Aún no hay temas compartidos. ¡Comparte el tuyo!</p>'}</section>
    <section><div class="titulo-seccion"><h2>💡 Inspiración</h2></div>${INSPIRACION.map((c) => `<div class="inspira"><b>${c.emoji} ${esc(c.nombre)}</b><div class="chips">${c.ideas.slice(0, 6).map((q) => `<button class="chip" data-accion="buscarTema" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`).join('')}</section>`;
}

function rejillaImagenes(b, accion) {
  if (b.cargando && !b.imagenes.length) return cargando();
  if (!b.imagenes.length) return b.texto ? `<p class="muted">No ha salido nada${b.fallos ? ' (algunas páginas no responden: mira tu conexión)' : ''}. Prueba con otras palabras.</p>` : '';
  const p = pantalla();
  return `${b.traduccion?.ingles && b.traduccion.ingles.toLowerCase() !== b.texto.toLowerCase() ? `<p class="muted peq">Buscado también como «${esc(b.traduccion.ingles)}»${b.traduccion.todos?.length > 2 ? ` y en ${b.traduccion.todos.length - 1} idiomas` : ''}.</p>` : ''}
    <div class="rejilla-fotos">${b.imagenes.map((im, i) => { const k = Math.min((im.ancho || 0) / p.ancho, (im.alto || 0) / p.alto);
      return `<button class="foto" data-accion="${accion}" data-i="${i}" style="aspect-ratio:${proporcion()}"><img src="${esc(im.vista)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('.foto').remove()">
        <span class="fuente">${esc(im.fuente.replace(/^Openverse · /, ''))}</span>${im.ancho ? `<span class="calidad ${k >= 1 ? 'top' : ''}">${im.ancho >= 3800 || im.alto >= 3800 ? '4K+' : `${Math.max(im.ancho, im.alto)} px`}</span>` : ''}${im.destacada ? '<span class="destacada">★</span>' : ''}</button>`; }).join('')}</div>
    ${b.imagenes.length >= 20 ? `<button class="boton claro ancho" data-accion="masFotos" data-para="${b === st.fondos ? 'fondos' : 'crear'}">${b.cargando ? 'Cargando…' : 'Ver más'}</button>` : ''}`;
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
    <div class="chips">${ev.map((e) => `<button class="chip" data-accion="buscarFondo" data-q="${esc(e.busca)}">${e.emoji} ${esc(e.nombre)}</button>`).join('')}
      ${['montañas 4k', 'espacio nebulosa', 'minimalista', 'coches deportivos', 'animales salvajes', 'arte clásico', 'océano', 'ciudad de noche'].map((q) => `<button class="chip" data-accion="buscarFondo" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="botones"><button class="boton claro chico" data-accion="original" data-que="fondo">↺ Volver al fondo original</button></div></section>
    <section>${b.texto ? rejillaImagenes(b, 'verFondo') : '<p class="muted">Busca algo o toca una de las ideas de arriba.</p>'}</section>`;
}

function iconos() {
  const t = st.aplicado?.tema; const c = t?.colores || BASE_OSCURO;
  const vista = (p) => { const k = claveDe(p, p.colores || c); return `<div class="muestra-iconos">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<img data-icono="${esc(k)}#${i}" alt="">`).join('')}</div>`; };
  return `<section class="hero pequeno"><h1>Packs de iconos</h1><p>Para todas tus apps (las que no tienen dibujo usan su icono, teñido). ${t ? 'Con los colores de tu tema.' : ''}</p>
      <div class="botones"><button class="boton claro chico" data-accion="original" data-que="iconos">↺ Iconos originales</button>
      <button class="boton claro chico" data-accion="usarInicio">${st.movil?.esInicio ? '✓ Usas la pantalla de inicio de ImaginArt' : '🏠 Usar la pantalla de inicio de ImaginArt'}</button></div></section>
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
    <section>${!L.lista ? cargando('Cargando las letras…') : `<div class="lista-letras">${vistas.map((f) => `<button class="letra" data-accion="verLetra" data-id="${esc(f.id)}">
      <span class="ejemplo" style="font-family:'${esc(f.familia)}'">${esc(L.muestra || f.familia)}</span><small>${esc(f.familia)} · ${esc({ 'sans-serif': 'Sin remates', serif: 'Con remates', handwriting: 'Manuscrita', display: 'Llamativa', monospace: 'Monoespaciada' }[f.categoria] || f.categoria)}</small>
      ${actual?.id === f.id ? '<span class="chip peq on">En uso</span>' : ''}</button>`).join('')}</div>
      ${lista.length > vistas.length ? `<button class="boton claro ancho" data-accion="masLetras">Ver más (${(lista.length - vistas.length).toLocaleString('es')})</button>` : ''}`}</section>`;
}

const TIPOS_SONIDO = [['llamada', '📞 Llamadas'], ['notificacion', '🔔 Notificaciones'], ['alarma', '⏰ Alarma']];
function sonidos() {
  const S = st.sonidos; const act = S.actuales || {};
  return `<section class="hero pequeno"><h1>Sonidos</h1><p>Tonos de llamada, notificaciones y alarma de lo que quieras.</p>
      <div class="sonidos-actuales">${TIPOS_SONIDO.map(([k, n]) => `<div><b>${n}</b><span>${esc(act[k]?.nombre || '—')}</span></div>`).join('')}</div>
      ${act.permiso === false ? '<div class="nota">Para cambiar los tonos, Android pide un permiso una vez: se abre al poner el primero.</div>' : ''}
      ${buscador('sonidos', S.texto, 'Campanas, pájaros, motor Ferrari, 8 bit…')}
      <div class="chips">${['campanas navidad', 'pájaros', 'piano', 'olas del mar', 'motor deportivo', '8 bit', 'gong', 'marimba', 'arpa', 'notificación suave'].map((q) => `<button class="chip" data-accion="buscarSonido" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <div class="botones"><button class="boton claro chico" data-accion="original" data-que="sonidos">↺ Sonidos originales</button></div></section>
    <section>${S.cargando ? cargando('Buscando sonidos…') : S.lista.length ? `<div class="lista-sonidos">${S.lista.slice(0, 40).map((s, i) => `<div class="sonido">
      <button class="play ${S.sonando === s.id ? 'on' : ''}" data-accion="escuchar" data-i="${i}">${S.sonando === s.id ? '❚❚' : '▶'}</button>
      <div class="info"><b>${esc(s.titulo)}</b><small>${esc([s.duracion ? `${s.duracion} s` : '', s.autor, s.fuente.replace(/^Openverse · /, ''), s.licencia].filter(Boolean).join(' · '))}</small></div>
      <div class="usar">${TIPOS_SONIDO.map(([k, n]) => `<button class="chip peq" data-accion="ponerSonido" data-i="${i}" data-tipo="${k}" title="${n}">${n.split(' ')[0]}</button>`).join('')}</div></div>`).join('')}</div>`
      : S.texto ? '<p class="muted">No ha salido nada. Prueba con otras palabras.</p>' : ''}</section>`;
}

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

function pintar() {
  const app = $('#app');
  if (!nube.haySesion() && !st.sinCuenta) { app.innerHTML = pantallaEntrar(); return; }
  const cuerpo = { inicio, crear, fondos, iconos, letras, sonidos }[st.pestana] || inicio;
  const y = window.scrollY;
  app.innerHTML = `${cabecera()}<main class="pagina">${cuerpo()}</main>
    <nav class="barra">${PESTANAS.map(([k, n]) => `<button class="${st.pestana === k ? 'on' : ''}" data-accion="pestana" data-p="${k}">${svgNav(k)}<span>${n}</span></button>`).join('')}</nav>`;
  window.scrollTo(0, y);
  pintarIconos(app);
}

// ---------- Hojas ----------
const interruptor = (on, accion, extra = '') => `<button class="interruptor ${on ? 'on' : ''}" data-accion="${accion}" ${extra}></button>`;
const fila = (titulo, sub, ctl) => `<div class="ajuste"><div class="q">${titulo}${sub ? `<span>${sub}</span>` : ''}</div>${ctl}</div>`;
const segmento = (accion, ops, valor, extra = '') => `<div class="segmento">${ops.map(([v, n]) => `<button class="${String(valor) === String(v) ? 'on' : ''}" data-accion="${accion}" data-v="${esc(v)}" ${extra}>${n}</button>`).join('')}</div>`;
const creditos = (f) => (f && f.fuente ? `<p class="creditos">Foto${f.autor ? ` de ${esc(f.autor)}` : ''} · ${esc(f.fuente)}${f.licencia ? ` · ${esc(f.licencia)}` : ''}${f.ancho ? ` · ${f.ancho} × ${f.alto}` : ''}
  ${f.enlace ? ` · <a href="#" data-accion="abrir" data-url="${esc(f.enlace)}">ver original</a>` : ''}</p>` : '');

function hojaTema(h) {
  const t = h.temas[h.i]; const p = h.partes; const m = st.movil || {};
  // Aún creando las 5 versiones (o no ha salido): el aviso, sin nada más
  if (!t) return `<div class="hoja-cab"><b>Creando tu tema</b><button class="cerrar" data-accion="cerrar">✕</button></div>${cargando(st.ocupado || 'Un momento…')}`;
  const yaGuardado = st.mis.some((x) => x.id === t.id);
  return `<div class="hoja-cab"><b>${esc(t.nombre)}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <div class="tema-vista">${movilEnPequeno(t, { grande: true })}</div>
    ${h.temas.length > 1 ? `<div class="variantes">${h.temas.map((x, i) => `<button class="${i === h.i ? 'on' : ''}" data-accion="variante" data-i="${i}"><span class="puntos">${[x.colores.primario, x.colores.secundario, x.colores.fondo].map((c) => `<i style="background:${c}"></i>`).join('')}</span>${esc(VARIANTES.find((v) => v[0] === x.variante)?.[1] || x.variante)}</button>`).join('')}</div>` : ''}
    <p class="muted centro">${esc(t.descripcion || '')}${t.letra?.familia ? ` · Letra ${esc(t.letra.familia)}` : ''}</p>
    <div class="grupo"><h3>Qué cambiar</h3>
      ${fila('Fondo de pantalla', '', `${interruptor(p.fondo, 'parte', 'data-p="fondo"')}`)}
      ${p.fondo && m.bloqueo !== false ? `<div class="sub">${segmento('donde', [['ambos', 'Inicio y bloqueo'], ['inicio', 'Solo inicio'], ['bloqueo', 'Solo bloqueo']], p.donde)}</div>` : ''}
      ${fila('Colores', m.materialYou ? 'Los del sistema salen del fondo nuevo' : 'De ImaginArt y su pantalla de inicio', interruptor(p.colores, 'parte', 'data-p="colores"'))}
      ${fila('Iconos', m.esInicio ? 'En la pantalla de inicio de ImaginArt' : 'Pantalla de inicio de ImaginArt o accesos directos', interruptor(p.iconos, 'parte', 'data-p="iconos"'))}
      ${fila('Letra', t.letra?.familia || '', interruptor(p.letra, 'parte', 'data-p="letra"'))}
      ${t.sonido ? fila('Sonido de notificación', 'Uno que le va al tema', interruptor(p.sonido, 'parte', 'data-p="sonido"')) : ''}
    </div>
    ${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<div class="botones grandes">
      <button class="boton" data-accion="aplicar">Aplicar</button>
      <button class="boton claro" data-accion="guardarTema">${yaGuardado ? '✓ Guardado' : 'Guardar'}</button>
      <button class="boton claro" data-accion="compartirTema">${t.galeria && t.autor === nube.yo()?.uid ? '✓ En la galería' : 'Compartir en la galería'}</button>
      <button class="boton claro" data-accion="editarTema">Personalizar</button>
      ${t.galeria && !st.mis.some((x) => x.id === t.id) ? `<button class="boton claro" data-accion="meGusta">♥ ${t.meGusta || 0}</button>` : ''}
      ${yaGuardado ? '<button class="boton claro peligro" data-accion="borrarTema">Borrar</button>' : ''}</div>`}
    ${creditos(t.fondo)}${t.autorNombre ? `<p class="creditos">Compartido por ${esc(t.autorNombre)}${t.aplicado ? ` · aplicado ${t.aplicado} veces` : ''}</p>` : ''}`;
}

function hojaFondo(h) {
  const im = h.img; const f = { ...im, foco: h.foco, filtro: null };
  return `<div class="hoja-cab"><b>${esc(im.titulo || 'Fondo')}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <div class="tema-vista"><div class="movilito grande arrastrable" data-arrastrar style="aspect-ratio:${proporcion()}"><div class="fondo-movil" ${attrsFondo(f, BASE_OSCURO)}></div>
      <div class="reloj">12:45<small>Arrastra para elegir qué se ve</small></div></div></div>
    <div class="grupo">${(st.movil?.bloqueo !== false) ? segmento('dondeFondo', [['ambos', 'Inicio y bloqueo'], ['inicio', 'Solo inicio'], ['bloqueo', 'Solo bloqueo']], h.donde) : ''}</div>
    ${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<div class="botones grandes"><button class="boton" data-accion="ponerFondo">Poner de fondo</button>
      <button class="boton claro" data-accion="temaDeFondo">Crear 5 temas con esta foto</button></div>`}
    ${creditos(im)}`;
}

function hojaPack(h) {
  const t = st.aplicado?.tema; const colores = h.colores === 'pack' && h.pack.colores ? h.pack.colores : t?.colores || h.pack.colores || BASE_OSCURO;
  const pack = { ...h.pack, forma: h.forma || h.pack.forma, estilo: h.estilo || h.pack.estilo };
  const k = claveDe(pack, colores);
  return `<div class="hoja-cab"><b>${esc(h.pack.nombre)}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <div class="muestra-iconos grande" style="background:${colores.fondo}">${(st.apps || []).slice(0, 24).map((a, i) => `<span><img data-icono="${esc(k)}#${i}" alt=""><small style="color:${colores.texto}">${esc(a.nombre)}</small></span>`).join('')}</div>
    <div class="grupo"><h3>Forma</h3><div class="chips">${FORMAS.map(([v, n]) => `<button class="chip ${pack.forma === v ? 'on' : ''}" data-accion="formaPack" data-v="${v}">${n}</button>`).join('')}</div>
      <h3>Estilo</h3><div class="chips">${ESTILOS.map(([v, n]) => `<button class="chip ${pack.estilo === v ? 'on' : ''}" data-accion="estiloPack" data-v="${v}">${n}</button>`).join('')}</div>
      ${h.pack.colores && t ? `<h3>Colores</h3>${segmento('coloresPack', [['tema', 'Los de mi tema'], ['pack', 'Los del pack']], h.colores || 'tema')}` : ''}</div>
    ${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<div class="botones grandes"><button class="boton" data-accion="instalarPack">Instalar en todas mis apps</button></div>`}
    <p class="creditos">Iconos de Iconify (${esc(pack.coleccion)}) y logos de Simple Icons.</p>`;
}

function hojaIconosListos(h) {
  return `<div class="hoja-cab"><b>Iconos listos</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <p>Android no deja a una app cambiar los iconos de otra pantalla de inicio. Tienes dos formas de verlos:</p>
    <div class="opcion"><b>🏠 Pantalla de inicio de ImaginArt</b><p class="muted">Todas tus apps con los iconos, la letra y los colores del tema. Puedes volver a la de tu móvil cuando quieras.</p>
      <button class="boton" data-accion="usarInicio">Usarla</button></div>
    <div class="opcion"><b>➕ Accesos directos</b><p class="muted">En tu pantalla de inicio de siempre, un acceso con el icono nuevo por cada app que elijas (Android pregunta por cada uno).</p>
      <div class="elegir-apps">${(st.apps || []).slice(0, 40).map((a, i) => `<label><input type="checkbox" data-acceso="${i}" ${i < 8 ? 'checked' : ''}><span>${esc(a.nombre)}</span></label>`).join('')}</div>
      <button class="boton claro" data-accion="crearAccesos">Crear accesos</button></div>
    <p class="muted peq">${esc(marcaDe(st.movil).iconos)}</p>`;
}

function hojaLetra(h) {
  const f = h.letra; cargarLetra(f.id, f.familia);
  for (const p of f.pesos.slice(0, 6)) cargarLetra(f.id, f.familia, p);
  const b = marcaDe(st.movil);
  return `<div class="hoja-cab"><b>${esc(f.familia)}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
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
    ${grupo('inicio', '🏠 Pantalla de inicio de ImaginArt', `<p class="muted peq">Con ella, los iconos, la letra y los colores del tema se ven en todo el móvil, sea de la marca que sea.</p>
      ${fila(m.esInicio ? '✓ La estás usando' : 'No la estás usando', '', `<button class="boton chico" data-accion="usarInicio">${m.esInicio ? 'Cambiar' : 'Usarla'}</button>`)}
      ${fila('Columnas', '', segmento('columnas', [[4, '4'], [5, '5'], [6, '6']], a.inicio.columnas))}
      ${fila('Nombres de las apps', '', interruptor(a.inicio.nombres, 'alternarInicio', 'data-k="nombres"'))}
      ${fila('Barra de abajo', 'Las 4 apps que más usas', interruptor(a.inicio.dock, 'alternarInicio', 'data-k="dock"'))}
      ${fila('Tamaño de los iconos', '', segmento('tamano', [[0.85, 'Pequeño'], [1, 'Normal'], [1.2, 'Grande']], a.inicio.tamano))}`)}
    ${grupo('auto', '✨ Creación automática', `${fila('Crear temas sola', 'Una vez al día: próximos eventos y lo que te gusta', interruptor(a.autoCrear, 'alternar', 'data-k="autoCrear"'))}
      ${fila('Compartirlos en la galería', 'Para que los demás también puedan usarlos', interruptor(a.compartirAuto, 'alternar', 'data-k="compartirAuto"'))}
      <p class="muted peq">Lo que ha aprendido de ti: ${esc(Object.entries(gustos().palabras).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k]) => k).join(', ') || 'aún nada')}</p>
      <button class="boton claro chico" data-accion="olvidarGustos">Olvidar lo aprendido</button>`)}
    ${grupo('paginas', '🌐 Páginas de donde saca el contenido', st.paginas ? `<p class="muted peq">${st.paginas.length} páginas, de todo el mundo. La lista crece sola.</p>
      <div class="lista-paginas">${st.paginas.map((p) => `<div class="pagina-fuente">${p.fija && p.tipo === 'imagenes' ? interruptor(!a.fuentes || a.fuentes.includes(p.id), 'fuente', `data-id="${p.id}"`) : '<span class="punto"></span>'}
        <div><b>${esc(p.nombre)}</b><small>${esc(p.que)}${p.idiomas ? ` · ${esc(p.idiomas)}` : ''}</small></div>${p.web ? `<button class="enlace" data-accion="abrir" data-url="${esc(p.web)}">Web</button>` : ''}</div>`).join('')}</div>` : '<button class="boton claro chico" data-accion="verPaginas">Ver la lista</button>')}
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
  if (h.tipo === 'fondo') prepararArrastre(panel);
}
function abrirHoja(h) { st.hoja = h; st.ocupado = ''; const p = document.querySelector('#hoja .panel'); if (p) p.scrollTop = 0; pintarHoja(); }
function cerrarHoja() { st.hoja = null; pintarHoja(); }

/** En la hoja de un fondo: arrastrar la imagen para elegir qué parte se ve en la pantalla. */
function prepararArrastre(panel) {
  const e = panel.querySelector('[data-arrastrar]'); if (!e) return;
  let ini = null;
  e.addEventListener('pointerdown', (ev) => { ini = { x: ev.clientX, y: ev.clientY, f: { ...st.hoja.foco } }; e.setPointerCapture(ev.pointerId); });
  e.addEventListener('pointermove', (ev) => {
    if (!ini) return;
    const r = e.getBoundingClientRect();
    st.hoja.foco = { x: Math.min(1, Math.max(0, ini.f.x - (ev.clientX - ini.x) / r.width)), y: Math.min(1, Math.max(0, ini.f.y - (ev.clientY - ini.y) / r.height)) };
    e.querySelector('.fondo-movil').style.backgroundPosition = `${st.hoja.foco.x * 100}% ${st.hoja.foco.y * 100}%`;
  });
  e.addEventListener('pointerup', () => { ini = null; });
}

// ---------- Flujos ----------
function irA(p) { st.pestana = p; guardarLocal('pestana', p); window.scrollTo(0, 0); pintar(); cargarPestana(); }
function cargarPestana() {
  if (st.pestana === 'letras' && !st.letras.lista) todasLetras().then((l) => { st.letras.lista = l; pintar(); }).catch((e) => { st.letras.lista = []; toast(`No se pudieron cargar las letras: ${e.message}`); pintar(); });
  if (st.pestana === 'iconos') misApps().then(() => pintarIconos());
  if (st.pestana === 'sonidos') nativo.sonidos().then((s) => { st.sonidos.actuales = s; pintar(); }).catch(() => {});
  if (st.pestana === 'inicio' && !st.galeriaCargada && nube.haySesion()) cargarGaleria();
  if (!nube.haySesion()) st.galeria = st.galeria || [];
}
async function cargarGaleria() {
  st.galeriaCargada = true; st.galeria = null; pintar();
  try { st.galeria = await galeria.listar({ orden: st.galeriaOrden }); st.estilos = galeria.estilosDe(st.galeria); } catch (e) { st.galeria = []; if (!/permiso/i.test(e.message)) toast(`Galería: ${e.message}`); }
  if (st.pestana === 'inicio') pintar();
}
async function buscar(para, texto, { evento = null, mas = false } = {}) {
  const b = para === 'fondos' ? st.fondos : st.busqueda;
  if (!mas) { b.texto = texto; b.imagenes = []; b.pagina = 1; b.evento = evento; } else b.pagina++;
  b.cargando = true;
  if (para === 'crear' && st.pestana !== 'crear') { st.pestana = 'crear'; guardarLocal('pestana', 'crear'); window.scrollTo(0, 0); }
  pintar();
  ManagerStats.evento('buscar', { p: para });
  try {
    const r = await ideasDe(b.texto, { pantalla: pantalla(), fuentes: st.ajustes.fuentes, pagina: b.pagina });
    const vistos = new Set(b.imagenes.map((i) => i.id));
    b.imagenes = [...b.imagenes, ...r.imagenes.filter((i) => !vistos.has(i.id))]; b.traduccion = r.traduccion; b.fallos = r.fallos;
    if (r.fallos === r.total) toast('No se ha podido conectar con las páginas de fotos');
  } catch (e) { toast(`No se pudo buscar: ${e.message}`); }
  b.cargando = false; pintar();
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
const partesBase = () => ({ fondo: true, colores: true, iconos: true, letra: true, sonido: false, donde: 'ambos', ...leerLocal('partes', {}) });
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
    const r = await crearSola({ pantalla: pantalla(), fuentes: st.ajustes.fuentes, estilos: st.estilos, forzar });
    if (r?.length) {
      st.auto = [...r, ...st.auto].slice(0, 12); guardarLocal('autoTemas', st.auto);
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
audio.addEventListener('ended', () => { st.sonidos.sonando = ''; pintar(); });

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
    case 'buscarFondo': if (st.pestana !== 'fondos') { st.pestana = 'fondos'; guardarLocal('pestana', 'fondos'); } buscar('fondos', el.dataset.q); break;
    case 'buscarSonido': buscarSonido(el.dataset.q); break;
    case 'masFotos': buscar(el.dataset.para, null, { mas: true }); break;
    case 'enfocarBuscar': $('.buscador input')?.focus(); break;
    case 'desdeFoto': desdeFoto(); break;
    case 'personalizado': temaPersonalizado(null); break;
    case 'temaDeFoto': abrirTemaDeImagen(st.busqueda.imagenes[Number(el.dataset.i)], { texto: st.busqueda.texto, evento: st.busqueda.evento }); break;
    case 'verTema': { const t = TEMAS.get(el.dataset.id) || st.mis.find((x) => x.id === el.dataset.id) || (st.aplicado?.tema?.id === el.dataset.id ? st.aplicado.tema : null);
      if (!t) break; const grupo = st.auto.find((g) => g.temas.some((x) => x.id === t.id))?.temas;
      abrirHoja({ tipo: 'tema', temas: grupo || [t], i: grupo ? grupo.findIndex((x) => x.id === t.id) : 0, partes: partesBase() }); aprender('ver', { tema: t }); break; }
    case 'variante': h.i = Number(el.dataset.i); pintarHoja(); break;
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
        await nativo.ponerFondo({ url: urlPara(h.img, pantalla().ancho, pantalla().alto), donde: h.donde, foco: h.foco }); ManagerStats.evento('fondo_puesto', { f: h.img.fuente }); toast('¡Fondo puesto!'); }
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
    case 'usarInicio': nativo.elegirInicio(); toast('Elige «ImaginArt» como pantalla de inicio (y «Siempre»)', 5000); break;
    case 'temasMarca': nativo.abrirTemasMarca(); break;
    case 'catLetra': st.letras.cat = el.dataset.v; st.letras.pagina = 1; pintar(); break;
    case 'alfabeto': st.letras.alfabeto = el.dataset.v; st.letras.pagina = 1; pintar(); break;
    case 'masLetras': st.letras.pagina++; pintar(); break;
    case 'verLetra': abrirHoja({ tipo: 'letra', letra: st.letras.lista.find((f) => f.id === el.dataset.id) }); break;
    case 'usarLetra': usarLetra(h.letra); break;
    case 'letrasSistema': { const r = await nativo.abrirLetrasSistema().catch(() => null); if (!r?.ok) toast(marcaDe(st.movil).letras, 6000); break; }
    case 'escuchar': { const s = st.sonidos.lista[Number(el.dataset.i)];
      if (st.sonidos.sonando === s.id) { audio.pause(); st.sonidos.sonando = ''; } else { audio.src = s.url; audio.play().catch(() => toast('No se puede reproducir')); st.sonidos.sonando = s.id; }
      pintar(); break; }
    case 'ponerSonido': { const s = st.sonidos.lista[Number(el.dataset.i)]; const tipo = el.dataset.tipo;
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
  st.sonidos.texto = q; st.sonidos.cargando = true; st.sonidos.lista = []; pintar();
  try { st.sonidos.lista = await buscarSonidos(q); } catch (e) { toast(`No se pudo buscar: ${e.message}`); }
  st.sonidos.cargando = false; pintar();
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
