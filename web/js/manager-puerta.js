// Manager Puerta (web y apps con WebView): apps solo para invitados. Si quien ha entrado no tiene invitación de
// Manager Dev para esta app (o lo has bloqueado), un aviso grande en medio de la pantalla tapa la app. Sin dependencias.
// Copia este archivo a la app y, cuando sepas quién ha entrado:
//   import ManagerPuerta from './manager-puerta.js';
//   ManagerPuerta.vigilar({ app: 'alimentai', nombre: 'AlimentAi', correo: () => usuario?.email });
// Con la app a la vista se vuelve a comprobar cada 5 minutos (cada 2 si está tapada; cada hora si es una ventana detrás de
// otras, y al volver a ella). Sin cuenta (aún no ha entrado) solo se tapa si has bloqueado este dispositivo en Manager Dev
// (sale como «Sin cuenta · …»; necesita manager-stats.js en la app).
// Tus dos cuentas entran siempre. Sin conexión con Manager Dev, vale lo último que se supo.
// Quien no está invitado puede pulsar «Solicitar invitación»: te llega a Manager Dev (Usuarios) para aceptarla.

const PROYECTO = 'manager-dev-277a7';
const CLAVE = 'AIzaSyAiQyZmm4MEOb2Qdl0ByuNjWWxWxF9aVEY';
const TESTERS = ['guillermo.rc82@gmail.com', 'g.rioscorrea@gmail.com'];

async function huella(texto) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

/** ¿Puede usar la app este correo? true / false; null si no hay conexión y nunca se supo. */
export async function puedeEntrar(app, correo) {
  const c = String(correo || '').trim().toLowerCase();
  if (!c.includes('@')) return false;
  if (TESTERS.includes(c)) return true;
  const base = `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents/managerApps/${app}`;
  const k = `manager-puerta-${app}-${c}`;
  const guardado = () => { try { const v = localStorage.getItem(k); return v === null ? null : v === '1'; } catch { return null; } };
  const r = await fetch(`${base}/invitaciones/${c.replace(/[/.]/g, '_')}?key=${CLAVE}`).catch(() => null);
  if (!r || (r.status !== 200 && r.status !== 404)) return guardado();
  let si = false;
  if (r.status === 200) {
    const f = (await r.json().catch(() => ({}))).fields || {};
    si = f.estado?.stringValue !== 'rechazada';
    if (si) {
      const u = await fetch(`${base}/usuarios/${await huella(`${app}:${c}`)}?key=${CLAVE}&mask.fieldPaths=permisos`).catch(() => null);
      if (u && u.ok) si = (await u.json().catch(() => ({}))).fields?.permisos?.mapValue?.fields?.bloqueado?.booleanValue !== true;
    }
  }
  try { localStorage.setItem(k, si ? '1' : '0'); } catch { /* sin almacenamiento */ }
  return si;
}

/**
 * ¿Has bloqueado este dispositivo en Manager Dev? Vale aunque no haya entrado con ninguna cuenta. Es el mismo
 * dispositivo que apunta manager-stats.js; sin él, no se sabe (false). Sin conexión, lo último que se supo.
 */
export async function dispositivoBloqueado(app) {
  let id = null;
  try { id = localStorage.getItem('manager-stats-id'); } catch { /* sin almacenamiento */ }
  if (!id) return false;
  const k = `manager-puerta-${app}-dispositivo`;
  const guardado = () => { try { return localStorage.getItem(k) === '1'; } catch { return false; } };
  const base = `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents/managerApps/${app}`;
  const r = await fetch(`${base}/usuarios/${await huella(`${app}:${id}`)}?key=${CLAVE}&mask.fieldPaths=permisos`).catch(() => null);
  if (!r || (r.status !== 200 && r.status !== 404)) return guardado();
  const si = r.status === 200 && (await r.json().catch(() => ({}))).fields?.permisos?.mapValue?.fields?.bloqueado?.booleanValue === true;
  try { localStorage.setItem(k, si ? '1' : '0'); } catch { /* sin almacenamiento */ }
  return si;
}

