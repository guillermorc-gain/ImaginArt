// ImaginArt: temas, fondos, iconos, letras y sonidos para el móvil, creados de cualquier foto o de lo que escribas.
import * as nativo from './nativo.js';
import * as nube from './nube.js';
import * as galeria from './galeria.js';
import ManagerStats from './manager-stats.js';
import ManagerPuerta from './manager-puerta.js';
import { APP, NOMBRE, REPO, SERVICIO } from './config.js';
import { filtroCss, lch, hexALch, VARIANTES, contraste, encuadre, PALETAS, combinaciones } from './color.js';
import { urlPara, vistaDe, vistaPobre, buscarSonidos, sonidosIncluidos, letras as todasLetras, archivosLetra, cssLetra, coleccionesIconos, paginas, PAGINAS } from './fuentes.js';
import { proximos, EVENTOS, seLeeBien } from './eventos.js';
import { INSPIRACION, ideasPara, temaDe, eventoDe, barajar } from './ideas.js';
import { dibujar, PACKS, PACKS_TEMA, FORMAS, FORMAS_TEMA, ESTILOS, DIBUJAR, urlMotivo, guirnalda } from './iconos.js';
import { motivo, motivoDe, dibujosDeMotivos, MOTIVOS, NOMBRES } from './motivos.js';
import { RELOJES, COLORES_RELOJ, relojHtml, colorReloj, horaCorta, fechaLarga } from './reloj.js';
import { marcaDe, queSeCambia } from './marcas.js';
import { buscarImagenes } from './fuentes.js';
import { cincoTemas, ideasDe, crearSola, aprender, gustos, nuevoId, temasDeColor, FAMILIA } from './creador.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ahora = () => Date.now();
const leerLocal = (k, d) => { try { const v = localStorage.getItem(`imaginart-${k}`); return v === null ? d : JSON.parse(v); } catch { return d; } };
const guardarLocal = (k, v) => { try { localStorage.setItem(`imaginart-${k}`, JSON.stringify(v)); } catch { /* sin sitio */ } };
function toast(t, ms = 3200) { const e = $('#toast'); e.textContent = t; e.classList.add('ve'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('ve'), ms); }

const AJUSTES_BASE = {
  apariencia: 'sistema', coloresDelTema: true, autoCrear: true, compartirAuto: true, copiaAuto: true, fuentes: null,
  inicio: { columnas: 4, nombres: true, tamano: 1, dock: true, modo: 'ambos', relojInicio: false, relojEstilo: '' }, nitidasDatos: false, actualizado: 0,
};
const conBase = (a) => ({ ...AJUSTES_BASE, ...a, inicio: { ...AJUSTES_BASE.inicio, ...a?.inicio } });
const st = {
  pestana: leerLocal('pestana', 'inicio'), ajustes: conBase(leerLocal('ajustes', {})), hoja: null, version: null, movil: null,
  mis: leerLocal('mis', []), auto: leerLocal('autoTemas', []).filter((g) => g.v === 2), // los de antes eran la misma foto cinco veces
  aplicado: leerLocal('aplicado', null), galeria: [], galeriaOrden: 'aplicado', estilos: null,
  busqueda: { texto: '', imagenes: [], cargando: false, pagina: 1, para: 'crear' }, fondos: { texto: '', imagenes: [], cargando: false, pagina: 1 },
  apps: null, iconosHechos: new Map(), colecciones: null, letras: { lista: null, texto: '', cat: '', alfabeto: 'latin', muestra: 'ImaginArt 12:45', pagina: 1 },
  semilla: new Date().toDateString(), fondosPuestos: leerLocal('fondosPuestos', {}),
  sonidos: { texto: '', lista: [], propios: [], tipo: '', cargando: false, actuales: null, sonando: '' }, dibujos: null, antes: null, nueva: null, esperandoNavegador: false, errorEntrar: '', ocupado: '',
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
 * Pone un fondo. Si esa versión de la foto no se puede descargar, prueba con las otras: solo falla si no va ninguna.
 */
async function ponerFondoSeguro(f, { donde = 'ambos', filtro = null } = {}) {
  const local = f.local && !/^https?:/.test(f.url);
  const { ancho, alto } = pantalla();
  const urls = local ? [f.url] : [...new Set([urlPara(f, ancho, alto), /\.tiff?$/i.test(f.url) ? '' : f.url, urlPara(f, ancho, Math.round(alto * 0.75))].filter(Boolean))]; // nunca la miniatura: se vería borroso
  let error = null;
  for (const url of urls) {
    try {
      const r = await nativo.ponerFondo({ url, donde, foco: f.foco, zoom: f.zoom || 1, filtro });
      const puesto = { vista: vistaDe(f, true), url: f.url, ancho: f.ancho, foco: f.foco, filtro };
      st.fondosPuestos = { ...st.fondosPuestos, ...(donde !== 'bloqueo' ? { inicio: puesto } : {}), ...(donde !== 'inicio' && r?.bloqueo !== false ? { bloqueo: puesto } : {}) };
      guardarLocal('fondosPuestos', st.fondosPuestos);
      return r || {}; // { bloqueo: false } si la marca no ha dejado cambiar el de bloqueo
    } catch (e) { error = e; }
  }
  ManagerStats.fallo(error, 'fondo');
  throw new Error(/HTTP|conexi/i.test(error?.message) ? 'la página de la foto no la deja descargar: prueba con otra' : error?.message || 'no se pudo');
}
const PARTES = [['fondo', 'Fondo de pantalla'], ['colores', 'Colores'], ['iconos', 'Iconos'], ['letra', 'Letra'], ['reloj', 'Reloj'], ['sonido', 'Sonido de notificación'], ['tono', 'Tono de llamada'], ['despertador', 'Alarma']];
// Los sonidos de un tema: parte de la hoja → tipo de sonido del móvil
const SONIDOS_TEMA = [['sonido', 'notificacion', 'Sonido de notificación'], ['tono', 'llamada', 'Tono de llamada'], ['despertador', 'alarma', 'Alarma']];
const opcionesDeSonido = new Map();
const palabrasDeSonido = (t) => t.sonido?.busca || t.busqueda || t.nombre || '';
/** Los sonidos que le van a un tema para un tipo, el mejor primero (de los que van en la app: siempre se pueden oír y poner). */
function sonidosPara(t, tipo) {
  const q = palabrasDeSonido(t); const m = t.motivo || motivoDe(q); const k = `${tipo}|${q}|${m}`;
  if (!opcionesDeSonido.has(k)) opcionesDeSonido.set(k, (async () => {
    const todos = (await sonidosIncluidos()).filter((s) => s.tipo === tipo);
    // 1.º los hechos para ese tema (Navidad, gatos…); 2.º los que se parecen por las palabras; 3.º los demás de ImaginArt y los de Android
    const suyos = m ? todos.filter((s) => s.mot?.includes(m)).sort((a, b) => a.mot.length - b.mot.length) : [];
    const van = (await buscarSonidos(`${q} ${temaDe(t.busqueda || t.nombre)?.en || ''}`, { tipo, soloIncluidos: true })).filter((s) => s.tipo === tipo);
    const resto = barajar(todos.filter((s) => !s.mot?.length), q).sort((a, b) => (b.autor === 'ImaginArt') - (a.autor === 'ImaginArt'));
    return [...new Set([...suyos, ...van, ...resto, ...todos])];
  })().then((l) => { if (!l.length) opcionesDeSonido.delete(k); return l; }));
  return opcionesDeSonido.get(k);
}
/** El sonido que se pondrá (el mismo que se oye en la muestra): el que se haya elegido o el que mejor le va. */
async function sonidoDelTema(t, tipo) {
  const l = await sonidosPara(t, tipo);
  return l.find((s) => s.id === t.sonidos?.[tipo]) || l[0] || null;
}
/**
 * Antes de cambiar el fondo se guarda el que tienes. Si Android no deja leerlo, se para aquí y se pregunta (dar el permiso,
 * elegir la foto o seguir sin guardarlo): seguir es la función que continúa. Devuelve true si ya se puede cambiar.
 */
async function fondoDeAntes(seguir) {
  const r = await nativo.guardarAntes().catch(() => ({ listo: false }));
  st.antes = { ...st.antes, ...r };
  if (r.listo || st.sinCopiaUnaVez) { st.sinCopiaUnaVez = false; return true; }
  st.ocupado = ''; const { hoja } = st; abrirHoja({ tipo: 'guardarAntes', seguir, hoja });
  return false;
}
async function aplicar(t, partesPedidas) {
  const partes = { ...partesPedidas };
  if (partes.fondo && t.fondo && !await fondoDeAntes(() => aplicar(t, partesPedidas))) return;
  const pasos = []; const fallos = []; let bloqueo = null;
  const paso = (txt) => { st.ocupado = txt; pintarHoja(); };
  try {
    if (partes.fondo && t.fondo) {
      paso('Poniendo el fondo a la medida de tu pantalla…');
      try {
        const r = await ponerFondoSeguro(t.fondo, { donde: partes.donde || 'ambos', filtro: t.fondo.filtro });
        pasos.push('fondo'); bloqueo = r.bloqueo;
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
          st.alVolver = () => ponerSonidosDe(t, partesPedidas);
          fallos.push('sonidos (da el permiso a ImaginArt y al volver se ponen solos)'); break;
        }
        pasos.push(parte);
      } catch (e) { partes[parte] = false; fallos.push(`${nombre.toLowerCase()} (${e.message})`); }
    }
    st.aplicado = { tema: t, partes: { ...partes }, en: ahora(), bloqueo };
    // Todo lo que se pone queda en «Mis temas»
    if (!st.mis.some((x) => x.id === t.id)) guardarTema(t, false);
    guardarLocal('aplicado', st.aplicado);
    enviarAjustesInicio();
    aplicarApariencia();
    aprender('aplicar', { tema: t });
    ManagerStats.evento('tema_aplicado', { v: t.variante, o: t.origen, p: Object.keys(partes).filter((k) => partes[k] === true).join(',') });
    if (t.galeria) galeria.contarAplicado(t.galeria);
    galeria.apuntarAplicado(t, partes, st.movil ? `${st.movil.marca} ${st.movil.modelo}` : '').catch(() => {});
    st.ocupado = '';
    if (fallos.length) toast(`Aplicado. No se pudo: ${fallos.join(', ')}`, 7000);
    else toast(bloqueo === false ? 'Aplicado, menos el fondo de bloqueo' : '¡Tema aplicado!');
    st.hoja = null; irA('inicio'); // donde se ve lo que se ha cambiado y lo que falta
    if (!fallos.some((x) => x.startsWith('sonidos')) && (partes.iconos || partes.letra)) preguntarInicio();
  } catch (e) { st.ocupado = ''; toast(`No se pudo aplicar: ${e.message}`); }
  pintarHoja(); pintar();
}
/** Los sonidos del tema, al volver de dar el permiso. */
async function ponerSonidosDe(t, partes) {
  let n = 0;
  for (const [parte, tipo] of SONIDOS_TEMA) {
    if (!partes[parte]) continue;
    const s = await sonidoDelTema(t, tipo); const r = s && await nativo.ponerSonido(s.url, tipo, s.titulo).catch(() => null);
    if (r && r.permiso !== false) { n++; if (st.aplicado?.tema.id === t.id) st.aplicado.partes[parte] = true; } else if (r) return;
  }
  if (n) { guardarLocal('aplicado', st.aplicado); toast('Sonidos puestos'); pintar(); }
}
/**
 * Los iconos y la letra solo se ven en la pantalla de inicio de ImaginArt (Android no deja tocar las de las marcas): la
 * pregunta la hace Android. Si se dice que no, no se insiste: queda el botón en Inicio.
 */
