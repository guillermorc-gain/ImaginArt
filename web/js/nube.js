// La cuenta de Google y Firestore (el proyecto de Firebase de Manager Dev, en config.js).
// Sin el SDK de Firebase: la sesión es un «refresh token» que se cambia por un token de acceso, y Firestore
// se usa por REST. Así funciona igual dentro de la app de Android, en la ventana del Mac y en las pruebas.

import { FIREBASE } from './config.js';

const CLAVE_SESION = 'imaginart-sesion';
let sesion = leerSesion();

function leerSesion() {
  try { return JSON.parse(localStorage.getItem(CLAVE_SESION) || 'null'); } catch { return null; }
}
function guardarSesion(s) {
  sesion = s;
  try { s ? localStorage.setItem(CLAVE_SESION, JSON.stringify(s)) : localStorage.removeItem(CLAVE_SESION); } catch { /* sin almacenamiento */ }
}

export const haySesion = () => !!(sesion && sesion.refresh);
export const yo = () => sesion;

export class ErrorCuenta extends Error {}

// Cualquiera puede entrar: si puede usar la app lo decide su invitación de Manager Dev (manager-puerta.js)
function comprobarCuenta(email) {
  if (!String(email || '').includes('@')) throw new ErrorCuenta('Google no ha dado el correo de la cuenta: vuelve a probar.');
}

/** Android: el navegador entra con Google y devuelve a la app el «ID token», que aquí se cambia por una sesión de Firebase. */
export async function entrarConTokenGoogle(idTokenGoogle) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${FIREBASE.apiKey}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ postBody: `id_token=${encodeURIComponent(idTokenGoogle)}&providerId=google.com`, requestUri: 'http://localhost', returnSecureToken: true, returnIdpCredential: true }),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error?.message || 'Google no ha aceptado la cuenta');
  comprobarCuenta(d.email);
  guardarSesion({ refresh: d.refreshToken, idToken: d.idToken, caduca: Date.now() + (Number(d.expiresIn) - 120) * 1000,
    uid: d.localId, email: d.email, nombre: d.displayName || d.fullName || '', foto: (d.photoUrl || '').replace(/=s\d+-c$/, '=s256-c') });
  return sesion;
}

/** Mac: el navegador entra con Google y la app pasa aquí la sesión (refresh token + datos de la cuenta). */
export function entrarConSesion(s) {
  comprobarCuenta(s.email);
  guardarSesion({ refresh: s.refresco || s.refresh, idToken: s.idToken || '', caduca: s.idToken ? Date.now() + 50 * 60_000 : 0,
    uid: s.uid, email: s.email, nombre: s.nombre || '', foto: s.foto || '' });
  return sesion;
}

export function salir() { guardarSesion(null); }

/** Un token de acceso válido (se renueva solo cada hora). */
export async function token() {
  if (!sesion) throw new ErrorCuenta('No has entrado');
  if (sesion.idToken && Date.now() < sesion.caduca) return sesion.idToken;
  const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${FIREBASE.apiKey}`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(sesion.refresh)}`,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 400) { guardarSesion(null); throw new ErrorCuenta('Tu sesión de Google ha caducado: vuelve a entrar.'); }
    throw new Error('Sin conexión con Google');
  }
  guardarSesion({ ...sesion, idToken: d.id_token, refresh: d.refresh_token || sesion.refresh, caduca: Date.now() + (Number(d.expires_in) - 120) * 1000 });
  return sesion.idToken;
}

// ---------- Firestore por REST ----------
const RAIZ = `projects/${FIREBASE.projectId}/databases/(default)/documents`;
const URL_FS = `https://firestore.googleapis.com/v1/${RAIZ}`;

export function aValor(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === 'string') return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(aValor) } };
  if (typeof v === 'object') return { mapValue: { fields: Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, aValor(x)])) } };
  return { stringValue: String(v) };
}
export function desdeValor(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return new Date(v.timestampValue).getTime();
  if ('nullValue' in v) return null;
  if ('mapValue' in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, desdeValor(x)]));
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(desdeValor);
  if ('referenceValue' in v) return v.referenceValue;
  return null;
}
const doc = (d) => d && ({ id: d.name.split('/').pop(), ruta: d.name.slice(d.name.indexOf('/documents/') + 11), actualizado: d.updateTime ? new Date(d.updateTime).getTime() : 0,
  ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, desdeValor(v)])) });