/** Pedir usar la app: llega a Manager Dev como solicitud de invitación. true si se ha enviado o ya estaba pedida. */
export async function solicitarInvitacion(app, correo, { nombre = '', mensaje = '' } = {}) {
  const c = String(correo || '').trim().toLowerCase();
  if (!c.includes('@')) return false;
  const f = (v) => ({ stringValue: String(v) });
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents/managerApps/${app}/solicitudes?documentId=${c.replace(/[/.]/g, '_')}&key=${CLAVE}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { correo: f(c), nombre: f(nombre), mensaje: f(mensaje), plataforma: f('web'), estado: f('pendiente'), fecha: { timestampValue: new Date().toISOString() } } }),
  }).catch(() => null);
  return !!r && (r.ok || r.status === 409); // 409: ya la había pedido
}

/** Cómo va la solicitud de ese correo: 'pendiente', 'aceptada', 'rechazada' o null si no ha pedido. */
export async function estadoSolicitud(app, correo) {
  const c = String(correo || '').trim().toLowerCase();
  if (!c.includes('@')) return null;
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents/managerApps/${app}/solicitudes/${c.replace(/[/.]/g, '_')}?key=${CLAVE}&mask.fieldPaths=estado`).catch(() => null);
  if (!r || !r.ok) return null;
  return (await r.json().catch(() => ({}))).fields?.estado?.stringValue || null;
}

const TEXTO_SOLICITUD = {
  pendiente: 'Has pedido una invitación. En cuanto la acepten podrás usar la app (se comprueba sola cada 2 minutos).',
  rechazada: 'Tu solicitud de invitación no se ha aceptado.',
  aceptada: 'Tu solicitud se ha aceptado: en un momento podrás usar la app.',
};

// La pantalla de invitación de cada app (logo, lo que hace, animaciones y «Solicitar invitación»), del servicio de
// Manager Dev. Si no se puede cargar (sin conexión), se queda el aviso sencillo de aquí.
const SERVICIO = 'https://manager-dev-actualizaciones.vercel.app';
function pantallaBonita(d, correo) {
  if (!cfg) return;
  let n = ''; try { n = cfg.nombreUsuario?.() || ''; } catch { /* sin nombre */ }
  const url = `${SERVICIO}/invitacion/${encodeURIComponent(cfg.app)}?correo=${encodeURIComponent(correo)}&nombre=${encodeURIComponent(n)}${cfg.salir ? '&salir=1' : ''}`;
  fetch(url, { method: 'HEAD' }).then((r) => {
    if (!r.ok || !d.isConnected) return;
    const f = document.createElement('iframe');
    f.src = url; f.title = 'Invitación';
    f.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#0d0d16;opacity:0;transition:opacity .4s');
    f.addEventListener('load', () => { f.style.opacity = '1'; });
    d.appendChild(f);
  }).catch(() => { /* sin conexión: el aviso sencillo */ });
}
// Lo que pide la pantalla de invitación: «salir» (entrar con otra cuenta) o «mirar» (la han aceptado)
if (typeof window !== 'undefined') window.addEventListener('message', (e) => {
  if (e.origin !== SERVICIO || e.data?.tipo !== 'manager-puerta') return;
  if (e.data.accion === 'mirar') mirar();
  if (e.data.accion === 'salir') { try { cfg?.salir?.(); } catch { /* nada */ } }
});

const esc = (t) => String(t || '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/** Tapa la app: sin invitación para ese correo o, sin correo, este dispositivo bloqueado. */
function tapar(sin, correo, nombre, solicitud = null) {
  let d = document.getElementById('manager-puerta');
  const tipo = correo ? 'invitacion' : 'dispositivo';
  if (d && (!sin || d.dataset.tipo !== tipo)) { d.remove(); d = null; }
  if (!sin || d) return;
  d = document.createElement('div');
  d.id = 'manager-puerta';
  d.dataset.tipo = tipo;
  d.setAttribute('style', 'position:fixed;inset:0;z-index:2147483647;background:rgba(16,16,24,.96);display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,sans-serif');
  d.innerHTML = `<div style="max-width:520px;width:100%;background:#1e1e2a;border:2px solid #e5484d;border-radius:28px;padding:36px 28px;text-align:center;color:#fff">
    <div style="font-size:64px">🔒</div>${correo ? `<h1 style="font-size:32px;margin:8px 0;color:#fff">No tienes invitación</h1>
    <p style="font-size:18px;color:#e6e6f0">${esc(nombre)} es solo para personas invitadas.</p>
    <p style="font-size:16px;color:#b8b8c8">Has entrado con ${esc(correo)}, que no está invitado.</p>
    <p id="manager-puerta-sol" style="font-size:15px;color:#e6e6f0">${esc(TEXTO_SOLICITUD[solicitud] || 'Puedes pedir una invitación: le llegará a quien gestiona la app y, si la acepta, podrás usarla.')}</p>
    ${solicitud ? '' : '<button id="manager-puerta-pedir" style="width:100%;margin:8px 0;padding:14px;border:0;border-radius:999px;background:#7c5cff;color:#fff;font-size:16px;font-weight:700;cursor:pointer">✉️ Solicitar invitación</button>'}`
    : `<h1 style="font-size:32px;margin:8px 0;color:#fff">No puedes usar la app</h1>
    <p style="font-size:18px;color:#e6e6f0">${esc(nombre)} está bloqueada en este dispositivo.</p>
    <p style="font-size:16px;color:#b8b8c8">Es solo para personas invitadas. Si crees que es un error, pide acceso a quien te pasó la app.</p>`}
    <p style="font-size:14px;color:#8a8aa0">Se vuelve a comprobar solo cada 2 minutos.</p></div>`;
  (document.body || document.documentElement).appendChild(d);
  const b = d.querySelector('#manager-puerta-pedir');
  if (b && cfg) b.addEventListener('click', async () => {
    b.disabled = true; b.textContent = 'Enviando…';
    let n = ''; try { n = cfg.nombreUsuario?.() || ''; } catch { /* sin nombre */ }
    if (await solicitarInvitacion(cfg.app, correo, { nombre: n })) {
      b.remove(); d.querySelector('#manager-puerta-sol').textContent = TEXTO_SOLICITUD.pendiente;
    } else { b.disabled = false; b.textContent = '✉️ Solicitar invitación (no se pudo enviar: vuelve a probar)'; }
  });
  if (correo) pantallaBonita(d, correo);
}

let cfg = null;
const correoDeAhora = () => { try { return String(cfg.correo() || '').trim().toLowerCase(); } catch { return ''; /* aún no */ } };
// Cada comprobación son hasta 3 lecturas del límite gratis de Firestore (50.000 al día entre todas tus apps): solo con la
// app a la vista, cada 2 minutos si está tapada (esperando la invitación), cada 5 (o `cada`) si ya se puede usar y cada hora si es una
// ventana de ordenador detrás de otras (también está «a la vista»). Si cambia la cuenta, en menos de un minuto.
let ultimaMirada = 0; let correoMirado = '';
function mirarSiToca() {
  if (!cfg || document.visibilityState !== 'visible') return;
  const cada = (document.getElementById('manager-puerta') ? 2 : (document.hasFocus?.() ?? true) ? cfg.cada : Math.max(60, cfg.cada)) * 60_000;
  if (correoDeAhora() !== correoMirado || Date.now() - ultimaMirada >= cada - 2000) mirar();
}
async function mirar() {
  if (!cfg) return;
  ultimaMirada = Date.now(); correoMirado = correoDeAhora();
  // El dispositivo bloqueado, con cuenta o sin ella
  if (await dispositivoBloqueado(cfg.app)) { tapar(true, null, cfg.nombre); return; }
  const correo = correoDeAhora();
  if (!correo.includes('@')) { tapar(false); return; }
  const si = await puedeEntrar(cfg.app, correo);
  tapar(si === false, correo, cfg.nombre, si === false ? await estadoSolicitud(cfg.app, correo) : null);
}

const ManagerPuerta = {
  puedeEntrar,
  dispositivoBloqueado,
  solicitarInvitacion,
  estadoSolicitud,
  /**
   * app: su id en Manager Dev; nombre: el de la app; correo: función que devuelve el correo de quien ha entrado;
   * nombreUsuario (opcional): función con su nombre, para la solicitud de invitación;
   * salir (opcional): función que cierra la sesión, para «Entrar con otra cuenta»;
   * cada (opcional): minutos entre comprobaciones de quien ya puede entrar (5, o más para gastar menos).
   */
  vigilar({ app, nombre, correo, nombreUsuario, salir, cada }) {
    const primera = !cfg;
    cfg = { app, nombre, correo, nombreUsuario, salir, cada: Math.max(5, Number(cada) || 5) };
    mirar();
    if (primera) {
      setInterval(mirarSiToca, 60_000);
      document.addEventListener('visibilitychange', mirarSiToca);
      window.addEventListener('focus', mirarSiToca);
    }
  },
  /** Volver a mirar ya (p. ej. justo al entrar o al cambiar de cuenta). */
  mirar,
};

export default ManagerPuerta;
if (typeof window !== 'undefined') window.ManagerPuerta = ManagerPuerta;
