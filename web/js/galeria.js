// La nube: la galería de temas de todos (los que crea ImaginArt y los que comparte la gente) y la copia de seguridad
// de cada persona (sus temas, lo que ha aplicado y sus ajustes).
//
// Dónde se guarda, gratis aunque haya muchos temas:
//   · Firestore (proyecto de Manager Dev): solo el tema en sí (colores, iconos, letra y de dónde es la foto), unos 2 KB.
//     Con el plan gratis caben cientos de miles.
//   · Las fotos de internet no se copian: el tema guarda su dirección (Wikimedia, Wallhaven, museos…), en la máxima
//     calidad que tenga. No ocupan nada.
//   · Las fotos que sube la gente: en la rama «galeria» del repositorio ImaginArt de GitHub (público y sin límite de
//     espacio en la práctica), servidas por GitHub. Las sube el servicio de Manager Dev, que comprueba la sesión.

import * as nube from './nube.js';
import { pedir, fotoParaSubir } from './nativo.js';
import { SERVICIO, GALERIA_FOTOS } from './config.js';

const GALERIA = 'imaginArtGaleria';
const mio = (uid) => `imaginArt/${uid}`;

const resumen = (t) => ({
  nombre: String(t.nombre || 'Tema').slice(0, 80), etiquetas: (t.etiquetas || []).slice(0, 8).map((e) => String(e).slice(0, 30)),
  variante: t.variante || '', color: t.colores?.primario || '', vista: t.fondo?.vista || '', origen: t.origen || '',
});
const empaquetar = (t) => JSON.stringify({ ...t, fondo: t.fondo ? { ...t.fondo, local: undefined } : null });
const desempaquetar = (d) => { try { return { ...JSON.parse(d.datos), id: d.id, galeria: d.id, autor: d.autor, autorNombre: d.autorNombre, aplicado: d.aplicado || 0, meGusta: d.meGusta || 0, publicado: d.creado }; } catch { return null; } };

