// Buscar en cualquier idioma: lo que escribes («águila real», «Weihnachten», «桜») se busca en Wikidata, que da su
// nombre en 16 idiomas y la foto «oficial» de esa cosa (la de su artículo de la Wikipedia). Así las páginas en inglés
// (casi todas) encuentran lo mismo que si lo hubieras escrito en inglés. Se recuerda en este dispositivo.

import { pedirJson } from './nativo.js';

export const IDIOMAS = ['es', 'en', 'fr', 'de', 'it', 'pt', 'ca', 'nl', 'pl', 'ru', 'ja', 'zh', 'ko', 'ar', 'hi', 'tr'];
const CLAVE = 'imaginart-traducciones';
let cache = null;
const leer = () => { if (!cache) { try { cache = JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch { cache = {}; } } return cache; };
const guardar = () => { try { const e = Object.entries(cache); localStorage.setItem(CLAVE, JSON.stringify(Object.fromEntries(e.slice(-300)))); } catch { /* sin sitio */ } };

// Palabras que se buscan mucho y no son «cosas» de Wikidata (o que dan otra cosa): directas
const DIRECTAS = {
  navidad: 'christmas', 'san valentin': 'valentine love hearts', 'san valentín': 'valentine love hearts', halloween: 'halloween', otoño: 'autumn', otono: 'autumn',
  invierno: 'winter snow', verano: 'summer beach', primavera: 'spring flowers', playa: 'beach', montaña: 'mountain', montana: 'mountain', nieve: 'snow', lluvia: 'rain',
  atardecer: 'sunset', amanecer: 'sunrise', noche: 'night sky', ciudad: 'city skyline', bosque: 'forest', mar: 'sea ocean', flores: 'flowers', gatos: 'cats', perros: 'dogs',
  coches: 'sports cars', 'año nuevo': 'new year fireworks', 'ano nuevo': 'new year fireworks', pascua: 'easter', carnaval: 'carnival', 'dia de muertos': 'day of the dead',
  'día de muertos': 'day of the dead', minimalista: 'minimalist', abstracto: 'abstract', neon: 'neon', neón: 'neon', espacio: 'space galaxy', futbol: 'football', fútbol: 'football',
};

/**
 * { local (como lo escribiste), ingles, todos: [en cada idioma], entidad (Q…), descripcion, imagen (la foto oficial,
 * como las de fuentes.js) }. Sin conexión o si no existe en Wikidata, se queda con lo que escribiste.
 */
export async function traducir(texto, idioma = 'es') {
  const t = String(texto || '').trim();
  if (!t) return { local: '', ingles: '', todos: [] };
  const k = `${idioma}:${t.toLowerCase()}`;
  const c = leer();
  if (c[k]) return c[k];
  const directa = DIRECTAS[t.toLowerCase()];
  if (directa) { c[k] = { local: t, ingles: directa, todos: [t, directa] }; guardar(); return c[k]; }
  let res = { local: t, ingles: t, todos: [t] };
  try {
    const s = await pedirJson(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&type=item&limit=1&language=${idioma}&uselang=${idioma}&search=${encodeURIComponent(t)}`);
    const id = s.search?.[0]?.id;
    if (id) {
      const e = (await pedirJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&origin=*&ids=${id}&props=labels|claims|descriptions&languages=${IDIOMAS.join('|')}`)).entities?.[id];
      const etiquetas = Object.fromEntries(Object.entries(e?.labels || {}).map(([l, v]) => [l, v.value]));
      const ingles = etiquetas.en || t;
      res = { local: t, ingles, todos: [...new Set([t, ...Object.values(etiquetas)])], entidad: id, descripcion: e?.descriptions?.[idioma]?.value || e?.descriptions?.en?.value || '', etiquetas };
      const archivo = e?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
      if (archivo) {
        const d = await pedirJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&titles=${encodeURIComponent(`File:${archivo}`)}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=640&iiextmetadatafilter=Artist|LicenseShortName`);
        const p = Object.values(d.query?.pages || {})[0]; const i = p?.imageinfo?.[0];
        if (i && i.width >= 1000) {
          res.imagen = { id: `cm-${p.pageid}`, url: i.url, vista: i.thumburl, ancho: i.width, alto: i.height, titulo: ingles, autor: String(i.extmetadata?.Artist?.value || '').replace(/<[^>]+>/g, '').slice(0, 80),
            licencia: i.extmetadata?.LicenseShortName?.value || 'Libre', enlace: i.descriptionurl, fuente: 'Wikidata · Commons', destacada: true, tam: 'commons' };
        }
      }
    }
  } catch { /* sin conexión: lo escrito */ }
  c[k] = res; guardar();
  return res;
}