async function fs(metodo, ruta, cuerpo, url = URL_FS) {
  const r = await fetch(url + ruta, {
    method: metodo,
    headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (r.status === 404 && metodo === 'GET') return null;
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = d.error?.message || `Firestore ${r.status}`;
    const e = new Error(/PERMISSION_DENIED|403/.test(m + r.status)
      ? 'No tienes permiso para ver esto (¿tienes invitación a ImaginArt?).'
      : /RESOURCE_EXHAUSTED|429/.test(m + r.status) ? 'Firestore ha llegado a su límite gratis de hoy.' : m);
    e.status = r.status;
    throw e;
  }
  return d;
}

export async function leer(ruta) { return doc(await fs('GET', `/${ruta}`)); }

export async function lista(coleccion, { tam = 300, orden } = {}) {
  const res = [];
  let pagina = '';
  do {
    const d = await fs('GET', `/${coleccion}?pageSize=${tam}${orden ? `&orderBy=${encodeURIComponent(orden)}` : ''}${pagina ? `&pageToken=${pagina}` : ''}`);
    if (!d) break;
    res.push(...(d.documents || []).map(doc));
    pagina = d.nextPageToken || '';
  } while (pagina && res.length < 3000);
  return res;
}

/** Fusiona los campos (no borra los demás). */
export async function guardar(ruta, campos) {
  const mascara = Object.keys(campos).map((k) => `updateMask.fieldPaths=${encodeURIComponent('`' + k.replace(/`/g, '') + '`')}`).join('&');
  return doc(await fs('PATCH', `/${ruta}?${mascara}`, { fields: aValor(campos).mapValue.fields }));
}

/** Cambia un campo dentro de un mapa (p. ej. ['maquinas', id]) sin tocar el resto del documento. */
export async function guardarRuta(ruta, partes, valor) {
  const camino = partes.map((p) => '`' + String(p).replace(/`/g, '') + '`').join('.');
  let campos = valor;
  for (const p of [...partes].reverse()) campos = { [p]: campos };
  return doc(await fs('PATCH', `/${ruta}?updateMask.fieldPaths=${encodeURIComponent(camino)}`, { fields: aValor(campos).mapValue.fields }));
}

export async function crear(coleccion, campos) { return doc(await fs('POST', `/${coleccion}`, { fields: aValor(campos).mapValue.fields })); }

export async function borrar(ruta) { await fs('DELETE', `/${ruta}`); }

/** Consulta: filtros [[campo, op, valor]], op en EQUAL, GREATER_THAN_OR_EQUAL… */
export async function consulta(coleccion, { donde = [], orden, desc = false, limite = 200, padre = '' } = {}) {
  const filtros = donde.map(([campo, op, valor]) => ({ fieldFilter: { field: { fieldPath: campo }, op, value: aValor(valor) } }));
  const q = {
    from: [{ collectionId: coleccion }],
    ...(filtros.length ? { where: filtros.length === 1 ? filtros[0] : { compositeFilter: { op: 'AND', filters: filtros } } } : {}),
    ...(orden ? { orderBy: [{ field: { fieldPath: orden }, direction: desc ? 'DESCENDING' : 'ASCENDING' }] } : {}),
    limit: limite,
  };
  const d = await fs('POST', ':runQuery', { structuredQuery: q }, `${URL_FS}${padre ? '/' + padre : ''}`);
  return (d || []).filter((x) => x.document).map((x) => doc(x.document));
}

/** Cuántos documentos hay (sin descargarlos). */
export async function contar(coleccion, { donde = [], padre = '' } = {}) {
  const filtros = donde.map(([campo, op, valor]) => ({ fieldFilter: { field: { fieldPath: campo }, op, value: aValor(valor) } }));
  const d = await fs('POST', ':runAggregationQuery', {
    structuredAggregationQuery: {
      structuredQuery: { from: [{ collectionId: coleccion }], ...(filtros.length ? { where: filtros.length === 1 ? filtros[0] : { compositeFilter: { op: 'AND', filters: filtros } } } : {}) },
      aggregations: [{ alias: 'n', count: {} }],
    },
  }, `${URL_FS}${padre ? '/' + padre : ''}`);
  return Number(d?.[0]?.result?.aggregateFields?.n?.integerValue || 0);
}

/** Suma n a uno o varios campos numéricos (p. ej. las veces que se ha aplicado un tema de la galería). */
export async function incrementar(ruta, campos) {
  const nombre = `${RAIZ}/${ruta}`;
  await fs('POST', ':commit', { writes: [{ transform: { document: nombre,
    fieldTransforms: Object.entries(campos).map(([campo, n]) => ({ fieldPath: campo, increment: aValor(n) })) } }] });
}

/** Crea o sustituye un documento entero con ese id. */
export async function poner(ruta, campos) {
  return doc(await fs('PATCH', `/${ruta}`, { fields: aValor(campos).mapValue.fields }));
}