/** Sube una foto del móvil a la nube (para compartir el tema): su dirección pública. */
export async function subirFoto(idLocal) {
  const f = await fotoParaSubir(idLocal);
  if (!f?.datos) throw new Error('No se pudo leer la foto');
  const r = await pedir(`${SERVICIO}/imaginart/subir`, { method: 'POST',
    headers: { Authorization: `Bearer ${await nube.token()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ datos: f.datos, tipo: f.tipo || 'image/webp', ancho: f.ancho, alto: f.alto }) });
  const d = (() => { try { return r.json(); } catch { return null; } })();
  if (!r.ok || !d?.ruta) throw new Error(d?.error || `No se pudo subir la foto (${r.status})`);
  return { url: GALERIA_FOTOS + d.ruta, vista: GALERIA_FOTOS + (d.vista || d.ruta), ancho: d.ancho || f.ancho, alto: d.alto || f.alto };
}

/** Comparte un tema en la galería de todos. Si su foto es tuya, la sube primero. Devuelve el tema publicado. */
export async function publicar(tema, { creadoPor = 'persona' } = {}) {
  const yo = nube.yo(); if (!yo) throw new Error('Entra con Google para compartir');
  let t = { ...tema };
  if (t.fondo?.local && !/^https?:/.test(t.fondo.url)) {
    const s = await subirFoto(t.fondo.local);
    t = { ...t, fondo: { ...t.fondo, url: s.url, vista: s.vista, ancho: s.ancho, alto: s.alto, fuente: 'Foto de quien lo creó', local: '' } };
  }
  const id = t.galeria || t.id;
  await nube.poner(`${GALERIA}/${id}`, { ...resumen(t), datos: empaquetar(t), autor: yo.uid, autorNombre: yo.nombre || '', autorFoto: yo.foto || '',
    creadoPor, creado: new Date(t.publicado || Date.now()), aplicado: t.aplicado || 0, meGusta: t.meGusta || 0 });
  return { ...t, galeria: id, autor: yo.uid };
}

/** Los temas de la galería: orden 'aplicado' (los más usados), 'creado' (los nuevos) o 'meGusta'. */
export async function listar({ orden = 'aplicado', limite = 60, creadoPor = '' } = {}) {
  const donde = creadoPor ? [['creadoPor', 'EQUAL', creadoPor]] : [];
  const l = await nube.consulta(GALERIA, { donde, orden: donde.length ? undefined : orden, desc: true, limite });
  const temas = l.map(desempaquetar).filter(Boolean);
  if (donde.length) temas.sort((a, b) => (b[orden] || 0) - (a[orden] || 0));
  return temas;
}
/** Los temas que has compartido tú. */
export async function mios() {
  const yo = nube.yo(); if (!yo) return [];
  return (await nube.consulta(GALERIA, { donde: [['autor', 'EQUAL', yo.uid]], limite: 200 })).map(desempaquetar).filter(Boolean);
}
export const quitarDeGaleria = (id) => nube.borrar(`${GALERIA}/${id}`);
export const contarAplicado = (id) => nube.incrementar(`${GALERIA}/${id}`, { aplicado: 1 }).catch(() => {});
export const contarMeGusta = (id, n = 1) => nube.incrementar(`${GALERIA}/${id}`, { meGusta: n }).catch(() => {});

/**
 * Cómo son los temas que más se aplican en la galería (para que los que crea ImaginArt se parezcan a lo que gusta):
 * { formas, letras, colecciones, variantes, palabras } de más a menos.
 */
export function estilosDe(temas) {
  const contar = (f) => { const m = {}; for (const t of temas) { const k = f(t); if (k) m[k] = (m[k] || 0) + 1 + (t.aplicado || 0) + 2 * (t.meGusta || 0); } return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k]) => k); };
  return { formas: contar((t) => t.iconos?.forma), letras: contar((t) => t.letra?.id), colecciones: contar((t) => t.iconos?.coleccion), variantes: contar((t) => t.variante),
    palabras: contar((t) => (t.busqueda || t.etiquetas?.[0] || '').toLowerCase()).filter(Boolean).slice(0, 10) };
}

// ---------- Copia de seguridad de cada persona ----------
/** Guarda (o actualiza) un tema tuyo en la nube. */
export async function guardarMio(tema) {
  const yo = nube.yo(); if (!yo) return;
  await nube.poner(`${mio(yo.uid)}/temas/${tema.id}`, { ...resumen(tema), datos: empaquetar(tema), creado: new Date(tema.creado || Date.now()), actualizado: new Date() });
}
export async function borrarMio(id) { const yo = nube.yo(); if (yo) await nube.borrar(`${mio(yo.uid)}/temas/${id}`); }
/** Tus temas guardados en la nube. */
export async function misTemas() {
  const yo = nube.yo(); if (!yo) return [];
  return (await nube.lista(`${mio(yo.uid)}/temas`)).map((d) => { try { return { ...JSON.parse(d.datos), id: d.id }; } catch { return null; } }).filter(Boolean);
}
/** Apunta lo que se ha aplicado (para el historial y para volver a ponerlo en otro móvil). */
export async function apuntarAplicado(tema, partes, movil) {
  const yo = nube.yo(); if (!yo) return;
  const id = `${Date.now()}`;
  await nube.poner(`${mio(yo.uid)}/aplicados/${id}`, { ...resumen(tema), datos: empaquetar(tema), partes, movil: movil || '', fecha: new Date() });
}
export async function aplicados() {
  const yo = nube.yo(); if (!yo) return [];
  const l = await nube.consulta('aplicados', { padre: mio(yo.uid), orden: 'fecha', desc: true, limite: 60 });
  return l.map((d) => { try { return { ...JSON.parse(d.datos), aplicadoEn: d.fecha, partes: d.partes, movil: d.movil }; } catch { return null; } }).filter(Boolean);
}
/** Ajustes y lo que has aprendido (gustos): en tu documento. */
export async function guardarAjustes(ajustes, gustos) {
  const yo = nube.yo(); if (!yo) return;
  await nube.guardar(mio(yo.uid), { ajustes: JSON.stringify(ajustes), gustos: JSON.stringify(gustos || {}), copia: new Date() });
}
export async function leerAjustes() {
  const yo = nube.yo(); if (!yo) return null;
  const d = await nube.leer(mio(yo.uid));
  if (!d) return null;
  const p = (x) => { try { return JSON.parse(x || 'null'); } catch { return null; } };
  return { ajustes: p(d.ajustes), gustos: p(d.gustos), copia: d.copia || d.actualizado };
}