async function preguntarInicio(forzar = false) {
  if (!st.movil || st.movil.esInicio || st.movil.simulado || (!forzar && leerLocal('inicioNo', false))) return;
  const r = await nativo.elegirInicio().catch(() => null);
  st.movil = await nativo.movil().catch(() => st.movil);
  if (st.movil.esInicio) { guardarLocal('inicioNo', false); toast('Listo: pulsa el botón de inicio del móvil para verlo', 5000); }
  else if (r?.ajustes) toast('Elige «ImaginArt» en la lista', 5000);
  else { guardarLocal('inicioNo', true); toast('Sigues con la pantalla de inicio de tu móvil: los iconos y la letra no se verán en ella', 6000); }
  pintar(); pintarHoja();
}
/** Lo que del tema puesto falta por hacer (lo que Android reserva a la persona o a la marca): [{ que, como, boton, accion }]. */
function faltaPorHacer(a) {
  const m = st.movil || {}; const b = marcaDe(m); const l = [];
  if (a.partes.fondo && a.partes.donde !== 'inicio') l.push(a.bloqueo === false ? { que: 'Fondo de bloqueo', como: 'Tu móvil no ha dejado cambiarlo a ImaginArt.', boton: 'Ponerlo a mano', accion: 'fondoAMano' }
    : { que: '¿No ha cambiado el fondo de bloqueo?', como: 'Ponlo desde la pantalla de tu móvil, eligiendo «Pantalla de bloqueo».', boton: 'A mano', accion: 'fondoAMano', duda: true });
  if ((a.partes.iconos || a.partes.letra) && !m.esInicio) l.push({ que: 'Iconos y letra', como: 'Se ven en la pantalla de inicio de ImaginArt. La tuya se queda como está y vuelves cuando quieras.', boton: 'Usarla', accion: 'usarInicio' });
  if (a.partes.colores && a.partes.fondo && m.sdk >= 31) l.push({ que: 'Colores del móvil', como: `Los del teléfono, los ajustes… ${b.solos ? 'salen solos del fondo. Si no han cambiado: ' : ''}${b.colores}`, boton: 'Abrir', accion: 'abrirPaleta', duda: b.solos });
  // Lo que seguro que falta, delante de lo que solo es una duda
  return l.sort((x, y) => !!x.duda - !!y.duda);
}
/** Lo que necesita la pantalla de inicio de ImaginArt (la nativa). */
function enviarAjustesInicio() {
  const a = st.aplicado;
  const l = a?.partes?.letra ? a.tema.letra : null;
  const { inicio } = st.ajustes; const rel = relojAhora();
  const enviar = (adorno) => nativo.ajustesInicio({ ...inicio, reloj: inicio.relojInicio && rel.estilo !== 'ninguno', relojEstilo: rel.estilo, relojColor: colorReloj(rel.color, a?.tema?.colores || BASE_OSCURO), relojAdorno: adorno, colores: a?.partes?.colores ? a.tema.colores : null, letra: l?.familia || null, letraNombres: seLeeBien(l?.id) ? l.familia : null,
    iconos: a?.partes?.iconos ? a.tema.id : (leerLocal('packIconos', null) || null) });
  if (rel.adorno && a?.partes?.reloj !== false) guirnalda(a.tema.iconos?.nombres ? a.tema.iconos : a.tema.motivo || a.tema.iconos?.motivo).then(enviar).catch(() => enviar('')); else enviar('');
}
/** El reloj que toca: el elegido en Ajustes para todos los temas o, si no, el del tema puesto. */
function relojAhora() {
  const a = st.aplicado; const del = a && a.partes?.reloj !== false ? a.tema.reloj : null; const mio = st.ajustes.inicio.relojEstilo;
  return { estilo: 'lineas', color: 'blanco', adorno: false, ...del, ...(mio ? { estilo: mio } : {}) };
}

/**
 * Volver a como lo tenías antes de ImaginArt: una parte o todo. Cada cosa va por su cuenta: si una falla, las demás
 * vuelven igual. fabrica: el fondo de fábrica (solo si se pide); copia: cuál de las guardadas; sinFondo: dejar el que hay.
 */
async function volverAlOriginal(que, { fabrica = false, copia = '', sinFondo = false } = {}) {
  const todo = que === 'todo'; const conFondo = (todo || que === 'fondo') && !sinFondo;
  if (conFondo && !fabrica && !copia) {
    // Con una sola copia no hay duda; con varias o ninguna, se elige viéndolas
    const a = await nativo.estadoAntes(); if (a) st.antes = a; const l = a?.copias || [];
    if (l.length === 1) copia = l[0].id; else if (a) { abrirHoja({ tipo: 'sinCopia', que }); return; }
  }
  const bien = []; const mal = []; let aviso = ''; let aMano = false;
  const paso = async (nombre, f) => { try { if (await f() !== false) bien.push(nombre); } catch (e) { mal.push(`${nombre} (${e.message})`); } };
  st.ocupado = 'Dejándolo como estaba…'; pintarHoja();
  if (conFondo) await paso('fondo', async () => {
    const r = await nativo.restaurarFondo(fabrica, copia);
    if (r?.sinCopia) throw new Error('no hay copia');
    if (r?.vivo) aviso = 'Tu fondo era animado: pulsa «Establecer» en la pantalla que se ha abierto';
    st.fondosPuestos = {}; guardarLocal('fondosPuestos', {});
    if (r?.inicio === false) throw new Error('Android no ha dejado cambiarlo');
    aMano = r?.bloqueo === false;
  });
  if (todo || que === 'iconos') await paso('iconos', async () => { await nativo.quitarIconos(); guardarLocal('packIconos', null); });
  if (todo || que === 'sonidos') await paso('sonidos', async () => {
    const r = await nativo.restaurarSonidos(); if (r?.permiso !== false) return true;
    st.alVolver = async () => { await volverAlOriginal('sonidos'); if (todo && st.movil?.esInicio) await nativo.volverInicio().catch(() => {}); }; aviso = 'Da permiso a ImaginArt para «Modificar ajustes del sistema»: al volver se ponen tus sonidos'; return false;
  });
  if (st.aplicado) {
    const p = { ...st.aplicado.partes };
    if (todo) st.aplicado = null; else { if (que === 'sonidos') { if (bien.includes('sonidos')) SONIDOS_TEMA.forEach(([x]) => { p[x] = false; }); } else p[que] = que === 'fondo' ? !bien.includes('fondo') : false; st.aplicado.partes = p; }
    guardarLocal('aplicado', st.aplicado);
  }
  enviarAjustesInicio(); aplicarApariencia();
  ManagerStats.evento('restaurar', { q: que, mal: mal.length });
  st.ocupado = ''; if (['sinCopia', 'volver'].includes(st.hoja?.tipo)) st.hoja = null;
  if (aMano) st.hoja = { tipo: 'aMano', antes: true, inicio: todo && st.movil?.esInicio }; // al cerrarla, a la pantalla de inicio de siempre
  const nombre = { fondo: fabrica ? 'Fondo de fábrica puesto' : 'Tu fondo de antes', iconos: 'Tus iconos de antes', letra: 'Tu letra de antes', colores: 'Tus colores de antes', sonidos: 'Tus sonidos de antes' }[que];
  toast(aviso || (aMano ? 'Tu fondo de antes ya está en el inicio' : mal.length ? `No se pudo: ${mal.join(', ')}` : todo ? (sinFondo ? 'Todo como antes, menos el fondo' : 'Todo como lo tenías antes de ImaginArt') : nombre), aviso || mal.length ? 8000 : 3200);
  nativo.estadoAntes().then((a) => { if (a) st.antes = a; }).catch(() => {});
  pintar(); pintarHoja();
  // Lo último, porque sale de la app: la pantalla de inicio que tenías
  if (todo && st.movil?.esInicio && !aMano && !st.alVolver) await nativo.volverInicio().catch(() => {});
}

// ---------- Apps del móvil (para los iconos) ----------
async function misApps() {
  // Si falla no se recuerda (si no, no saldría ningún icono hasta cerrar la app)
  misApps.p ||= nativo.apps().catch(() => []).then((l) => { misApps.p = null; if (l.length) st.apps = l; return l; });
  return st.apps || misApps.p;
}
async function iconoDe(app, pack, colores) {
  const k = `${claveDe(pack, colores)}|${app.paquete}`;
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
  const clave = im.dataset.icono; const src = await iconoDe(a, p.pack, p.colores); if (src) { im.src = src; iconosListos.set(clave, src); }
}
const iconosListos = new Map(); // los ya dibujados se ponen en el acto (al cambiar algo en una hoja no parpadean)
const alVerIcono = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { alVerIcono.unobserve(e.target); rellenarIcono(e.target); } }), { rootMargin: '300px' });
/** Una letra muy ancha se encoge para que quepa la hora entera (Reloj.kt hace lo mismo). */
document.fonts?.addEventListener('loadingdone', () => encajarRelojes(document));
function encajarRelojes(raiz) {
  for (const h of raiz.querySelectorAll('.m-reloj .rj-hora, .caja-reloj .rj-hora')) { h.style.zoom = ''; const c = h.closest('.m-reloj, .caja-reloj'); const w = h.getBoundingClientRect().width; const cabe = c.getBoundingClientRect().width * (h.closest('.rj-pastilla') ? 0.84 : 0.98); if (w > cabe && w) h.style.zoom = (cabe / w).toFixed(2); }
}
function pintarIconos(raiz = document) { encajarRelojes(raiz); encuadrar(raiz); for (const e of raiz.querySelectorAll('[data-nit]')) alVerFondo.observe(e); for (const im of raiz.querySelectorAll('img[data-icono]:not([src])')) { const s = iconosListos.get(im.dataset.icono); if (s) im.src = s; else alVerIcono.observe(im); } }
const PACK_DE = new Map(); // clave → { pack, colores } para pintarIconos
const claveDe = (pack, colores) => { const k = `${pack.coleccion}|${pack.estilo}|${pack.forma}|${pack.dibujos || ''}|${pack.motivo || ''}|${(pack.nombres || []).join()}|${colores.primario}|${colores.secundario}|${colores.acento}|${colores.modo}`; PACK_DE.set(k, { pack, colores }); return k; };

// ---------- Fotos nítidas ----------
// Las miniaturas de Wallhaven miden 300 px: en un móvil se ven borrosas. La app baja la foto buena, la reduce y la
// guarda (nativo.vista); mientras llega se ve la pequeña. Con datos móviles, solo la del tema que se está viendo
// (se cambia en Ajustes). De tres en tres.
const nitidas = new Map(); const enCola = []; let bajando = 0; const pedidas = new Map();
const quiereNitidas = () => !st.movil?.datosMoviles || st.ajustes.nitidasDatos;
function nitida(im, urgente = false) {
  if (nitidas.has(im.url)) return Promise.resolve(nitidas.get(im.url));
  if (!pedidas.has(im.url)) pedidas.set(im.url, new Promise((ok, mal) => { enCola[urgente ? 'unshift' : 'push']({ url: im.url, ok, mal }); siguienteNitida(); }).finally(() => pedidas.delete(im.url)));
  return pedidas.get(im.url);
}
async function siguienteNitida() {
  if (bajando >= 3 || !enCola.length) return;
  bajando++; const { url, ok, mal } = enCola.shift();
  try {
    const u = await nativo.vista(url, 1400);
    // Ya cargada, para que al cambiarla no parpadee
    await new Promise((si, no) => { const i = new Image(); i.onload = si; i.onerror = no; i.src = u; });
    nitidas.set(url, u); ok(u);
  } catch (e) { mal(e); }
  bajando--; siguienteNitida();
}
const alVerFondo = new IntersectionObserver((l) => l.forEach((e) => { if (!e.isIntersecting) return; alVerFondo.unobserve(e.target); const url = e.target.dataset.nit;
  nitida({ url }, true).then((u) => document.querySelectorAll(`[data-nit="${CSS.escape(url)}"]`).forEach((x) => { x.style.backgroundImage = `url("${u}")`; })).catch(() => {}); }), { rootMargin: '100px' });

// ---------- Fondo duotono (la vista previa: el móvil hace lo mismo al ponerlo) ----------
const duotonos = new Map();
function vistaFondo(f, grande = false) {
  if (!f) return '';
  if (!f.filtro?.duotono) return nitidas.get(f.url) || vistaDe(f, grande);
  const k = claveDuo(f);
  if (!duotonos.has(k)) {
    duotonos.set(k, '');
    nativo.miniatura(vistaPobre(f) ? f.url : vistaDe(f, true), 1400).then((d) => new Promise((ok) => {
      const img = new Image(); img.onload = () => {
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        const px = x.getImageData(0, 0, c.width, c.height); const a = hexRgb(f.filtro.duotono[0]); const b = hexRgb(f.filtro.duotono[1]);
        for (let i = 0; i < px.data.length; i += 4) { const g = (0.3 * px.data[i] + 0.59 * px.data[i + 1] + 0.11 * px.data[i + 2]) / 255; for (let j = 0; j < 3; j++) px.data[i + j] = a[j] + (b[j] - a[j]) * g; }
        x.putImageData(px, 0, 0); ok(c.toDataURL('image/jpeg', 0.9));
      }; img.src = d;
    })).then((u) => { duotonos.set(k, u); document.querySelectorAll(`[data-duo="${CSS.escape(k)}"]`).forEach((e) => { e.style.backgroundImage = `url("${u}")`; }); }).catch(() => {});
  }
  return duotonos.get(k) || nitidas.get(f.url) || vistaDe(f, grande);
}
const hexRgb = (h) => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const claveDuo = (f) => `${f.vista}|${f.filtro.duotono.join()}`;
/** Los atributos del fondo de una vista previa (imagen con su filtro, o degradado si no tiene foto). */
function attrsFondo(f, colores, grande = false) {
  if (!f) return `style="background:linear-gradient(160deg, ${colores.primario}, ${colores.secundario} 60%, ${colores.fondo})"`;
  const u = vistaFondo(f, grande);
  return `style="background-image:url(&quot;${esc(u)}&quot;);background-position:${(f.foco?.x ?? 0.5) * 100}% ${(f.foco?.y ?? 0.5) * 100}%;${f.filtro?.duotono ? '' : `filter:${filtroCss(f.filtro)}`}"${f.filtro?.duotono ? ` data-duo="${esc(claveDuo(f))}"` : vistaPobre(f) && !nitidas.has(f.url) && (grande || quiereNitidas()) ? ` data-nit="${esc(f.url)}"` : ''}`;
}

