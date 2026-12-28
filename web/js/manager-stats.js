// Manager Stats para webs y PWA: manda a Manager Dev los usuarios, el uso, los eventos y los fallos de la app.
// Sin dependencias. Copia este archivo a la app y:
//   import ManagerStats from './manager-stats.js';
//   ManagerStats.iniciar({ app: 'tuportfolio', version: '2.3.0' });
//   ManagerStats.usuario({ id: user.id, correo: user.email, nombre: user.name, datos: { posiciones: 12 } });
//   ManagerStats.evento('orden', { simbolo: 'AAPL' });
//   const p = await ManagerStats.permisos();   // { bloqueado, beta, premium, admin } que pones en Manager Dev
//   if (await ManagerStats.puedeEntrar(user.email) === false) …   // apps solo para invitados
// Todo va a Firestore (proyecto de Manager Dev, colección managerApps/{app}/…) sin cuenta: las reglas solo dejan
// añadir datos con la forma correcta y nunca leer los de otros.

// El proyecto de Firebase de Manager Dev (los mismos valores que web/js/config.js de Manager-Dev)
const PROYECTO = 'manager-dev-277a7';
const CLAVE = 'AIzaSyAiQyZmm4MEOb2Qdl0ByuNjWWxWxF9aVEY';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents`;

// usuario: a quién se apuntan los eventos (la cuenta, si ha entrado); instalacion: este dispositivo (uno por instalación)
const cfg = { app: '', version: '', plataforma: 'web', usuario: '', instalacion: '', inicio: 0, listo: false, equipo: '', fallos: new Map(), enviados: 0 };
// Lo que se pide antes de que termine iniciar() espera aquí (p. ej. el usuario que entra al abrir la app)
let avisarListo;
const listo = new Promise((r) => { avisarListo = r; });
/** Ven las versiones en pruebas antes que nadie (las publicas para todos desde Manager Dev). */
export const TESTERS = ['guillermo.rc82@gmail.com', 'g.rioscorrea@gmail.com'];

const valor = (v) => {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'object' && !Array.isArray(v)) return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, valor(x)])) } };
  return { stringValue: String(v).slice(0, 4000) };
};
const campos = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, valor(v)]));

async function huella(texto) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
// Quién entró en este dispositivo (como en Android y en el Mac): así, al abrir la app con la sesión ya iniciada, la
// versión nueva se apunta en el dispositivo y en la cuenta sin tener que volver a entrar
const recordado = (k) => { try { return localStorage.getItem(`manager-stats-${k}-${cfg.app}`) || ''; } catch { return ''; } };
const recordar = (k, v) => {
  try { if (v) localStorage.setItem(`manager-stats-${k}-${cfg.app}`, v); else localStorage.removeItem(`manager-stats-${k}-${cfg.app}`); } catch { /* sin almacenamiento */ }
};
function idAnonimo() {
  try {
    let id = localStorage.getItem('manager-stats-id');
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('manager-stats-id', id); }
    return id;
  } catch { return crypto.randomUUID(); }
}
/** Qué dispositivo es (para la lista de dispositivos de cada usuario en Manager Dev): sistema, modelo y navegador. */
function dispositivo() {
  const ua = navigator.userAgent;
  const so = /Android/i.test(ua) ? 'Android' : /iPhone/i.test(ua) ? 'iPhone' : /iPad/i.test(ua) ? 'iPad' : /Mac/i.test(ua) ? 'Mac'
    : /Windows/i.test(ua) ? 'Windows' : /CrOS/i.test(ua) ? 'Chromebook' : /Linux/i.test(ua) ? 'Linux' : 'Otro';
  // El nombre que da la app (el del móvil, la tablet o el ordenador: «Galaxy Tab S9», «MacBook Pro de Ana»): sin él, el
  // del navegador. Hace falta para distinguir dos dispositivos iguales (dos Mac, un móvil y una tablet Android) en Manager Dev
  const modelo = cfg.equipo || (ua.match(/Android [\d.]+; (?:[a-z]{2}-[a-z]{2}; )?([^;)]+)/i) || [])[1]?.replace(/\s+Build\/.*$/, '');
  const nav = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
  // Dentro de una app (Capacitor/WebView) el navegador se presenta como «Chrome», pero no lo es
  // (__APP_NATIVA__: lo pone la ventana de las apps de ordenador, p. ej. TuPortfolio con Tauri)
  const nativa = !!window.Capacitor?.isNativePlatform?.() || /; wv\)/.test(ua) || !!window.__APP_NATIVA__;
  let app = false; try { app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { /* sin matchMedia */ }
  return [so, modelo && modelo.trim() !== 'K' ? modelo.trim() : null, nativa ? 'app' : app ? 'web instalada' : nav].filter(Boolean).join(' · ');
}
const pedir = (ruta, cuerpo, metodo = 'POST') => fetch(`${BASE}${ruta}${ruta.includes('?') ? '&' : '?'}key=${CLAVE}`, {
  method: metodo, headers: { 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined, keepalive: true,
}).catch(() => null);

// Cada cuántos minutos se escribe en Firestore, como mucho (límite gratis: 20.000 escrituras al día entre todas tus
// apps). LATIDO va también en el documento: así Manager Dev sabe cuánto esperar antes de dar a alguien por desconectado
const LATIDO = 5; const USO = 10;
let ultimaSenal = 0;

/** Crea o actualiza el usuario (con sesiones +1 y la fecha de alta la primera vez). */
async function guardarUsuario(extra, sumarSesion, id = cfg.usuario) {
  const nombre = `projects/${PROYECTO}/databases/(default)/documents/managerApps/${cfg.app}/usuarios/${id}`;
  const datos = { plataforma: cfg.plataforma, version: cfg.version, dispositivo: dispositivo(), idioma: navigator.language, ultima: new Date(), latido: LATIDO, ...extra };
  const transformaciones = [{ fieldPath: 'alta', minimum: { integerValue: String(Date.now()) } }];
  if (sumarSesion) transformaciones.push({ fieldPath: 'sesiones', increment: { integerValue: '1' } });
  if (id === cfg.instalacion) ultimaSenal = Date.now();
  return pedir(':commit', { writes: [{ update: { name: nombre, fields: campos(datos) }, updateMask: { fieldPaths: Object.keys(datos) }, updateTransforms: transformaciones }] });
}

// Mientras la app se usa, cada 5 minutos «última vez» en el documento de este dispositivo (Manager Dev enseña «en
// línea» a la persona si alguno de sus dispositivos ha dado señales hace poco). Solo si se está usando: en el
// ordenador una ventana detrás de otras también está «a la vista», y cada señal es una escritura del límite gratis
// de Firestore (con el foco, o tocada hace poco). Al volver a la app, solo si hace rato de la última
let ultimoToque = Date.now();
for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) window.addEventListener(ev, () => { ultimoToque = Date.now(); }, { passive: true, capture: true });
function latido() {
  if (!cfg.listo || document.visibilityState !== 'visible') return;
  if (!(document.hasFocus?.() ?? true) && Date.now() - ultimoToque > LATIDO * 60_000) return;
  // Se mira cada minuto, pero se manda cada 5: salir y volver a entrar no cuenta cada vez, y nunca pasan más de 6 (lo que
  // Manager Dev da por «en línea»)
  if (Date.now() - ultimaSenal < LATIDO * 60_000 - 2000) return;
  ultimaSenal = Date.now();
  pedir(':commit', { writes: [{ update: { name: `projects/${PROYECTO}/databases/(default)/documents/managerApps/${cfg.app}/usuarios/${cfg.instalacion}`, fields: campos({ ultima: new Date() }) },
    updateMask: { fieldPaths: ['ultima'] }, currentDocument: { exists: true } }] });
}

// El uso: en vez de un documento por evento (una escritura cada vez), se junta lo que pasa y se apunta como mucho cada
// 10 minutos (y al dejar de usar la app) en un documento por persona y día: managerApps/{app}/uso/{día}_{usuario},
// con cuántas veces pasó cada cosa (n), por horas (h), las sesiones y los minutos. Con muchos usuarios es lo que
// hace que no se acabe el límite gratis de Firestore.
let uso = null; let temporizadorUso = null;
const nombreCampo = (k) => (/^[A-Za-z_][A-Za-z_0-9]*$/.test(k) ? k : `\`${String(k).replace(/[\\`]/g, '\\$&')}\``);
// Al dejar la app se envía si hace 5 minutos de la última vez; si no, se guarda en el dispositivo por si el sistema la cierra
// (sale con el temporizador, o al volver a abrirla). Así entrar y salir muchas veces no es una escritura cada vez.
// Cada pestaña guarda lo suyo. Otra que se abra lo envía por ella, y entonces la primera ya no: nada se cuenta dos veces.
let ultimoUso = 0; let usoGuardado = false;
const pestana = Math.random().toString(36).slice(2);
const claveUso = (p) => `manager-stats-uso:${cfg.app}:${p}`;
/** Lo guardado, quitándolo. null si ya no está. */
function coger(clave) { try { const v = localStorage.getItem(clave); localStorage.removeItem(clave); return v; } catch { return null; } }
function repasarGuardado() {
  if (usoGuardado && coger(claveUso(pestana)) === null) uso = null; // lo ha enviado otra pestaña
  usoGuardado = false;
}
function alDejarla() {
  if (!uso) return;
  if (Date.now() - ultimoUso >= 5 * 60_000) { enviarUso(); return; }
  try { localStorage.setItem(claveUso(pestana), JSON.stringify(uso)); usoGuardado = true; } catch { enviarUso(); }
}
/** Al abrir la app: lo que se quedó sin enviar la última vez. */
function recuperarUso() {
  let claves = []; try { claves = Object.keys(localStorage).filter((k) => k.startsWith(claveUso(''))); } catch { /* sin almacenamiento */ }
  for (const k of claves) {
    try { const u = JSON.parse(coger(k) || 'null'); if (u?.usuario && u.n && u.h) mandarUso(u); } catch { /* a medias */ }
  }
}
function apuntarUso(tipo, datos) {
  repasarGuardado();
  uso = uso || { usuario: cfg.usuario, n: {}, h: {}, sesiones: 0, minutos: 0 };
  if (tipo === 'sesion') uso.sesiones++;
  else uso.n[tipo] = (uso.n[tipo] || 0) + 1;
  if (tipo === 'sesion_fin') uso.minutos += Math.max(0, Math.round(Number(datos?.minutos) || 0));
  const hora = String(new Date().getHours());
  uso.h[hora] = (uso.h[hora] || 0) + 1;
  if (!temporizadorUso) temporizadorUso = setTimeout(enviarUso, USO * 60_000);
}
function enviarUso() {
  clearTimeout(temporizadorUso); temporizadorUso = null;
  repasarGuardado();
  const u = uso; uso = null;
  if (!u || !cfg.listo) return;
  ultimoUso = Date.now();
  mandarUso(u);
}
function mandarUso(u) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const dia = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  const mas = (campo, n) => ({ fieldPath: campo, increment: { integerValue: String(n) } });
  const fijos = { usuario: u.usuario, plataforma: cfg.plataforma, version: cfg.version, dia, fecha: hoy, ultima: new Date() };
  const sumas = [mas('w', 1)];
  if (u.sesiones) sumas.push(mas('sesiones', u.sesiones));
  if (u.minutos) sumas.push(mas('minutos', u.minutos));
  for (const [k, n] of Object.entries(u.n)) sumas.push(mas(`n.${nombreCampo(k)}`, n));
  for (const [k, n] of Object.entries(u.h)) sumas.push(mas(`h.${nombreCampo(k)}`, n));
  pedir(':commit', { writes: [{ update: { name: `projects/${PROYECTO}/databases/(default)/documents/managerApps/${cfg.app}/uso/${dia}_${u.usuario}`, fields: campos(fijos) },
    updateMask: { fieldPaths: Object.keys(fijos) }, updateTransforms: sumas }] });
}