// ---------- Vista de un tema: un móvil en pequeño ----------
const ICONOS_DE_SIEMPRE = { coleccion: 'ph', estilo: 'original', forma: 'squircle' };
/** Qué apps van en la barra de abajo de la muestra (como en cualquier móvil: teléfono, mensajes, navegador y cámara) y las demás. */
function apps4() {
  const l = st.apps || []; if (apps4.de === l && apps4.r) return apps4.r;
  const busca = [/dialer|phone$|incallui|contacts/i, /messag|\bmms|whatsapp/i, /chrome|browser|sbrowser|firefox/i, /camera/i];
  const dock = []; for (const re of busca) { const i = l.findIndex((a, j) => re.test(a.paquete) && !dock.includes(j)); if (i >= 0) dock.push(i); }
  for (let i = 0; dock.length < 4 && i < 30; i++) if (!dock.includes(i)) dock.push(i);
  apps4.de = l; apps4.r = { dock, resto: Array.from({ length: Math.max(40, l.length) }, (_, i) => i).filter((i) => !dock.includes(i)) };
  return apps4.r;
}
const adornosDe = (t) => { const m = motivo(t.iconos?.nombres ? t.iconos : t.motivo || t.iconos?.motivo); return m && st.dibujos ? m.dibujos.slice(0, 3).map((n) => urlMotivo(n, st.dibujos)).filter(Boolean).map(esc) : []; };
const BARRA_ESTADO = () => `<div class="m-estado"><span>${horaCorta()}</span><i class="m-camara"></i><span><svg viewBox="0 0 44 12"><path d="M1 10h2V7H1zm4 0h2V5H5zm4 0h2V3H9zm4 0h2V1h-2zM20 4a8 8 0 0 1 10 0l-5 6z"/><rect x="33" y="2" width="9" height="8" rx="2" opacity=".5"/><rect x="33" y="2" width="6.5" height="8" rx="2"/></svg></span></div>`;
/**
 * Una pantalla del móvil tal como quedará: 'inicio' (con las apps en el escritorio o escondidas, según lo elegido), 'cajon'
 * o 'bloqueo'. mini: para las tarjetas (menos iconos). foto: { f, arrastrar } para probar un fondo suelto.
 */
function telefono(t, cual = 'inicio', { partes = null, mini = false, arrastrar = false } = {}) {
  const c = t.colores; const si = (k) => !partes || partes[k] !== false; const A = st.ajustes.inicio; const { modo } = A;
  const bloqueo = cual === 'bloqueo';
  const cambia = !partes || (partes.fondo && partes.donde !== (bloqueo ? 'inicio' : 'bloqueo'));
  const f = cambia ? t.fondo : st.fondosPuestos[bloqueo ? 'bloqueo' : 'inicio'];
  const fondo = cambia || f ? `<div class="fondo-movil" ${attrsFondo(f, c, !mini)}></div>` : '<div class="fondo-movil se-queda"><span>Tu fondo de ahora</span></div>';
  const cuerpo = () => {
    if (bloqueo) return `<div class="m-bloqueo"><span class="m-candado"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg></span><b>${horaCorta()}</b><small>${fechaLarga()}</small></div>
      <div class="m-aviso"><i style="background:${c.primario}"></i><div><b>ImaginArt</b><span>Así se verá tu pantalla de bloqueo</span></div></div>
      <div class="m-esquinas"><i>${svgMini('tel')}</i><i>${svgMini('cam')}</i></div>`;
    const k = claveDe(si('iconos') ? t.iconos || PACKS[0] : ICONOS_DE_SIEMPRE, c); const { dock, resto } = apps4();
    const letra = si('letra') && t.letra?.familia ? t.letra : null; if (letra) cargarLetra(letra.id, letra.familia);
    const nombres = !mini && A.nombres; const col = mini ? 4 : A.columnas || 4;
    const app = (i, conNombre = nombres) => `<span><img data-icono="${esc(k)}#${i}" alt="">${conNombre ? `<small${letra && seLeeBien(letra.id) ? ` style="font-family:'${esc(letra.familia)}'"` : ''}>${esc(st.apps?.[i]?.nombre || '')}</small>` : ''}</span>`;
    const rejilla = (n, desde = 0) => `<div class="m-apps" style="--col:${col}">${resto.slice(desde, desde + n).map((i) => app(i)).join('')}</div>`;
    const barra = A.dock || mini ? `<div class="m-dock" style="background:${c.superficie}99">${dock.map((i) => app(i, false)).join('')}</div>` : '';
    if (cual === 'cajon') return `<div class="m-velo" style="background:${c.fondo}cc"></div><div class="m-cajon"><div class="m-buscar" style="color:${c.texto}">Buscar apps</div>${rejilla(col * 6)}</div>`;
    const rel = si('reloj') ? { estilo: 'lineas', ...t.reloj, ...(A.relojEstilo ? { estilo: A.relojEstilo } : {}) } : { estilo: 'lineas', color: 'blanco' };
    const reloj = A.relojInicio ? relojHtml(rel, { familia: letra?.familia, colores: c, adornos: adornosDe(t) }) : '';
    if (mini) return `<div class="m-reloj">${reloj}</div><div class="m-abajo">${rejilla(A.relojInicio ? 4 : 8)}${barra}</div>`;
    // Escritorio: todas las apps a la vista, en páginas. Cajón: el escritorio limpio y las apps escondidas. Los dos: las tuyas a la vista y todas en el cajón
    if (modo === 'escritorio') return `<div class="m-reloj chico">${reloj}</div><div class="m-abajo">${rejilla(col * 5)}<div class="m-puntos"><i class="on"></i><i></i><i></i></div>${barra}</div>`;
    if (modo === 'cajon') return `<div class="m-reloj centro">${reloj}</div><div class="m-abajo"><div class="m-sube">⌃<span>Desliza para ver tus apps</span></div>${barra}</div>`;
    return `<div class="m-reloj">${reloj}</div><div class="m-abajo">${rejilla(col * 2)}<div class="m-sube">⌃</div>${barra}</div>`;
  };
  return `<div class="movilito ${mini ? 'mini' : ''} ${arrastrar ? 'arrastrable' : ''}" ${arrastrar ? 'data-arrastrar' : ''} style="aspect-ratio:${proporcion()}">${fondo}${mini ? '' : BARRA_ESTADO()}${cuerpo()}${mini ? '' : '<div class="m-gesto"></div>'}</div>`;
}
const svgMini = (q) => (q === 'tel' ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24 11 11 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1 11 11 0 0 0 .57 3.6 1 1 0 0 1-.25 1z"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 4 7.5 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.5L15 4zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z"/></svg>');
/** Las pantallas que hay que enseñar: sin cajón si todas las apps están en el escritorio. */
const PANTALLAS = () => [['bloqueo', 'Bloqueo'], ['inicio', 'Inicio'], ...(st.ajustes.inicio.modo === 'escritorio' ? [] : [['cajon', 'Cajón de apps']])];
let vistos = null; // lo último que se ha enseñado, para verlo grande
/** Los móviles de una hoja: al tocar uno se ve a pantalla completa. */
const telefonos = (t, op = {}, cuales = PANTALLAS()) => (vistos = { t, op, cuales }) && `<div class="telefonos" data-scroll="telefonos">${cuales.map(([k, n], i) => `<figure ${op.arrastrar ? '' : `data-accion="verGrande" data-i="${i}"`}>${telefono(t, k, { ...op, arrastrar: !!op.arrastrar && k !== 'cajon' && (op.partes.donde === 'ambos' || op.partes.donde === k) })}<figcaption>${n}</figcaption></figure>`).join('')}</div>`;
/** Como quedará, a tamaño real: se desliza de una pantalla a otra y se toca para salir. */
function verGrande(i = 0) {
  $('#grande')?.remove(); const { t, op: { arrastrar, ...op }, cuales } = vistos;
  const d = document.createElement('div'); d.id = 'grande'; d.dataset.accion = 'cerrarGrande';
  d.innerHTML = `<div class="tira">${cuales.map(([k]) => `<div>${telefono(t, k, op)}</div>`).join('')}</div><p class="pie-grande"><span>${cuales.map(([, n]) => n).join(' · ')}</span>Desliza para ver las demás · toca para salir</p>`;
  document.body.appendChild(d); pintarIconos(d); const tira = d.querySelector('.tira'); tira.scrollLeft = i * tira.clientWidth;
}
const tarjetaTema = (t, accion = 'verTema', extra = '', sello = '') => `<button class="tarjeta-tema" data-accion="${accion}" data-id="${esc(t.id)}" ${extra}>
  ${telefono(t, 'inicio', { mini: true })}${sello ? `<span class="sello">✓ ${sello}</span>` : ''}<span class="nombre-tema">${esc(t.nombre)}</span>
  <span class="puntos">${[t.colores.primario, t.colores.secundario, t.colores.acento, t.colores.fondo].map((x) => `<i style="background:${x}"></i>`).join('')}${t.aplicado ? `<em>✓ ${t.aplicado}</em>` : ''}</span></button>`;

// Un índice de todos los temas que hay en pantalla (por id), para abrirlos
const TEMAS = new Map();
const recordar = (l) => { for (const t of l) TEMAS.set(t.id, t); return l; };

// ---------- Pantallas ----------
const ICONOS_NAV = {
  inicio: '<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  crear: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-.6-.3-1-.6-1.4-.3-.4-.4-.8-.4-1.2 0-1 .8-1.6 1.8-1.6H17a4 4 0 0 0 4-4c0-4.4-4-7.8-9-7.8z"/><circle cx="7.5" cy="11" r="1.4" fill="var(--fondo)"/><circle cx="10.5" cy="7" r="1.4" fill="var(--fondo)"/><circle cx="15" cy="7.5" r="1.4" fill="var(--fondo)"/>',
  mios: '<path d="M3 6a2 2 0 0 1 2-2h4.5l2 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 17.2s-3.6-2.1-3.6-4.4A1.9 1.9 0 0 1 12 11.9a1.9 1.9 0 0 1 3.6.9c0 2.3-3.6 4.4-3.6 4.4z" fill="var(--fondo)"/>',
  fondos: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 17 5-5 4 4 3-3 6 6" fill="none" stroke="var(--fondo)" stroke-width="2"/><circle cx="16" cy="9" r="2" fill="var(--fondo)"/>',
  iconos: '<rect x="3" y="3" width="8" height="8" rx="2.5"/><rect x="13" y="3" width="8" height="8" rx="4"/><rect x="3" y="13" width="8" height="8" rx="4"/><rect x="13" y="13" width="8" height="8" rx="2.5"/>',
  letras: '<path d="M4 20 10 4h2l6 16h-2.5l-1.6-4.5H7.1L5.5 20zm3.9-6.7h5.2L10.5 6z"/>',
  sonidos: '<path d="M4 9v6h4l5 4V5L8 9zm12.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z"/><path d="M14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/>',
};
const PESTANAS = [['inicio', 'Inicio'], ['crear', 'Crear'], ['mios', 'Mis temas'], ['fondos', 'Fondos'], ['iconos', 'Iconos'], ['letras', 'Letras'], ['sonidos', 'Sonidos']];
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
  return `${a ? `<section class="tarjeta aplicado"><div>${telefono(a.tema, 'inicio', { mini: true })}</div><div class="cuerpo"><small>Tu tema ahora</small><b>${esc(a.tema.nombre)}</b>
      <span class="muted">${PARTES.filter(([k]) => a.partes[k] && (k !== 'reloj' || st.ajustes.inicio.relojInicio)).map(([, n]) => n).join(' · ') || 'Nada aplicado'}</span>
      <div class="botones"><button class="boton claro chico" data-accion="verTema" data-id="${esc(a.tema.id)}">Ver</button><button class="boton claro chico" data-accion="original" data-que="todo">↺ Volver a como lo tenía</button></div></div>
      ${faltaPorHacer(a).length ? `<div class="falta">${faltaPorHacer(a).map((x) => `<div class="${x.duda ? 'duda' : ''}"><div><b>${x.duda ? '' : '👉 '}${esc(x.que)}</b><small>${esc(x.como)}</small></div><button class="boton ${x.duda ? 'claro' : ''} chico" data-accion="${x.accion}">${x.boton}</button></div>`).join('')}</div>` : ''}</section>` : ''}
    <section class="hero">
      <h1>¿Qué tema te apetece?</h1><p>Escribe lo que sea, en cualquier idioma: «navidad», «ferrari 812», «águila real», «桜»…</p>
      ${buscador('crear', '', 'Crea un tema de…')}
      <div class="chips">${ev.slice(0, 3).map((e) => `<button class="chip" data-accion="buscarTema" data-q="${esc(e.nombre)}" data-evento="${e.id}">${e.emoji} ${esc(e.nombre)}</button>`).join('')}
        ${[...ev.slice(0, 2).flatMap((e) => ideasPara(e.nombre, 2, st.semilla)), ...barajar(INSPIRACION, st.semilla).slice(0, 3).flatMap((c) => ideasPara(c.nombre, 1, st.semilla))].map((q) => `<button class="chip" data-accion="buscarTema" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    </section>
    ${st.movil?.esInicio ? `<section class="tarjeta vuelve"><div><b>🏠 Usas el inicio de ImaginArt</b><p class="muted peq">El de tu móvil sigue como lo dejaste.</p></div>${botonInicio()}</section>` : ''}
    ${st.mis.length ? `<section><div class="titulo-seccion"><h2>📁 Mis temas</h2><button class="enlace" data-accion="pestana" data-p="mios">Ver los ${st.mis.length}</button></div><div class="carrusel">${recordar(st.mis.slice(0, 8)).map((t) => tarjetaTema(t)).join('')}</div></section>` : ''}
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

/**
 * Las fotos de la lista, encuadradas como quedarán (la parte con más cosas que ver, no el centro a ciegas); las que en
 * el móvil se quedarían en un color liso no se enseñan. De dos en dos y solo las que se van viendo.
 */
const fotoDe = new Map(); const porEncuadrar = []; let encuadrando = 0;
const alVerFoto = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) { alVerFoto.unobserve(e.target); porEncuadrar.push(e.target); siguienteEncuadre(); } }), { rootMargin: '200px' });
async function siguienteEncuadre() {
  if (encuadrando >= 2 || !porEncuadrar.length) return;
  encuadrando++; const e = porEncuadrar.shift(); const im = fotoDe.get(e.dataset.foto);
  try {
    if (!im.foco) { const { foco, lisa } = await nativo.miniatura(vistaDe(im), 200).then(encuadre); im.foco = foco; im.lisa = lisa && !/minimal|negro|black|liso|oscur|dark/i.test(st.busqueda.texto || ''); }
    if (im.lisa) e.hidden = true; else e.querySelector('img').style.objectPosition = `${im.foco.x * 100}% 50%`;
  } catch { /* se queda centrada */ }
  if (!im.lisa) aNitida(e, im);
  encuadrando--; siguienteEncuadre();
}
const aNitida = (e, im) => { if (vistaPobre(im) && quiereNitidas() && !nitidas.has(im.url)) nitida(im).then((u) => { const i = e.isConnected && e.querySelector('img'); if (i) i.src = u; }).catch(() => {}); };
const encuadrar = (raiz) => { for (const e of raiz.querySelectorAll('.foto[data-foto]')) { const im = fotoDe.get(e.dataset.foto); if (im?.lisa) e.hidden = true; else if (im) { if (im.foco) e.querySelector('img').style.objectPosition = `${im.foco.x * 100}% 50%`; if (!im.foco || (vistaPobre(im) && !nitidas.has(im.url))) alVerFoto.observe(e); } } };
function fotoHtml(im, i, accion) {
  fotoDe.set(im.id, im);
  const p = pantalla(); const k = Math.min((im.ancho || 0) / p.ancho, (im.alto || 0) / p.alto);
  return `<button class="foto" data-foto="${esc(im.id)}" data-accion="${accion}" data-i="${i}" style="aspect-ratio:${proporcion()}"><img src="${esc(nitidas.get(im.url) || vistaDe(im))}" alt="" loading="lazy" referrerpolicy="no-referrer">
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
  return `<section class="hero pequeno"><h1>Crear un tema</h1>${b.texto ? '' : `<p>De una foto tuya o de lo que escribas salen 5 versiones: elige la que más te guste.</p>
      <div class="tres"><button class="grande" data-accion="desdeFoto"><span>📷</span><b>Desde una foto</b><small>De tu galería</small></button>
      <button class="grande" data-accion="enfocarBuscar"><span>🔎</span><b>Desde una idea</b><small>Busca en todo internet</small></button>
      <button class="grande" data-accion="personalizado"><span>🎨</span><b>Personalizado</b><small>Tú eliges cada cosa</small></button></div>`}
      ${buscador('crear', b.texto, 'Navidad, Ferrari 812, Tokio de noche…')}</section>
    ${b.texto ? `<section><div class="titulo-seccion"><h2>Fotos de «${esc(b.texto)}»</h2><span class="muted peq">Toca una para ver sus 5 temas</span></div>${rejillaImagenes(b, 'temaDeFoto')}</section>` : ''}`;
}

/** Tus temas: los que guardas y los que has puesto (se guardan solos). */
function mios() {
  const a = st.aplicado?.tema;
  return `<section class="hero pequeno"><h1>Mis temas</h1><p>Los que guardas y los que has puesto alguna vez. Toca uno para volver a ponerlo o cambiarlo.</p>
      <div class="botones"><button class="boton chico" data-accion="pestana" data-p="crear">＋ Crear uno</button>${a || st.antes?.mio ? '<button class="boton claro chico" data-accion="original" data-que="todo">↺ Volver a como lo tenía</button>' : ''}</div></section>
    <section>${st.mis.length ? `<div class="rejilla-temas">${recordar(st.mis).map((t) => tarjetaTema(t, 'verTema', '', a && t.id === a.id ? 'Puesto' : '')).join('')}</div>` : '<p class="muted">Aún no hay ninguno. Al aplicar o guardar un tema aparece aquí.</p>'}
      <p class="muted peq">${nube.haySesion() ? 'También se guardan en tu cuenta. Si cambias de móvil: Ajustes › Copia de seguridad.' : 'Entra con Google para no perderlos al cambiar de móvil.'}</p></section>`;
}

function fondos() {
  const b = st.fondos; const ev = proximos(40).slice(0, 4);
  return `<section class="hero pequeno"><h1>Fondos de pantalla</h1><p>En la máxima calidad, recortados a tu pantalla (${pantalla().ancho} × ${pantalla().alto}).</p>
    ${buscador('fondos', b.texto, 'Busca fondos de lo que sea…')}
    <div class="chips">${ev.map((e) => `<button class="chip" data-accion="buscarFondo" data-q="${esc(e.nombre)}">${e.emoji} ${esc(e.nombre)}</button>`).join('')}
      ${barajar(['Naturaleza', 'Espacio', 'Minimalista', 'Coches', 'Animales', 'Arte', 'Océano', 'Ciudades', 'Estilos'], st.semilla).flatMap((t) => ideasPara(t, 1, st.semilla)).map((q) => `<button class="chip" data-accion="buscarFondo" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="botones"><button class="boton claro chico" data-accion="original" data-que="fondo">↺ Volver a mi fondo de antes</button></div></section>
    <section>${b.texto ? rejillaImagenes(b, 'verFondo') : '<p class="muted">Busca algo o toca una de las ideas de arriba: verás cómo queda en tu pantalla de inicio y en la de bloqueo antes de ponerlo.</p>'}</section>`;
}

function iconos() {
  const t = st.aplicado?.tema; const c = t?.colores || BASE_OSCURO;
  const vista = (p) => { const k = claveDe(p, p.colores || c); return `<div class="muestra-iconos">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<img data-icono="${esc(k)}#${i}" alt="">`).join('')}</div>`; };
  return `<section class="hero pequeno"><h1>Packs de iconos</h1><p>Para todas tus apps (las que no tienen dibujo usan su icono, teñido). ${t ? 'Con los colores de tu tema.' : ''}</p>
      <div class="botones"><button class="boton claro chico" data-accion="original" data-que="iconos">↺ Mis iconos de antes</button>
      ${botonInicio()}</div></section>
    <section><div class="titulo-seccion"><h2>🎄 Con dibujos de un tema</h2></div>${buscador('iconos', '', 'Navidad, gatos, espacio…')}<div class="rejilla-packs">${PACKS_TEMA.map((p) => `<button class="pack" data-accion="verPack" data-id="${p.id}">${vista(p)}<b>${esc(p.nombre)}</b></button>`).join('')}</div></section>
    <section><div class="titulo-seccion"><h2>Por estilo</h2></div><div class="rejilla-packs">${PACKS.map((p) => `<button class="pack" data-accion="verPack" data-id="${p.id}">${vista(p)}<b>${esc(p.nombre)}</b><small>${esc(p.desc)}</small></button>`).join('')}</div></section>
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
      <div class="botones"><button class="boton claro chico" data-accion="original" data-que="letra">↺ Mi letra de antes</button><button class="boton claro chico" data-accion="letrasSistema">Letra de todo el móvil</button></div></section>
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
      <div class="botones"><button class="boton claro chico" data-accion="original" data-que="sonidos">↺ Mis sonidos de antes</button></div></section>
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
      <div><i>↺</i><span><b>Siempre puedes volver</b><span>Al fondo, los iconos, la letra y los sonidos que tenías antes.</span></span></div>
      <div><i>☁️</i><span><b>Copia en la nube</b><span>Tus temas, en todos tus móviles. Y la galería de todos.</span></span></div>
    </div></div></div>`;
}

const paginaHtml = () => `${cabecera()}<main class="pagina">${({ inicio, crear, mios, fondos, iconos, letras, sonidos }[st.pestana] || inicio)()}</main>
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
  const clave = `${palabrasDeSonido(t)}|${t.motivo || ''}`;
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
const ICONOS_EN = [['escritorio', 'En el escritorio'], ['cajon', 'En el cajón'], ['ambos', 'En los dos']];
const QUE_ES = { escritorio: 'Todas tus apps a la vista, en páginas, como en un iPhone. Sin cajón.', cajon: 'El escritorio limpio, con el reloj, tus widgets y la barra de abajo. Las apps, escondidas en el cajón: deslizas hacia arriba y salen.', ambos: 'En el escritorio, las apps que tú pongas; en el cajón, todas.' };
/** Dónde están las apps en la pantalla de inicio de ImaginArt. */
const dondeApps = () => `${segmento('iconosEn', ICONOS_EN, st.ajustes.inicio.modo)}<p class="muted peq">${QUE_ES[st.ajustes.inicio.modo]}</p>`;
const chipsDe = (l, valor, accion, peq = true) => l.map(([v, n]) => `<button class="chip ${peq ? 'peq' : ''} ${valor === v ? 'on' : ''}" data-accion="${accion}" data-v="${esc(v)}">${esc(n)}</button>`).join('');
const COLECCIONES = [['ph', 'Phosphor'], ['solar', 'Solar'], ['mdi', 'Material'], ['tabler', 'Tabler'], ['lucide', 'Lucide'], ['ri', 'Remix'], ['fluent', 'Fluent']];
const FILTROS = [['', 'Tal cual'], ['vivo', 'Vivo'], ['noche', 'Oscuro'], ['pastel', 'Pastel'], ['duotono', 'Dos tonos']];
const PANELES = [['colores', '🎨 Colores'], ['reloj', '🕒 Reloj'], ['letra', '🔤 Letra'], ['iconos', '🧩 Iconos'], ['apps', '📱 Apps'], ['fondo', '🖼️ Fondo'], ['sonidos', '🎵 Sonidos']];
const igualColor = (a, b) => ['primario', 'secundario', 'acento', 'fondo'].every((k) => a[k]?.toUpperCase() === b[k]?.toUpperCase());
/** Juegos de colores para elegir: cada uno con sus cuatro colores. */
const juegos = (l, de, c) => `<div class="variantes juegos" data-scroll="${de}">${l.map((x) => `<button class="${igualColor(x.colores, c) ? 'on' : ''}" data-accion="juego" data-de="${de}" data-id="${esc(x.id)}" style="background:${x.colores.fondo};color:${x.colores.texto}"><span class="puntos">${['primario', 'secundario', 'acento', 'superficie'].map((k) => `<i style="background:${x.colores[k]}"></i>`).join('')}</span>${esc(x.nombre)}</button>`).join('')}</div>`;
/** El grupo de paletas que se enseña primero: las de fiestas si el tema es de una; si no, las de naturaleza. */
const grupoDe = (t) => (EVENTOS.some((e) => e.id === t.evento) || ['navidad', 'halloween', 'amor', 'pascua', 'carnaval', 'ano-nuevo'].includes(t.motivo) ? 'Fiesta' : 'Naturaleza');
const PANEL = {
  colores: (h, t) => { const c = t.colores;
    return `${h.temas.length > 1 ? `<div class="variantes" data-scroll="variantes">${h.temas.map((x, i) => `<button class="${i === h.i ? 'on' : ''}" data-accion="variante" data-i="${i}"><span class="puntos">${[x.colores.primario, x.colores.secundario, x.colores.fondo].map((y) => `<i style="background:${y}"></i>`).join('')}</span>${esc(VARIANTES.find((v) => v[0] === x.variante)?.[1] || x.variante)}</button>`).join('')}</div>` : ''}
      ${t.paleta?.length ? `<h3>Colores de la foto</h3><div class="paleta">${t.paleta.map((x) => `<button style="background:${esc(x)}" class="${x.toUpperCase() === c.primario.toUpperCase() ? 'on' : ''}" data-accion="colorFoto" data-v="${esc(x)}" aria-label="Usar este color"></button>`).join('')}</div>` : ''}
      <div class="titulo-seccion"><h3>Combinaciones con ese color</h3><button class="enlace" data-accion="coloresAzar">🎲 Sorpréndeme</button></div>${juegos(combinaciones(h.baseCombo || c.primario), 'combo', c)}
      <h3>Paletas</h3><div class="chips fila" data-scroll="grupos">${PALETAS.map(([g]) => `<button class="chip peq ${(h.grupoColor || grupoDe(t)) === g ? 'on' : ''}" data-accion="grupoColor" data-v="${g}">${g}</button>`).join('')}</div>${juegos(PALETAS.find(([g]) => g === (h.grupoColor || grupoDe(t)))[1], 'paleta', c)}
      <div class="sub">${segmento('modoTema', [['oscuro', 'Oscuro'], ['claro', 'Claro']], c.modo)}</div>`; },
  reloj: (h, t) => { const rel = { estilo: 'lineas', color: 'blanco', ...t.reloj }; const ad = adornosDe(t); const A = st.ajustes.inicio; if (t.letra?.id) cargarLetra(t.letra.id, t.letra.familia);
    return `<h3>Pantalla de bloqueo</h3><p class="muted peq">Ese reloj solo lo cambia tu móvil: Android no deja a ninguna app. ${esc(marcaDe(st.movil).reloj)}</p>
      <div class="chips"><span class="chip"><i class="bola" style="background:${t.colores.primario}"></i>Color que le va: ${t.colores.primario}</span></div><button class="boton claro chico" data-accion="abrirBloqueo">🔒 Cambiar el reloj de bloqueo</button>
      <h3>Pantalla de inicio</h3>${fila('Poner también un reloj en el inicio', A.relojInicio ? '' : 'Ahora no hay ninguno', interruptor(A.relojInicio, 'alternarInicio', 'data-k="relojInicio"'))}
      ${!A.relojInicio ? '' : `${A.relojEstilo ? '<p class="nota">En Ajustes tienes elegido el mismo reloj para todos los temas. <a href="#" data-accion="relojDelTema">Usar el de cada tema</a></p>' : ''}
      <div class="relojes">${RELOJES.filter(([v]) => v !== 'ninguno').map(([v, n]) => `<button class="${rel.estilo === v ? 'on' : ''}" data-accion="relojEstilo" data-v="${v}"><span class="caja-reloj" style="background:linear-gradient(150deg, ${t.colores.primario}, ${t.colores.fondo})">${relojHtml({ ...rel, estilo: v, adorno: false }, { familia: t.letra?.familia, colores: t.colores, fecha: false })}</span>${n}</button>`).join('')}</div>
      <h3>Color</h3><div class="chips">${COLORES_RELOJ.map(([v, n]) => `<button class="chip ${rel.color === v ? 'on' : ''}" data-accion="relojColor" data-v="${v}"><i class="bola" style="background:${colorReloj(v, t.colores)}"></i>${n}</button>`).join('')}</div>
      ${ad.length ? fila('Con dibujos del tema', 'Encima de la hora', interruptor(rel.adorno, 'relojAdorno')) : ''}
      <p class="muted peq">Usa la letra del tema (cámbiala en «Letra»).</p>`}`; },
  letra: (h, t) => { const L = st.letras.lista; const q = (h.buscaLetra || '').toLowerCase();
    const l = q && L ? L.filter((f) => f.familia.toLowerCase().includes(q)).slice(0, 24).map((f) => [f.id, f.familia]) : [...new Set([t.letra?.id, ...(h.letrasDelTema || []), ...POPULARES])].filter(Boolean).map((id) => [id, id === t.letra?.id ? t.letra.familia : FAMILIA(id)]);
    return `<input class="campo" data-campo="buscaLetra" value="${esc(h.buscaLetra || '')}" placeholder="Busca entre más de 1.700 letras…">
      <div class="letras-tema">${l.map(([id, fam]) => { cargarLetra(id, fam); return `<button class="${t.letra?.id === id ? 'on' : ''}" data-accion="letraTema" data-v="${esc(id)}" data-f="${esc(fam)}"><b style="font-family:'${esc(fam)}'">12:45 Aa</b><small>${esc(fam)}</small></button>`; }).join('') || '<p class="muted peq">No hay ninguna con ese nombre.</p>'}</div>
      ${seLeeBien(t.letra?.id) ? '' : '<p class="muted peq">Es una letra de adorno: se usa en el reloj. Los nombres de las apps llevan una que se lee bien.</p>'}`; },
  iconos: (h, t) => { const ic = t.iconos || PACKS[0]; const m = motivo(ic); const dib = m ? ic.dibujos || 'tema' : 'normal'; const suyas = m?.formas || [];
    return `<h3>Dibujos</h3>${m ? segmento('dibujosTema', DIBUJAR, dib) : ''}
      <div class="chips fila" data-scroll="motivos">${ic.nombres?.length ? `<button class="chip peq on" data-accion="motivoTema" data-v="">Los de «${esc(t.busqueda)}»</button>` : ''}${[...MOTIVOS].sort((a, b) => (b === ic.motivo) - (a === ic.motivo)).map((id) => `<button class="chip peq ${ic.motivo === id && dib !== 'normal' ? 'on' : ''}" data-accion="motivoTema" data-v="${id}">${esc(NOMBRES[id] || id)}</button>`).join('')}</div>
      <h3>Forma</h3><div class="chips fila" data-scroll="formas">${chipsDe([...FORMAS_TEMA.filter(([f]) => suyas.includes(f)), ...FORMAS, ...FORMAS_TEMA.filter(([f]) => !suyas.includes(f))], ic.forma, 'formaTema')}</div>
      <h3>Estilo</h3><div class="chips">${chipsDe(ESTILOS, ic.estilo, 'estiloTema')}</div>
      ${dib === 'normal' || !m ? `<h3>Colección</h3><div class="chips">${chipsDe(COLECCIONES, ic.coleccion, 'coleccionTema')}</div>` : ''}`; },
  apps: () => { const A = st.ajustes.inicio;
    return `<h3>Dónde están tus apps</h3>${dondeApps()}${fila('Columnas', '', segmento('columnas', [[4, '4'], [5, '5'], [6, '6']], A.columnas))}
      ${fila('Nombres de las apps', '', interruptor(A.nombres, 'alternarInicio', 'data-k="nombres"'))}${fila('Barra de abajo', '', interruptor(A.dock, 'alternarInicio', 'data-k="dock"'))}
      <p class="nota">🔒 Es para la pantalla de inicio de ImaginArt. Cada opción guarda su propio escritorio: al cambiar de una a otra no se pierde ni se mueve nada, y la de tu móvil no se toca.</p>`; },
  fondo: (h, t) => { const m = st.movil || {};
    return `${m.bloqueo !== false ? `<div class="sub">${segmento('donde', [['ambos', 'Bloqueo e inicio'], ['bloqueo', 'Solo bloqueo'], ['inicio', 'Solo inicio']], h.partes.donde)}</div>` : ''}
      ${t.fondo ? `<h3>Tono</h3><div class="chips">${chipsDe(FILTROS, filtroDe(t.fondo.filtro), 'filtroTema')}</div>` : ''}
      <h3>Otra foto, con el mismo tema</h3><div class="chips"><button class="chip" data-accion="fotoMovilTema">📷 De tu móvil</button><button class="chip" data-accion="sinFotoTema">🎨 Sin foto</button></div>
      ${t.busqueda ? h.fotos ? h.fotos.length ? `<div class="rejilla-fotos">${h.fotos.map((im, i) => fotoHtml(im, i, 'otraFotoTema')).join('')}</div>` : '<p class="muted peq">No han salido más fotos.</p>' : cargando('Buscando más fotos…') : ''}`; },
  sonidos: (h, t) => sonidosDeLaHoja(t, h.partes),
};
const filtroDe = (f) => (!f ? '' : f.duotono ? 'duotono' : f.oscurecer ? 'noche' : f.brillo > 1 ? 'pastel' : f.saturacion > 1 ? 'vivo' : '');
const filtroA = (v, c) => ({ vivo: { saturacion: 1.28, contraste: 1.08 }, noche: { saturacion: 0.9, oscurecer: 0.38 }, pastel: { saturacion: 0.72, brillo: 1.1, contraste: 0.92 }, duotono: { duotono: [lch(0.16, 0.06, hexALch(c.primario)[2]), lch(0.86, 0.15, hexALch(c.primario)[2])] } }[v] || null);

function hojaTema(h) {
  const t = h.temas[h.i]; const p = h.partes; const m = st.movil || {};
  // Aún creando las 5 versiones (o no ha salido): el aviso, sin nada más
  if (!t) return `<div class="hoja-cab"><b>Creando tu tema</b><button class="cerrar" data-accion="cerrar">✕</button></div>${cargando(st.ocupado || 'Un momento…')}`;
  const yaGuardado = st.mis.some((x) => x.id === t.id); const cual = h.panel || 'colores'; const parte = cual !== 'reloj' && PARTES.find(([k]) => k === cual);
  return `<div class="hoja-cab"><input class="nombre-tema" data-campo="nombre" value="${esc(t.nombre)}" aria-label="Nombre del tema"><button class="cerrar" data-accion="cerrar">✕</button></div>
    <div class="arriba-tema">${telefonos(t, { partes: p })}
      <div class="chips fila tabs" data-scroll="tabs">${PANELES.map(([k, n]) => `<button class="chip ${cual === k ? 'on' : ''}" data-accion="panel" data-v="${k}">${n}</button>`).join('')}</div></div>
    <div class="grupo panel-tema">${parte ? fila(`Cambiar ${{ fondo: 'el fondo', colores: 'los colores', iconos: 'los iconos', letra: 'la letra', reloj: 'el reloj' }[cual]}`, p[cual] ? '' : 'Al aplicar se queda como lo tienes ahora', interruptor(p[cual], 'parte', `data-p="${cual}"`)) : ''}
      ${PANEL[cual](h, t)}</div>
    ${m.esInicio || !(p.iconos || p.letra) ? '' : '<p class="nota">Los iconos y la letra se ven en la pantalla de inicio de ImaginArt: al aplicar, Android te pregunta si quieres usarla. La de tu móvil no se toca.</p>'}
    <div class="botones"><button class="boton claro chico" data-accion="compartirTema">${t.galeria && t.autor === nube.yo()?.uid ? '✓ En la galería' : 'Compartir en la galería'}</button>
      ${t.galeria && !yaGuardado ? `<button class="boton claro chico" data-accion="meGusta">♥ ${t.meGusta || 0}</button>` : ''}${yaGuardado ? '<button class="boton claro chico peligro" data-accion="borrarTema">Borrar</button>' : ''}</div>
    ${creditos(t.fondo)}${t.autorNombre ? `<p class="creditos">Compartido por ${esc(t.autorNombre)}${t.aplicado ? ` · aplicado ${t.aplicado} veces` : ''}</p>` : ''}
    <div class="pie-hoja">${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<button class="boton claro" data-accion="guardarTema">${yaGuardado && !h.tocado ? '✓ Guardado' : 'Guardar'}</button><button class="boton" data-accion="aplicar">Aplicar</button>`}</div>`;
}
/**
 * Cambia algo del tema que se está viendo. Va para todas sus versiones (la letra que eliges se queda al pasar de «Fiel» a
 * «Noche»), menos los colores, que son los de cada una. El tema de la galería o el que ya tienes puesto no se tocan: es una copia.
 */
function editar(f, todas = true) {
  const h = st.hoja; if (h?.tipo !== 'tema' || !h.temas.length) return;
  if (!h.tocado) {
    h.temas = h.temas.map((x) => { const t = JSON.parse(JSON.stringify(x)); if (!st.mis.some((y) => y.id === t.id)) t.id = nuevoId(); for (const k of ['galeria', 'autor', 'autorNombre', 'autorFoto', 'aplicado', 'meGusta', 'publicado']) delete t[k]; return t; });
    h.tocado = true; recordar(h.temas);
  }
  (todas ? h.temas : [h.temas[h.i]]).forEach(f); pintarHoja();
}
/** Otra foto para el mismo tema: cambian el fondo y los colores; la letra, los iconos, el reloj y los sonidos se quedan. */
async function otraFoto(img) {
  const h = st.hoja; st.ocupado = 'Sacando los colores de la foto…'; pintarHoja();
  try {
    const cinco = await cincoTemas(img, { texto: h.temas[h.i].busqueda || 'Mi tema', origen: 'foto' }); st.ocupado = '';
    if (st.hoja === h) editar((t) => { const n = cinco.find((x) => x.variante === t.variante) || cinco[0]; Object.assign(t, { fondo: n.fondo, colores: n.colores, paleta: n.paleta }); });
  } catch (e) { st.ocupado = ''; toast(`No se pudo usar esa foto: ${e.message}`); pintarHoja(); }
}
const fotoDelMovil = async () => { const f = await nativo.elegirFoto(); return { id: `local-${f.id}`, url: f.url, vista: f.miniatura || f.url, ancho: f.ancho, alto: f.alto, titulo: 'Mi foto', fuente: 'Tu foto', local: f.id }; };

// ---------- Lo que tenías antes ----------
/** Antes de cambiar el fondo por primera vez, si Android no deja leer el que hay. */
function hojaGuardarAntes() {
  return `<div class="hoja-cab"><b>Guarda tu fondo de ahora</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <p>Así podrás volver a él cuando quieras. ${st.antes?.permiso ? 'Tu móvil no deja que ImaginArt lo copie, ni con permiso: elige tú la foto.' : 'Android no deja que las apps vean tu fondo sin tu permiso.'}</p>
    ${st.antes?.permiso ? '' : `<div class="opcion"><b>🔓 Dar permiso y guardarlo</b><p class="muted">${(st.movil?.sdk || 35) >= 33 ? 'Se abre un ajuste de Android llamado «Acceso a todos los archivos»: actívalo y vuelve.' : 'Android te pide permiso para ver tus archivos: acéptalo.'} ImaginArt solo lo usa para copiar tu fondo; después lo puedes quitar.</p><button class="boton" data-accion="antesPermiso">Dar permiso</button></div>`}
    <div class="opcion"><b>📷 Elegir yo la foto</b><p class="muted">Si la tienes en la galería. Sin dar ningún permiso.</p><button class="boton claro" data-accion="antesFoto">Elegir la foto</button></div>
    <div class="opcion"><b>Seguir sin guardarlo</b><p class="muted">Para volver a tu fondo tendrás que ponerlo tú.</p><button class="boton claro" data-accion="antesNo">Seguir sin guardar</button></div>`;
}
const cuando = (ms) => { const d = new Date(ms); const hoy = d.toDateString() === new Date().toDateString(); return hoy ? `Hoy, ${d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}` : d.toLocaleDateString('es', { day: 'numeric', month: 'short' }); };
/** Las copias del fondo, para elegir a cuál volver (o decir cuál era, si no hay). */
function hojaSinCopia(h) {
  const l = st.antes?.copias || [];
  return `<div class="hoja-cab"><b>${l.length ? '¿A cuál quieres volver?' : '¿Cuál era tu fondo?'}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    ${st.ocupado ? cargando(st.ocupado) : `${l.length ? `<p class="muted">Los fondos que tenías cuando ImaginArt los cambió. A la izquierda, bloqueo; a la derecha, inicio.</p><div class="copias">${l.map((x, i) => `<button data-accion="volverACopia" data-id="${esc(x.id)}"><span>${miniCopia(x, 'bloqueo')}${miniCopia(x, 'inicio')}</span><b>${cuando(x.en)}</b><small>${i === l.length - 1 && l.length > 1 ? 'El primero' : i === 0 ? 'El último' : ''}</small></button>`).join('')}</div>`
      : '<p>ImaginArt no tiene copia del fondo que tenías. Todavía no ha tocado nada.</p>'}
    <div class="opcion"><b>📷 Está en mi galería</b><p class="muted">Elige la foto y se pone en inicio y en bloqueo.</p><button class="boton ${l.length ? 'claro' : ''}" data-accion="sinCopiaFoto">Elegir la foto</button></div>
    ${h.que === 'todo' ? '<div class="opcion"><b>Dejar el fondo que hay</b><p class="muted">Vuelve todo lo demás: pantalla de inicio, iconos, letra, colores y sonidos.</p><button class="boton claro" data-accion="sinCopiaDejar">Volver sin tocar el fondo</button></div>' : ''}
    <div class="opcion"><b>🏭 El de fábrica</b><p class="muted">El que traía el móvil cuando lo compraste.</p><button class="boton claro" data-accion="sinCopiaFabrica">Poner el de fábrica</button></div>`}`;
}
/** Cuando la marca no deja que una app cambie el fondo de bloqueo. */
function hojaAMano(h) {
  return `<div class="hoja-cab"><b>Falta la pantalla de bloqueo</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    <p>El fondo de inicio ya está. El de bloqueo, tu ${esc(marcaDe(st.movil).nombre)} no deja que lo cambie una app: ponlo tú en tres toques.</p>
    <ol class="pasos"><li>Pulsa el botón y elige «Fondo de pantalla» o «Galería».</li><li>Elige «Pantalla de bloqueo».</li><li>Confirma.</li></ol>
    <div class="botones grandes"><button class="boton" data-accion="fondoAMano">Ponerlo en el bloqueo</button></div>${h.antes ? '<p class="muted peq">Es el fondo que tenías antes.</p>' : ''}`;
}
/** Volver a la pantalla de inicio del móvil: sola o con todo lo demás. */
function hojaVolver() {
  const cual = st.movil?.inicioAntes;
  return `<div class="hoja-cab"><b>Volver al inicio de tu móvil</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    ${cual ? `<p class="muted">Usabas «${esc(cual)}». Si Android te pregunta, elige esa.</p>` : ''}
    <div class="opcion"><b>🏠 Solo la pantalla de inicio</b><p class="muted">El fondo y los sonidos se quedan como están ahora.</p><button class="boton" data-accion="volverSoloInicio">Volver</button></div>
    <div class="opcion"><b>↺ Todo como lo tenía antes</b><p class="muted">La pantalla de inicio, tu fondo de inicio y de bloqueo y tus sonidos de antes de ImaginArt.</p><button class="boton claro" data-accion="original" data-que="todo">Dejarlo todo como antes</button></div>`;
}
const miniCopia = (x, k) => (x[`vista_${k}`] || (k === 'bloqueo' && x.bloqueo === 'igual' && x.vista_inicio) ? `<img src="${x[`vista_${k}`] || x.vista_inicio}" alt="">` : `<i>${x[k] === 'vivo' ? 'Fondo animado' : 'El mismo'}</i>`);
const vistaAntes = () => { const l = st.antes?.copias; if (!l) return ''; const x = l[0];
  return `<div class="de-antes">${x ? `<figure>${miniCopia(x, 'bloqueo')}<figcaption>Bloqueo</figcaption></figure><figure>${miniCopia(x, 'inicio')}<figcaption>Inicio</figcaption></figure>` : ''}<div><b>${x ? `${l.length} ${l.length === 1 ? 'fondo guardado' : 'fondos guardados'}` : 'Aún no hay copia de tu fondo'}</b><p class="muted peq">${x ? (l.length > 1 ? 'Al volver eliges cuál.' : 'Es el que volverá.') : 'Se guarda antes de cambiarlo.'}</p><button class="chip peq" data-accion="cambiarAntes">${x ? 'Es otro: elegir foto' : 'Elegir la foto'}</button></div></div>`; };

const iconosAhora = () => { const a = st.aplicado; return a?.partes?.iconos ? claveDe(a.tema.iconos, a.tema.colores) : claveDe(ICONOS_DE_SIEMPRE, BASE_OSCURO); };
function hojaFondo(h) {
  const im = h.img; const a = st.aplicado?.tema; const f = { ...im, foco: h.foco, filtro: null };
  const t = { ...(a || { iconos: ICONOS_DE_SIEMPRE, letra: null }), colores: a?.colores || BASE_OSCURO, fondo: f };
  const partes = { ...(st.aplicado?.partes || { iconos: false, letra: false, reloj: false }), fondo: true, donde: h.donde };
  return `<div class="hoja-cab"><b>${esc(im.titulo || 'Fondo')}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    ${telefonos(t, { partes, arrastrar: true }, [['bloqueo', 'Bloqueo'], ['inicio', 'Inicio']])}
    <p class="muted centro peq">Arrastra la foto para elegir qué parte se ve</p>
    <div class="grupo centro">${(st.movil?.bloqueo !== false) ? segmento('dondeFondo', [['ambos', 'Bloqueo e inicio'], ['bloqueo', 'Solo bloqueo'], ['inicio', 'Solo inicio']], h.donde) : ''}</div>
    ${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<div class="botones grandes"><button class="boton" data-accion="ponerFondo">Poner de fondo</button>
      <button class="boton claro" data-accion="fondoGrande">Verlo a pantalla completa</button><button class="boton claro" data-accion="temaDeFondo">Crear 5 temas con esta foto</button></div>`}
    ${creditos(im)}`;
}

function hojaPack(h) {
  const t = st.aplicado?.tema; const colores = h.colores === 'pack' && h.pack.colores ? h.pack.colores : t?.colores || h.pack.colores || BASE_OSCURO;
  const pack = { ...h.pack, forma: h.forma || h.pack.forma, estilo: h.estilo || h.pack.estilo, ...(h.dibujos ? { dibujos: h.dibujos } : {}) };
  const k = claveDe(pack, colores); const actual = { ...(t || { letra: null, fondo: null }), colores, iconos: pack, fondo: st.fondosPuestos.inicio || t?.fondo || null };
  return `<div class="hoja-cab"><b>${esc(h.pack.nombre)}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    ${telefonos(actual, { partes: { fondo: true, iconos: true, letra: !!st.aplicado?.partes?.letra, reloj: true, donde: 'ambos' } }, PANTALLAS().filter(([x]) => x !== 'bloqueo'))}
    <div class="muestra-iconos grande" style="background:${colores.fondo}">${(st.apps || []).slice(0, 40).map((a, i) => `<span><img data-icono="${esc(k)}#${i}" alt=""><small style="color:${colores.texto}">${esc(a.nombre)}</small></span>`).join('')}</div>
    <div class="grupo">${h.pack.motivo ? `<h3>Dibujos</h3>${segmento('dibujosPack', DIBUJAR, pack.dibujos || 'tema')}` : ''}<h3>Forma</h3><div class="chips">${[...FORMAS_TEMA.filter(([v]) => motivo(h.pack)?.formas.includes(v)), ...FORMAS].map(([v, n]) => `<button class="chip ${pack.forma === v ? 'on' : ''}" data-accion="formaPack" data-v="${v}">${n}</button>`).join('')}</div>
      <h3>Estilo</h3><div class="chips">${ESTILOS.map(([v, n]) => `<button class="chip ${pack.estilo === v ? 'on' : ''}" data-accion="estiloPack" data-v="${v}">${n}</button>`).join('')}</div>
      ${h.pack.colores && t ? `<h3>Colores</h3>${segmento('coloresPack', [['tema', 'Los de mi tema'], ['pack', 'Los del pack']], h.colores || 'tema')}` : ''}
      <h3>Dónde están tus apps</h3>${dondeApps()}<p class="muted peq">El pack solo cambia el dibujo: no mueve ni quita ninguna app ni ningún widget.</p></div>
    ${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<div class="botones grandes"><button class="boton" data-accion="instalarPack">Instalar en todas mis apps</button></div>`}
    <p class="creditos">Iconos de Iconify (${esc(pack.coleccion)}), dibujos de Fluent Emoji (Microsoft, MIT) y logos de Simple Icons.</p>`;
}

function hojaLetra(h) {
  const f = h.letra; cargarLetra(f.id, f.familia);
  for (const p of f.pesos.slice(0, 6)) cargarLetra(f.id, f.familia, p);
  const b = marcaDe(st.movil);
  return `<div class="hoja-cab"><b>${esc(f.familia)}</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    ${telefonos({ ...(st.aplicado?.tema || {}), colores: st.aplicado?.tema?.colores || BASE_OSCURO, iconos: st.aplicado?.partes?.iconos ? st.aplicado.tema.iconos : ICONOS_DE_SIEMPRE, fondo: st.fondosPuestos.inicio || st.aplicado?.tema?.fondo || null, letra: { id: f.id, familia: f.familia } }, {}, PANTALLAS().filter(([x]) => x !== 'bloqueo'))}
    ${seLeeBien(f.id, f.categoria) ? '' : '<p class="muted peq centro">Es una letra de adorno: se usa en el reloj; los nombres de las apps siguen con una que se lee bien.</p>'}
    <div class="letra-grande" style="font-family:'${esc(f.familia)}'">${f.pesos.slice(0, 6).map((p) => `<p style="font-weight:${p}">${esc(st.letras.muestra || 'ImaginArt 12:45')}</p>`).join('')}
      <p class="abc">ABCDEFGHIJKLMNÑOPQRSTUVWXYZ<br>abcdefghijklmnñopqrstuvwxyz<br>0123456789 ¿?¡!@€&</p></div>
    ${st.ocupado ? `<div class="ocupado">${cargando(st.ocupado)}</div>` : `<div class="botones grandes"><button class="boton" data-accion="usarLetra">Usar en ImaginArt y su pantalla de inicio</button>
      <button class="boton claro" data-accion="letrasSistema">Para todo el móvil (${esc(b.nombre)})</button></div>`}
    <p class="muted peq">${esc(b.letras)}</p><p class="creditos">${f.tipo === 'google' ? 'Google Fonts' : 'Fontsource'} · licencia libre (OFL)</p>`;
}

function hojaAjustes() {
  const a = st.ajustes; const yo = nube.yo() || {}; const m = st.movil || {}; const b = marcaDe(m); const v = st.version || {};
  const abierto = leerLocal('abiertos', { cuenta: true });
  const grupo = (id, t, html) => `<div class="plegable ${abierto[id] ? 'abierto' : ''}"><button class="titulo-grupo" data-accion="plegar" data-id="${id}">${t}<span class="chev">⌄</span></button><div class="grupo">${html}</div></div>`;
  return `<div class="hoja-cab"><b>Ajustes</b><button class="cerrar" data-accion="cerrar">✕</button></div>
    ${grupo('cuenta', 'Tu cuenta', `<div class="cuenta">${yo.foto ? `<img src="${esc(yo.foto)}" alt="" referrerpolicy="no-referrer">` : ''}<div><b>${esc(yo.nombre || 'Sin cuenta')}</b><small>${esc(yo.email || '')}</small></div></div>
      ${nube.haySesion() ? '<button class="boton claro chico" data-accion="salir">Salir</button>' : '<button class="boton chico" data-accion="entrar">Entrar con Google</button>'}`)}
    ${grupo('original', '↺ Volver a como lo tenía', `<p class="muted peq">Lo que tenías puesto antes de que ImaginArt lo cambiara, no lo que traía de fábrica.</p>${vistaAntes()}<div class="botones">
      ${[['fondo', 'Fondo'], ['iconos', 'Iconos'], ['letra', 'Letra'], ['colores', 'Colores'], ['sonidos', 'Sonidos']].map(([k, n]) => `<button class="boton claro chico" data-accion="original" data-que="${k}">${n}</button>`).join('')}
      <button class="boton chico peligro" data-accion="original" data-que="todo">Todo</button></div>`)}
    ${grupo('copia', '☁️ Copia de seguridad', `${fila('Copia automática', 'Tus temas, lo aplicado y tus ajustes, en la nube', interruptor(a.copiaAuto, 'alternar', 'data-k="copiaAuto"'))}
      <p class="muted peq">${a.ultimaCopia ? `Última copia completa: ${new Date(a.ultimaCopia).toLocaleString('es')}` : 'Aún no has hecho una copia completa'} · ${st.mis.length} temas</p>
      <div class="botones">${st.ocupado === 'copia' ? cargando('Haciendo la copia…') : '<button class="boton chico" data-accion="hacerCopia">Hacer copia ahora</button><button class="boton claro chico" data-accion="restaurarCopia">Recuperar de la copia</button>'}</div>`)}
    ${grupo('apariencia', 'Apariencia de la app', `${fila('Modo', '', segmento('apariencia', [['sistema', 'Sistema'], ['claro', 'Claro'], ['oscuro', 'Oscuro']], a.apariencia))}
      ${fila('Con los colores de mi tema', 'La app se pone del color del tema que apliques', interruptor(a.coloresDelTema, 'alternar', 'data-k="coloresDelTema"'))}`)}
    ${grupo('inicio', '🏠 Pantalla de inicio de ImaginArt', `<p class="muted peq">Mantén pulsado el escritorio para añadir apps o widgets, y una app para moverla o quitarla. Nada se mueve solo. Con ella, los iconos, la letra y los colores del tema se ven en todo el móvil, sea de la marca que sea.</p>
      ${fila(m.esInicio ? '✓ La estás usando' : 'No la estás usando', '', botonInicio())}
      ${fila('Dónde están tus apps', '', '')}<div class="sub">${dondeApps()}</div>
      ${fila('Reloj grande', 'Arriba del escritorio', interruptor(a.inicio.relojInicio, 'alternarInicio', 'data-k="relojInicio"'))}
      ${a.inicio.relojInicio ? `<div class="chips">${chipsDe([['', 'El de cada tema'], ...RELOJES.filter(([v]) => v !== 'ninguno')], a.inicio.relojEstilo || '', 'relojSiempre')}</div>` : ''}
      ${fila('Columnas', '', segmento('columnas', [[4, '4'], [5, '5'], [6, '6']], a.inicio.columnas))}
      ${fila('Nombres de las apps', '', interruptor(a.inicio.nombres, 'alternarInicio', 'data-k="nombres"'))}
      ${fila('Barra de abajo', 'Las apps que pongas tú', interruptor(a.inicio.dock, 'alternarInicio', 'data-k="dock"'))}
      ${fila('Tamaño de los iconos', '', segmento('tamano', [[0.85, 'Pequeño'], [1, 'Normal'], [1.2, 'Grande']], a.inicio.tamano))}`)}
    ${grupo('auto', '✨ Creación automática', `${fila('Crear temas sola', 'Una vez al día: próximos eventos y lo que te gusta', interruptor(a.autoCrear, 'alternar', 'data-k="autoCrear"'))}
      ${fila('Compartirlos en la galería', 'Para que los demás también puedan usarlos', interruptor(a.compartirAuto, 'alternar', 'data-k="compartirAuto"'))}
      <p class="muted peq">Lo que ha aprendido de ti: ${esc(Object.entries(gustos().palabras).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k]) => k).join(', ') || 'aún nada')}</p>
      <button class="boton claro chico" data-accion="olvidarGustos">Olvidar lo aprendido</button>`)}
    ${grupo('paginas', '🌐 Páginas de donde saca el contenido', `${fila('Fotos nítidas también con datos', 'Al buscar baja cada foto entera (2 a 10 MB). Con wifi lo hace siempre', interruptor(a.nitidasDatos, 'alternar', 'data-k="nitidasDatos"'))}${st.paginas ? `<p class="muted peq">${st.paginas.length} páginas, de todo el mundo. La lista crece sola.</p>
      <div class="lista-paginas">${st.paginas.map((p) => `<div class="pagina-fuente">${p.fija && p.tipo === 'imagenes' ? interruptor(!a.fuentes || a.fuentes.includes(p.id), 'fuente', `data-id="${p.id}"`) : '<span class="punto"></span>'}
        <div><b>${esc(p.nombre)}</b><small>${esc(p.que)}${p.idiomas ? ` · ${esc(p.idiomas)}` : ''}</small></div>${p.web ? `<button class="enlace" data-accion="abrir" data-url="${esc(p.web)}">Web</button>` : ''}</div>`).join('')}</div>` : '<button class="boton claro chico" data-accion="verPaginas">Ver la lista</button>'}`)}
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
  // Lo que se desliza de lado se queda donde estaba, y si se está escribiendo, el cursor también
  const lados = new Map([...panel.querySelectorAll('[data-scroll]')].map((e) => [e.dataset.scroll, e.scrollLeft])); const foco = panel.contains(document.activeElement) ? document.activeElement.dataset?.campo : ''; const cursor = foco ? document.activeElement.selectionStart : 0;
  try {
    panel.innerHTML = ({ tema: hojaTema, fondo: hojaFondo, pack: hojaPack, letra: hojaLetra, ajustes: hojaAjustes, aMano: hojaAMano, guardarAntes: hojaGuardarAntes, sinCopia: hojaSinCopia, volver: hojaVolver }[h.tipo] || (() => ''))(h);
  } catch (e) {
    // Que nunca se quede la hoja en blanco: el error a la vista y a Manager Dev
    ManagerStats.fallo(e, `hoja ${h.tipo}`);
    panel.innerHTML = `<div class="hoja-cab"><b>Algo ha fallado</b><button class="cerrar" data-accion="cerrar">✕</button></div><p class="error">${esc(e.message)}</p>`;
  }
  panel.scrollTop = y;
  panel.querySelectorAll('[data-scroll]').forEach((e) => { if (lados.has(e.dataset.scroll)) e.scrollLeft = lados.get(e.dataset.scroll); });
  if (foco) { const e = panel.querySelector(`[data-campo="${foco}"]`); if (e) { e.focus({ preventScroll: true }); e.setSelectionRange?.(cursor, cursor); } }
  pintarIconos(panel);
  if (!st.apps && ['tema', 'fondo', 'pack', 'letra'].includes(h.tipo)) misApps().then((l) => { if (l.length && st.hoja === h) pintarHoja(); });
  if (h.tipo === 'fondo') prepararArrastre(panel);
  if (h.tipo === 'tema' && h.panel === 'fondo') masFotosDelTema(h);
}
function abrirHoja(h) { st.hoja = h; st.ocupado = ''; const p = document.querySelector('#hoja .panel'); if (p) p.scrollTop = 0; pintarHoja(); }
function cerrarHoja() { callar(); const { hoja } = st; st.hoja = hoja?.tipo === 'guardarAntes' ? hoja.hoja : null; pintarHoja(); if (hoja?.tipo === 'aMano' && hoja.inicio) nativo.volverInicio().catch(() => {}); }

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

/** Más fotos de lo mismo, para cambiar el fondo sin perder el tema. */
async function masFotosDelTema(h) {
  const t = h.temas[h.i]; if (h.fotos || h.buscandoFotos || !t?.busqueda || t.fondo?.local) { if (!h.fotos && t?.fondo?.local) h.fotos = []; return; }
  h.buscandoFotos = true;
  h.fotos = await buscarImagenes(t.busqueda, { pantalla: pantalla(), fuentes: st.ajustes.fuentes, ligera: true }).then((r) => r.imagenes.filter((x) => x.url !== t.fondo?.url).slice(0, 18)).catch(() => []);
  if (st.hoja === h) pintarHoja();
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
  encuadrar(rejilla); boton(); pintado = paginaHtml();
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
const partesBase = () => ({ fondo: true, colores: true, iconos: true, letra: true, reloj: true, sonido: false, tono: false, despertador: false, donde: 'ambos', ...leerLocal('partes', {}) });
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
function temaPersonalizado() {
  const t = { ...temasDeColor(st.aplicado?.tema?.colores?.primario || '#7C5CFF', { texto: 'Mi tema' })[0], nombre: 'Mi tema', origen: 'personalizado', busqueda: '' };
  recordar([t]); abrirHoja({ tipo: 'tema', temas: [t], i: 0, partes: partesBase(), panel: 'fondo' });
}
async function instalarPack(h) {
  const colores = h.colores === 'pack' && h.pack.colores ? h.pack.colores : st.aplicado?.tema?.colores || h.pack.colores || BASE_OSCURO;
  const pack = { ...h.pack, forma: h.forma || h.pack.forma, estilo: h.estilo || h.pack.estilo, ...(h.dibujos ? { dibujos: h.dibujos } : {}) };
  st.ocupado = 'Dibujando los iconos de todas tus apps…'; pintarHoja();
  try {
    const apps = await misApps(); const ic = {};
    for (const a of apps) ic[a.paquete] = await dibujar(a, pack, colores);
    await nativo.guardarIconos(pack.id, ic);
    guardarLocal('packIconos', pack.id); enviarAjustesInicio();
    ManagerStats.evento('iconos_instalados', { p: pack.id });
    st.ocupado = ''; toast(`${apps.length} iconos listos`);
    cerrarHoja(); preguntarInicio();
  } catch (e) { st.ocupado = ''; toast(`No se pudo: ${e.message}`); }
  pintarHoja();
}
async function usarLetra(f) {
  st.ocupado = 'Descargando la letra…'; pintarHoja();
  try {
    const a = await archivosLetra(f.id); if (!a.ttf) throw new Error('Esta letra no tiene archivo para Android');
    await nativo.instalarLetra(f.familia, a.ttf);
    const base = st.aplicado?.tema || { id: 'letra', nombre: f.familia, colores: BASE_OSCURO, iconos: PACKS[0], variante: '' };
    st.aplicado = { tema: { ...base, letra: { id: f.id, familia: f.familia } }, partes: { ...(st.aplicado?.partes || {}), letra: true }, en: ahora() };
    guardarLocal('aplicado', st.aplicado); enviarAjustesInicio(); aplicarApariencia();
    ManagerStats.evento('letra_instalada', { l: f.id }); toast(`${f.familia} puesta en ImaginArt y en su pantalla de inicio`);
  } catch (e) { toast(`No se pudo: ${e.message}`); }
  st.ocupado = ''; pintarHoja(); pintar(); preguntarInicio();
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
    case 'ajustes': abrirHoja({ tipo: 'ajustes' }); buscarActualizacion(true); mirarAntes(); break;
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
    case 'iconosEn': cambiarAjuste('inicio', { ...st.ajustes.inicio, modo: el.dataset.v }); pintarHoja(); break;
    case 'enfocarBuscar': $('.buscador input')?.focus(); break;
    case 'desdeFoto': desdeFoto(); break;
    case 'personalizado': temaPersonalizado(); break;
    case 'temaDeFoto': abrirTemaDeImagen(st.busqueda.imagenes[Number(el.dataset.i)], { texto: st.busqueda.texto, evento: st.busqueda.evento }); break;
    case 'verTema': { const t = TEMAS.get(el.dataset.id) || st.mis.find((x) => x.id === el.dataset.id) || (st.aplicado?.tema?.id === el.dataset.id ? st.aplicado.tema : null);
      if (!t) break; const grupo = st.auto.find((g) => g.temas.some((x) => x.id === t.id))?.temas;
      abrirHoja({ tipo: 'tema', temas: grupo || [t], i: grupo ? grupo.findIndex((x) => x.id === t.id) : 0, partes: partesBase() }); aprender('ver', { tema: t }); break; }
    case 'variante': callar(); h.baseCombo = null; h.i = Number(el.dataset.i); pintarHoja(); break;
    case 'parte': h.partes[el.dataset.p] = !h.partes[el.dataset.p]; guardarLocal('partes', h.partes); pintarHoja(); break;
    case 'donde': h.partes.donde = el.dataset.v; guardarLocal('partes', h.partes); pintarHoja(); break;
    case 'aplicar': aplicar(h.temas[h.i], h.partes); break;
    case 'guardarTema': guardarTema(h.temas[h.i]); h.tocado = false; pintarHoja(); break;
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
    case 'ordenGaleria': st.galeriaOrden = el.dataset.v; cargarGaleria(); break;
    case 'crearMas': crearMas(true); break;
    case 'original': volverAlOriginal(el.dataset.que); break;
    case 'verFondo': abrirHoja({ tipo: 'fondo', img: st.fondos.imagenes[Number(el.dataset.i)], foco: { ...(st.fondos.imagenes[Number(el.dataset.i)].foco || { x: 0.5, y: 0.5 }) }, donde: 'ambos' }); break;
    case 'dondeFondo': h.donde = el.dataset.v; pintarHoja(); break;
    case 'ponerFondo': {
      const poner = async () => { if (!await fondoDeAntes(poner)) return; st.ocupado = 'Poniendo el fondo a la medida de tu pantalla…'; pintarHoja();
      try { const r = await ponerFondoSeguro({ ...h.img, foco: h.foco }, { donde: h.donde }); ManagerStats.evento('fondo_puesto', { f: h.img.fuente }); if (r.bloqueo === false) { st.ocupado = ''; abrirHoja({ tipo: 'aMano' }); return; } toast('¡Fondo puesto!'); }
      catch (e) { toast(`No se pudo: ${e.message}`); }
      st.ocupado = ''; pintarHoja(); }; await poner(); break; }
    case 'temaDeFondo': { const img = { ...h.img, foco: h.foco }; abrirTemaDeImagen(img, { texto: st.fondos.texto }); break; }
    case 'verPack': abrirHoja({ tipo: 'pack', pack: [...PACKS, ...PACKS_TEMA].find((p) => p.id === el.dataset.id), colores: el.dataset.id.startsWith('mot-') ? 'pack' : 'tema' }); misApps().then(() => pintarHoja()); break;
    case 'verColeccion': { const c = st.colecciones.find((x) => x.prefijo === el.dataset.p);
      abrirHoja({ tipo: 'pack', pack: { id: `col-${c.prefijo}`, nombre: c.nombre, coleccion: c.prefijo, estilo: 'relleno', forma: 'squircle', desc: '' }, colores: 'tema' }); misApps().then(() => pintarHoja()); break; }
    case 'cargarColecciones': coleccionesIconos().then((l) => { st.colecciones = l; pintar(); }).catch((e) => toast(e.message)); break;
    case 'formaPack': h.forma = el.dataset.v; pintarHoja(); break;
    case 'dibujosPack': h.dibujos = el.dataset.v; pintarHoja(); break;
    case 'estiloPack': h.estilo = el.dataset.v; pintarHoja(); break;
    case 'coloresPack': h.colores = el.dataset.v; pintarHoja(); break;
    case 'instalarPack': instalarPack(h); break;
    case 'volverInicio': abrirHoja({ tipo: 'volver' }); break;
    case 'usarInicio': if (st.movil?.simulado) toast('En tu móvil, Android te preguntará si quieres usarla'); else preguntarInicio(true); break;
    case 'fondoAMano': { const r = await nativo.fondoAMano().catch(() => null); if (!r?.ok) toast('Aplica primero un tema o un fondo'); break; }
    case 'abrirPaleta': { await nativo.abrirPaleta().catch(() => null); toast(marcaDe(st.movil).colores, 8000); break; }
    case 'abrirBloqueo': { await nativo.abrirBloqueo().catch(() => null); toast(marcaDe(st.movil).reloj, 8000); break; }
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
    // Cambiar cualquier cosa del tema
    case 'panel': callar(); h.panel = el.dataset.v; if (h.panel === 'letra' && !st.letras.lista) todasLetras().then((l) => { st.letras.lista = l; }).catch(() => {}); pintarHoja(); { const p = $('#hoja .panel'); if (p) p.scrollTop = 0; } break;
    case 'verGrande': verGrande(Number(el.dataset.i)); break;
    case 'fondoGrande': verGrande(); break;
    case 'cerrarGrande': $('#grande')?.remove(); break;
    case 'modoTema': editar((t) => { if (t.colores.modo === el.dataset.v) return; const [, C, H] = hexALch(t.colores.primario); const claro = el.dataset.v === 'claro';
      Object.assign(t.colores, { modo: el.dataset.v, fondo: claro ? lch(0.97, 0.012, H) : lch(0.17, Math.min(C, 0.03), H), superficie: claro ? '#FFFFFF' : lch(0.24, Math.min(C, 0.04), H), texto: claro ? lch(0.22, 0.03, H) : lch(0.96, 0.01, H), textoSuave: claro ? lch(0.45, 0.03, H) : lch(0.78, 0.03, H) }); }, false); break;
    case 'grupoColor': h.grupoColor = el.dataset.v; pintarHoja(); break;
    case 'juego': { const deCombo = el.dataset.de === 'combo'; h.baseCombo = deCombo ? h.baseCombo || h.temas[h.i].colores.primario : null; const l = deCombo ? combinaciones(h.baseCombo) : PALETAS.flatMap(([, x]) => x); const j = l.find((x) => x.id === el.dataset.id); if (j) { h.partes.colores = true; editar((t) => { t.colores = { ...t.colores, ...j.colores }; }, false); } break; }
    case 'coloresAzar': { h.baseCombo = null; const l = [...PALETAS.flatMap(([, x]) => x), ...combinaciones(lch(0.68, 0.17, Math.random() * 360))]; const j = l[Math.floor(Math.random() * l.length)]; h.partes.colores = true; editar((t) => { t.colores = { ...t.colores, ...j.colores }; }, false); toast(j.nombre, 1500); break; }
    case 'colorFoto': h.baseCombo = null; editar((t) => { t.colores.primario = el.dataset.v; t.colores.sobrePrimario = hexALch(el.dataset.v)[0] > 0.68 ? '#111111' : '#FFFFFF'; }, false); break;
    case 'relojEstilo': h.partes.reloj = true; editar((t) => { t.reloj = { color: 'blanco', adorno: false, ...t.reloj, estilo: el.dataset.v }; }); break;
    case 'relojColor': editar((t) => { t.reloj = { estilo: 'lineas', ...t.reloj, color: el.dataset.v }; }); break;
    case 'relojAdorno': editar((t) => { t.reloj = { estilo: 'lineas', ...t.reloj, adorno: !t.reloj?.adorno }; }); break;
    case 'relojDelTema': cambiarAjuste('inicio', { ...st.ajustes.inicio, relojEstilo: '' }); pintarHoja(); break;
    case 'relojSiempre': cambiarAjuste('inicio', { ...st.ajustes.inicio, relojEstilo: el.dataset.v }); pintarHoja(); break;
    case 'letraTema': h.partes.letra = true; h.letrasDelTema ||= [...new Set(h.temas.map((t) => t.letra?.id))]; editar((t) => { t.letra = { id: el.dataset.v, familia: el.dataset.f }; }); break;
    case 'dibujosTema': editar((t) => { t.iconos = { ...t.iconos, dibujos: el.dataset.v }; }); break;
    case 'motivoTema': h.partes.iconos = true; editar((t) => { const m = motivo(el.dataset.v); if (!m) { t.iconos = { ...t.iconos, dibujos: 'tema' }; return; } const { nombres: _, ...ic } = t.iconos; t.motivo = m.id; t.iconos = { ...ic, motivo: m.id, dibujos: ic.dibujos === 'adorno' ? 'adorno' : 'tema', forma: m.formas[0], estilo: ic.estilo === 'original' ? 'relleno' : ic.estilo }; }); break;
    case 'formaTema': editar((t) => { t.iconos = { ...t.iconos, forma: el.dataset.v }; }); break;
    case 'estiloTema': editar((t) => { t.iconos = { ...t.iconos, estilo: el.dataset.v }; }); break;
    case 'coleccionTema': editar((t) => { t.iconos = { ...t.iconos, coleccion: el.dataset.v }; }); break;
    case 'filtroTema': editar((t) => { if (t.fondo) t.fondo.filtro = filtroA(el.dataset.v, t.colores); }, false); break;
    case 'otraFotoTema': otraFoto(h.fotos[Number(el.dataset.i)]); break;
    case 'fotoMovilTema': try { await otraFoto(await fotoDelMovil()); } catch { /* sin foto */ } break;
    case 'sinFotoTema': editar((t) => { t.fondo = null; }); break;
    // Lo de antes
    case 'antesPermiso': h.esperando = true; nativo.permisoFondo(); break;
    case 'antesFoto': try { const f = await nativo.elegirFoto(); st.antes = await nativo.elegirAntes(f.url); const { seguir, hoja } = h; st.hoja = hoja; pintarHoja(); toast('Guardado: es el fondo al que volverás'); seguir(); } catch (e) { if (!/Sin foto|cancel/i.test(e.message)) toast(e.message); } break;
    case 'antesNo': { st.sinCopiaUnaVez = true; const { seguir, hoja } = h; st.hoja = hoja; pintarHoja(); seguir(); break; }
    case 'cambiarAntes': try { const f = await nativo.elegirFoto(); st.antes = await nativo.elegirAntes(f.url); pintarHoja(); toast('Guardado: es el fondo al que volverás'); } catch { /* sin foto */ } break;
    case 'sinCopiaFoto': try { const f = await nativo.elegirFoto(); st.antes = await nativo.elegirAntes(f.url); await volverAlOriginal(h.que, { copia: st.antes?.copias?.[0]?.id || '' }); } catch (e) { if (!/Sin foto|cancel/i.test(e.message)) toast(e.message); } break;
    case 'volverACopia': volverAlOriginal(h.que, { copia: el.dataset.id }); break;
    case 'sinCopiaDejar': volverAlOriginal(h.que, { sinFondo: true }); break;
    case 'sinCopiaFabrica': volverAlOriginal(h.que, { fabrica: true }); break;
    case 'volverSoloInicio': cerrarHoja(); nativo.volverInicio().then(() => toast('Ya tienes la pantalla de inicio de tu móvil. Si Android pregunta, elige la suya.', 5000)).catch((e) => toast(e.message)); break;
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
  if (para === 'iconos') { const m = motivoDe(q); if (m) { abrirHoja({ tipo: 'pack', pack: PACKS_TEMA.find((p) => p.id === `mot-${m}`), colores: 'pack' }); misApps().then(() => pintarHoja()); } else if (q) toast('No hay dibujos de eso. Prueba con Navidad, gatos, espacio…'); return; }
  if (para === 'letras') { st.letras.texto = q; st.letras.pagina = 1; pintar(); return; }
  if (!q) return;
  if (para === 'sonidos') buscarSonido(q); else buscar(para, q);
});
document.addEventListener('input', (ev) => {
  const e = ev.target;
  if (e.matches('[data-muestra]')) { st.letras.muestra = e.value; document.querySelectorAll('.lista-letras .ejemplo').forEach((x) => { x.textContent = e.value || x.closest('.letra').querySelector('small').textContent.split(' · ')[0]; }); }
  if (e.matches('[data-campo="nombre"]')) { const v = e.value; clearTimeout(e.t); e.t = setTimeout(() => editar((t) => { t.nombre = v || 'Mi tema'; }, false), 500); }
  if (e.matches('[data-campo="buscaLetra"]')) { st.hoja.buscaLetra = e.value; clearTimeout(e.t); e.t = setTimeout(pintarHoja, 300); }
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
/** El fondo de antes que hay guardado (para enseñarlo en Ajustes). */
function mirarAntes() { nativo.estadoAntes().then((a) => { if (a) { st.antes = a; if (st.hoja?.tipo === 'ajustes') pintarHoja(); } }); }
window.managerVuelve = () => {
  // Al volver del ajuste de Android con el permiso dado: se guarda el fondo y sigue lo que se estaba haciendo
  const h = st.hoja; if (h?.tipo === 'guardarAntes' && h.esperando) { h.esperando = false; nativo.guardarAntes().then((r) => { st.antes = { ...st.antes, ...r }; if (!r.listo) { pintarHoja(); toast(r.permiso ? 'Tu móvil no deja copiar el fondo: elige tú la foto' : 'Falta activar el permiso', 5000); return; } st.antes = r; st.hoja = h.hoja; pintarHoja(); toast('Tu fondo de ahora está guardado'); h.seguir(); }).catch(() => {}); } if (st.alVolver) { const f = st.alVolver; nativo.sonidos().then((x) => { if (x?.permiso === false) return; st.alVolver = null; f(); }).catch(() => {}); } nativo.movil().then((m) => { const antes = st.movil?.esInicio; st.movil = m; if (antes !== m.esInicio) { pintar(); pintarHoja(); } }).catch(() => {}); };
window.managerAtras = () => { if ($('#grande')) { $('#grande').remove(); return true; } if (st.hoja) { cerrarHoja(); return true; } if (st.pestana !== 'inicio') { irA('inicio'); return true; } return false; };
window.managerIr = (p) => { if (p === 'volver') abrirHoja({ tipo: 'volver' }); else if (p === 'original') volverAlOriginal('todo'); else if (p === 'ajustes') abrirHoja({ tipo: 'ajustes' }); else if (PESTANAS.some(([k]) => k === p)) irA(p); };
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
  dibujosDeMotivos().then((d) => { st.dibujos = d; pintar(); });
  [st.version, st.movil] = await Promise.all([nativo.version(), nativo.movil().catch(() => null)]);
  ManagerStats.iniciar({ app: APP, version: st.version.version, plataforma: st.version.plataforma === 'android' ? 'Android' : 'web', dispositivo: st.version.dispositivo });
  enviarAjustesInicio();
  if (nube.haySesion()) await dentro(); else pintar();
}
arrancar();