const ManagerStats = {
  /** Al arrancar la app. */
  /** dispositivo: el nombre del dispositivo, si la app lo sabe (p. ej. el del ordenador o el modelo del móvil). */
  async iniciar({ app, version = '', plataforma = 'web', dispositivo: equipo = '' }) {
    Object.assign(cfg, { app, version, plataforma, inicio: Date.now(), equipo: String(equipo || '').trim().slice(0, 80) });
    cfg.instalacion = await huella(`${app}:${idAnonimo()}`);
    cfg.usuario = recordado('usuario') || cfg.instalacion;
    cfg.listo = true;
    ultimaSenal = Date.now(); // la primera señal va con el usuario, aquí abajo
    recuperarUso();
    window.addEventListener('error', (e) => ManagerStats.fallo(e.error || e.message));
    window.addEventListener('unhandledrejection', (e) => ManagerStats.fallo(e.reason));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && cfg.inicio) {
        ManagerStats.evento('sesion_fin', { minutos: Math.max(1, Math.round((Date.now() - cfg.inicio) / 60000)) });
        cfg.inicio = 0;
      } else if (document.visibilityState === 'visible' && !cfg.inicio) { cfg.inicio = Date.now(); ManagerStats.evento('sesion'); }
    });
    setInterval(latido, 60_000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') latido(); else alDejarla(); });
    window.addEventListener('pagehide', enviarUso);
    // Cuelgues: con la página a la vista, un temporizador de 1 s. Si entre dos tics pasan más de 5 s, la página ha
    // estado parada (no respondía): se apunta como fallo «cuelgue», con cuánto duró (como mucho uno cada 10 minutos).
    let tic = 0; let ultimoCuelgue = 0;
    document.addEventListener('visibilitychange', () => { tic = 0; });
    setInterval(() => {
      const ahora = Date.now(); const antes = tic; tic = ahora;
      if (!antes || document.visibilityState !== 'visible') return;
      const parada = (ahora - antes) / 1000 - 1;
      // Más de 2 minutos: el ordenador se ha dormido (no es un cuelgue)
      if (parada < 5 || parada > 120 || ahora - ultimoCuelgue < 10 * 60_000) return;
      ultimoCuelgue = ahora;
      ManagerStats.fallo(Object.assign(new Error(`La página no respondió durante ${Math.round(parada)} s`), { name: 'Cuelgue', stack: '' }), 'cuelgue');
    }, 1000);
    // Este dispositivo (cada instalación tiene el suyo; al entrar con la cuenta se le pone el correo) y, si ya había
    // entrado, su cuenta: los dos con la versión que se usa ahora
    await guardarUsuario({ anonimo: true, correo: recordado('correo') || undefined }, cfg.usuario === cfg.instalacion, cfg.instalacion);
    if (cfg.usuario !== cfg.instalacion) await guardarUsuario({ anonimo: false }, true);
    ManagerStats.evento('sesion');
    avisarListo();
  },
  /** Cuando el usuario entra con su cuenta. datos: sus totales (p. ej. { memories: 120, gb: 3.2 }). */
  async usuario({ id, correo, nombre, foto, datos } = {}) {
    await listo;
    if (!correo && !id) return;
    const c = correo ? correo.toLowerCase() : undefined;
    const cuenta = await huella(`${cfg.app}:${c || id.toLowerCase()}`);
    // Lo que hoy ya se apuntó igual no se vuelve a escribir (la versión y la sesión las apunta iniciar)
    const marca = async (x) => `${new Date().toDateString()} ${await huella(JSON.stringify([cuenta, cfg.instalacion, cfg.version, x]))}`;
    const suyo = await marca([c, nombre]); const todo = await marca([c, nombre, foto, datos]);
    // El dispositivo pasa a ser de esta persona (así Manager Dev sabe en cuántos y en cuáles tiene la app)
    if (recordado('dispositivo') !== suyo && (await guardarUsuario({ correo: c, nombre, anonimo: true }, false, cfg.instalacion))?.ok) recordar('dispositivo', suyo);
    if (cfg.usuario !== cuenta) { enviarUso(); cfg.usuario = cuenta; } // lo de antes de entrar, a nombre de este dispositivo
    recordar('usuario', cuenta);
    if (c) recordar('correo', c);
    if (recordado('cuenta') === todo) return;
    if ((await guardarUsuario({ correo: c, nombre, foto, datos, anonimo: false }, false))?.ok) recordar('cuenta', todo);
    // Si estaba invitado, la invitación pasa a aceptada en Manager Dev (sin esperar: no frena la entrada)
    if (correo) ManagerStats.invitacion(correo, { aceptar: true }).catch(() => {});
  },
  /** Algo que pasa en la app (tipo corto, sin datos personales). */
  evento(tipo, datos) {
    if (!cfg.listo) { listo.then(() => ManagerStats.evento(tipo, datos)); return; }
    apuntarUso(String(tipo).slice(0, 40), datos);
    // Al dejar de usar la app (sesion_fin), enseguida (enviado o guardado): puede que no vuelva a haber ocasión
    if (tipo === 'sesion_fin') alDejarla();
  },
  /** Un error (se llama solo con los errores sin capturar). */
  fallo(error, contexto) {
    if (!cfg.listo || !error) return;
    const e = error instanceof Error ? error : new Error(String(error));
    // El mismo fallo, una vez cada 10 minutos, y 50 en total por arranque: uno que se repite sin parar gastaría él solo
    // todas las escrituras gratis del día
    const cual = `${e.name}: ${e.message}`.slice(0, 200);
    if (cfg.enviados >= 50 || Date.now() - (cfg.fallos.get(cual) || 0) < 10 * 60_000) return;
    cfg.fallos.set(cual, Date.now()); cfg.enviados++;
    pedir(`/managerApps/${cfg.app}/fallos`, { fields: campos({ mensaje: `${e.name}: ${e.message}`.slice(0, 2000), pila: (e.stack || '').slice(0, 3800), contexto,
      usuario: cfg.usuario, plataforma: cfg.plataforma, version: cfg.version, dispositivo: dispositivo(), fecha: new Date() }) });
  },
  /** Al cerrar sesión: lo siguiente va otra vez a este dispositivo, sin cuenta. */
  salir() { enviarUso(); cfg.usuario = cfg.instalacion; for (const k of ['usuario', 'correo', 'dispositivo', 'cuenta']) recordar(k, ''); },
  /** Los permisos que le has puesto a este usuario en Manager Dev. */
  async permisos() {
    await listo;
    const r = await fetch(`${BASE}/managerApps/${cfg.app}/usuarios/${cfg.usuario}?key=${CLAVE}&mask.fieldPaths=permisos`).catch(() => null);
    if (!r || !r.ok) return {};
    const d = await r.json();
    return Object.fromEntries(Object.entries(d.fields?.permisos?.mapValue?.fields || {}).map(([k, v]) => [k, !!v.booleanValue]));
  },
  /**
   * La versión que le toca a este usuario, para el actualizador o la web de descargas de la app:
   * los testers reciben la última (aunque esté en pruebas); el resto, solo la publicada para todos.
   * repo: 'guillermorc-gain/NoteIt-descargas' (donde están las versiones). Devuelve la versión de GitHub o null.
   */
  async versionDisponible(correo, repo) {
    // Primero el servicio de actualizaciones de Manager Dev (funciona aunque el repositorio sea privado)
    const nombre = String(repo).split('/').pop();
    const s = await fetch(`https://manager-dev-actualizaciones.vercel.app/v/${nombre}?correo=${encodeURIComponent(correo || '')}`).catch(() => null);
    if (s && s.ok) { const v = await s.json().catch(() => null); if (v && v.tag) return { tag: v.tag, pruebas: !!v.pruebas, notas: v.notas, archivos: v.archivos || [] }; }
    const tester = TESTERS.includes(String(correo || '').toLowerCase());
    const api = `https://api.github.com/repos/${repo}/releases`;
    const r = await fetch(tester ? `${api}?per_page=10` : `${api}/latest`).catch(() => null);
    if (!r || !r.ok) return null;
    const d = await r.json();
    const v = tester ? d.find((x) => !x.draft) : d;
    return v ? { tag: v.tag_name, pruebas: !!v.prerelease, notas: v.body, archivos: (v.assets || []).map((a) => ({ nombre: a.name, url: a.browser_download_url, tam: a.size })) } : null;
  },
  /**
   * Apps solo para invitados: ¿puede usar la app este correo? true si es tester o tiene invitación de Manager Dev (no
   * rechazada) y no está bloqueado; false si no. Sin conexión, lo último que se supo (null si nunca se supo). La primera
   * vez marca la invitación como aceptada. Si le quitas la invitación o lo bloqueas, la próxima vez ya no entra.
   */
  async puedeEntrar(correo) {
    const c = String(correo || '').trim().toLowerCase();
    if (!c) return false;
    const k = `manager-stats-acceso-${cfg.app}-${c}`;
    const guardado = () => { try { const v = localStorage.getItem(k); return v === null ? null : v === '1'; } catch { return null; } };
    if (TESTERS.includes(c)) return true;
    const id = c.replace(/[/.]/g, '_');
    const r = await fetch(`${BASE}/managerApps/${cfg.app}/invitaciones/${id}?key=${CLAVE}`).catch(() => null);
    if (!r || (r.status !== 200 && r.status !== 404)) return guardado();
    let si = false;
    if (r.status === 200) {
      const f = (await r.json().catch(() => ({}))).fields || {};
      si = f.estado?.stringValue !== 'rechazada';
      if (si) {
        const u = await fetch(`${BASE}/managerApps/${cfg.app}/usuarios/${await huella(`${cfg.app}:${c}`)}?key=${CLAVE}&mask.fieldPaths=permisos`).catch(() => null);
        if (u && u.ok) si = (await u.json().catch(() => ({}))).fields?.permisos?.mapValue?.fields?.bloqueado?.booleanValue !== true;
      }
      if (si && f.estado?.stringValue !== 'aceptada') ManagerStats.invitacion(c, { aceptar: true }).catch(() => {});
    }
    try { localStorage.setItem(k, si ? '1' : '0'); } catch { /* sin almacenamiento */ }
    return si;
  },
  /** ¿Está invitado este correo? Devuelve { estado, rol, permisos } o null. aceptar: marca la invitación como aceptada. */
  async invitacion(correo, { aceptar = false } = {}) {
    const id = correo.toLowerCase().replace(/[/.]/g, '_');
    const r = await fetch(`${BASE}/managerApps/${cfg.app}/invitaciones/${id}?key=${CLAVE}`).catch(() => null);
    if (!r || !r.ok) return null;
    const f = (await r.json()).fields || {};
    if (aceptar && f.estado?.stringValue !== 'aceptada') {
      await pedir(`/managerApps/${cfg.app}/invitaciones/${id}?updateMask.fieldPaths=estado&updateMask.fieldPaths=aceptada`,
        { fields: campos({ estado: 'aceptada', aceptada: new Date() }) }, 'PATCH');
    }
    return { estado: f.estado?.stringValue || 'pendiente', rol: f.rol?.stringValue || 'usuario' };
  },
};

export default ManagerStats;
if (typeof window !== 'undefined') window.ManagerStats = ManagerStats;
