// Colores: de una imagen a una paleta y de la paleta a las 5 versiones de un tema.
// Todo en OKLab/OKLCH (el espacio de color que se ve «parejo» a la vista): así los tonos claros, oscuros y pastel
// mantienen el mismo color que la foto (el rojo del Ferrari sigue siendo ese rojo en la versión oscura).

const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const fija = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function hexARgb(hex) {
  const h = String(hex || '#000').replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbAHex = ([r, g, b]) => `#${[r, g, b].map((x) => Math.round(fija(x, 0, 255)).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

export function rgbAOklab([r, g, b]) {
  const R = lin(r / 255), G = lin(g / 255), B = lin(b / 255);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function oklabARgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map((c) => gam(c) * 255);
}
const dentroDeRgb = (rgb) => rgb.every((c) => c >= -0.5 && c <= 255.5);
export const aLch = ([L, a, b]) => [L, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
export const deLch = ([L, C, h]) => [L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)];

/** Un color OKLCH en hex; si no cabe en la pantalla, baja la intensidad (sin cambiar el tono) hasta que quepa. */
export function lch(L, C, h) {
  let c = C;
  for (let i = 0; i < 24; i++) {
    const rgb = oklabARgb(deLch([fija(L, 0, 1), c, h]));
    if (dentroDeRgb(rgb)) return rgbAHex(rgb);
    c *= 0.9;
  }
  return rgbAHex(oklabARgb([fija(L, 0, 1), 0, 0]));
}
export const hexALch = (hex) => aLch(rgbAOklab(hexARgb(hex)));

/** Luminancia y contraste de las pautas de accesibilidad (WCAG). */
export function luminancia(hex) {
  const [r, g, b] = hexARgb(hex).map((c) => lin(c / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contraste(a, b) {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
/** El mismo tono, más claro o más oscuro, hasta leerse bien sobre «fondo» (4,5:1 por defecto). */
export function legible(hex, fondo, minimo = 4.5) {
  const [L, C, h] = hexALch(hex);
  const claro = luminancia(fondo) < 0.18;
  let l = L; let c = hex;
  for (let i = 0; i < 40 && contraste(c, fondo) < minimo; i++) { l += claro ? 0.025 : -0.025; c = lch(l, C * (claro ? 0.95 : 1), h); }
  return c;
}

const dist2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
const difTono = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

/**
 * La paleta de una imagen (sus píxeles RGBA, ancho y alto): colores con su peso, ordenados del más importante al menos.
 * Cuenta más lo que tiene color (un coche rojo sobre asfalto gris da rojo) y lo que está hacia el centro de la foto.
 */
export function paleta(datos, ancho, alto, k = 7) {
  const puntos = []; const pesos = [];
  const paso = Math.max(1, Math.floor(Math.sqrt((ancho * alto) / 9000)));
  for (let y = 0; y < alto; y += paso) {
    for (let x = 0; x < ancho; x += paso) {
      const i = (y * ancho + x) * 4;
      if (datos[i + 3] < 128) continue;
      const lab = rgbAOklab([datos[i], datos[i + 1], datos[i + 2]]);
      const C = Math.hypot(lab[1], lab[2]);
      const dx = (x / ancho - 0.5) * 2; const dy = (y / alto - 0.5) * 2;
      const centro = 1.25 - 0.55 * Math.min(1, Math.hypot(dx, dy * 0.8));
      puntos.push(lab); pesos.push((0.35 + C * 9) * centro);
    }
  }
  if (!puntos.length) return [{ hex: '#7C5CFF', peso: 1, L: 0.6, C: 0.2, h: 290 }];
  // k-means++ (con semillas fijas: la misma foto da siempre los mismos colores)
  let semilla = 7;
  const azar = () => { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
  const centros = [puntos[pesos.indexOf(Math.max(...pesos))]];
  while (centros.length < Math.min(k, puntos.length)) {
    const d = puntos.map((p, i) => Math.min(...centros.map((c) => dist2(p, c))) * pesos[i]);
    const total = d.reduce((a, b) => a + b, 0);
    if (!total) break;
    let r = azar() * total; let j = 0;
    while (r > d[j] && j < d.length - 1) { r -= d[j]; j++; }
    centros.push(puntos[j]);
  }
  const grupo = new Array(puntos.length).fill(0);
  for (let vuelta = 0; vuelta < 12; vuelta++) {
    for (let i = 0; i < puntos.length; i++) {
      let mejor = 0; let md = Infinity;
      for (let c = 0; c < centros.length; c++) { const d = dist2(puntos[i], centros[c]); if (d < md) { md = d; mejor = c; } }
      grupo[i] = mejor;
    }
    const suma = centros.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < puntos.length; i++) { const s = suma[grupo[i]]; const w = pesos[i]; s[0] += puntos[i][0] * w; s[1] += puntos[i][1] * w; s[2] += puntos[i][2] * w; s[3] += w; }
    suma.forEach((s, c) => { if (s[3]) centros[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  const pesoDe = centros.map(() => 0); const cuenta = centros.map(() => 0);
  grupo.forEach((g, i) => { pesoDe[g] += pesos[i]; cuenta[g]++; });
  const total = pesoDe.reduce((a, b) => a + b, 0) || 1;
  return centros.map((c, i) => { const [L, C, h] = aLch(c); return { hex: rgbAHex(oklabARgb(c)), peso: pesoDe[i] / total, area: cuenta[i] / puntos.length, L, C, h }; })
    .filter((c) => c.peso > 0.01).sort((a, b) => b.peso - a.peso);
}

/**
 * Qué trozo de una foto apaisada se ve en un móvil: la franja (prop = ancho / alto de la pantalla) con más color y más
 * detalle, sin alejarse del centro si da igual. Devuelve de 0 (izquierda) a 1 (derecha); 0,5 es el centro.
 */
export function franja(d, ancho, alto, prop = 0.46) {
  const w = Math.round(alto * prop); if (ancho <= w * 1.1) return 0.5;
  // Lo que destaca es lo que no es del color del resto (un gato negro en la hierba) y, algo menos, lo que tiene detalle
  const col = new Float32Array(ancho); const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; } for (let k = 0; k < 3; k++) m[k] /= d.length / 4;
  for (let y = 0; y < alto - 1; y++) for (let x = 0; x < ancho - 1; x++) {
    const i = (y * ancho + x) * 4; const j = i + ancho * 4;
    const borde = Math.abs(d[i] - d[i + 4]) + Math.abs(d[i + 1] - d[i + 5]) + Math.abs(d[i + 2] - d[i + 6]) + Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]);
    col[x] += Math.min(120, borde) * 0.4 + Math.hypot(d[i] - m[0], d[i + 1] - m[1], d[i + 2] - m[2]) + (Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2])) * 0.25;
  }
  let suma = 0; for (let x = 0; x < w; x++) suma += col[x];
  const hueco = ancho - w; let mejor = -1; let en = hueco / 2;
  for (let x = 0; x <= hueco; x++) {
    const v = suma * (1 - 0.28 * Math.abs((x / hueco) * 2 - 1)); if (v > mejor) { mejor = v; en = x; }
    suma += (col[x + w] || 0) - col[x];
  }
  return Math.round((en / hueco) * 100) / 100;
}

/** El encuadre de una foto para el móvil (de su miniatura): { x, y } y si esa parte es lisa (no se ve nada: no vale de fondo). */
export async function encuadre(dataUrl) {
  const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = dataUrl; });
  const c = document.createElement('canvas'); c.height = 90; c.width = Math.max(1, Math.round((90 * img.naturalWidth) / img.naturalHeight));
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  const { width: w, height: h } = c; const d = g.getImageData(0, 0, w, h).data; const x = franja(d, w, h);
  const an = Math.min(w, Math.round(h * 0.46)); const x0 = Math.round((w - an) * x); let cambian = 0; let n = 0;
  for (let y = 0; y < h - 1; y++) for (let a = x0; a < x0 + an - 1; a++) { const i = (y * w + a) * 4; const j = i + w * 4; n++; if (Math.abs(d[i] - d[i + 4]) + Math.abs(d[i + 1] - d[i + 5]) + Math.abs(d[i + 2] - d[i + 6]) + Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i + 2] - d[j + 2]) > 14) cambian++; }
  return { foco: { x, y: 0.5 }, lisa: cambian / (n || 1) < 0.03 };
}

/** La paleta de una imagen data: (miniatura). */
export async function paletaDeImagen(dataUrl) {
  const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo leer la imagen')); i.src = dataUrl; });
  const c = document.createElement('canvas');
  const k = Math.min(1, 160 / Math.max(img.naturalWidth, img.naturalHeight));
  c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, c.width, c.height);
  const p = paleta(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  // Lo claro u oscura que es la foto en general (para la versión «fiel»)
  const media = p.reduce((s, q) => s + q.L * q.area, 0) / (p.reduce((s, q) => s + q.area, 0) || 1);
  // Cuánto detalle tiene (0 a 1): un dibujo de colores planos da casi 0, una foto más de 0,5
  const d = x.getImageData(0, 0, c.width, c.height).data; let cambian = 0; let n = 0;
  for (let i = 0; i + 7 < d.length; i += 4) { n++; if (Math.abs(d[i] - d[i + 4]) + Math.abs(d[i + 1] - d[i + 5]) + Math.abs(d[i + 2] - d[i + 6]) > 3) cambian++; }
  return { colores: p, luz: media, detalle: cambian / (n || 1), foco: { x: franja(d, c.width, c.height), y: 0.5 }, ancho: img.naturalWidth, alto: img.naturalHeight };
}

/** Los dos colores con más fuerza y tonos distintos (el principal y su pareja). */
function protagonistas(p) {
  const vivos = p.filter((c) => c.C > 0.045);
  const base = (vivos.length ? vivos : p).slice().sort((a, b) => b.peso * (0.4 + b.C * 6) - a.peso * (0.4 + a.C * 6));
  const prim = base[0] || { L: 0.6, C: 0.15, h: 280 };
  const seg = base.find((c) => difTono(c.h, prim.h) > 35) || { ...prim, h: (prim.h + 40) % 360 };
  return [prim, seg];
}

export const VARIANTES = [
  ['fiel', 'Fiel a la foto', 'Los colores tal cual salen en la imagen'],
  ['vivo', 'Vivo', 'Más intenso, con un acento que contrasta'],
  ['noche', 'Noche', 'Oscuro de verdad (AMOLED): gasta menos batería'],
  ['pastel', 'Pastel', 'Claro y suave, para el día'],
  ['duotono', 'Duotono', 'La foto a dos tintas, minimalista'],
];

/**
 * Las 5 versiones de los colores de un tema a partir de la paleta de su imagen. Cada una: { variante, nombre, colores,
 * filtro (lo que se le hace al fondo de pantalla) }.
 */
export function cincoVersiones({ colores: p, luz = 0.5 }) {
  const [a, b] = protagonistas(p);
  const C = Math.max(0.09, Math.min(a.C, 0.26));
  const comp = (a.h + 180) % 360;
  const hecho = (variante, modo, primario, secundario, acento, fondo, superficie, filtro) => {
    const texto = modo === 'oscuro' ? lch(0.96, 0.012, a.h) : lch(0.2, 0.025, a.h);
    const c = { modo, primario, secundario, acento, fondo, superficie, texto, textoSuave: lch(modo === 'oscuro' ? 0.78 : 0.42, 0.02, a.h) };
    c.primario = legible(c.primario, fondo, 3); c.acento = legible(c.acento, fondo, 3);
    c.sobrePrimario = contraste('#FFFFFF', c.primario) >= contraste('#111111', c.primario) ? '#FFFFFF' : '#111111';
    const [, nombre, descripcion] = VARIANTES.find((v) => v[0] === variante);
    return { variante, nombre, descripcion, colores: c, filtro };
  };
  const oscura = luz < 0.55;
  // Los fondos oscuros amarillos y verdosos se ven marrones y sucios: casi sin color
  const cf = a.h > 45 && a.h < 150 ? 0.3 : 1;
  return [
    hecho('fiel', oscura ? 'oscuro' : 'claro', lch(fija(a.L, 0.45, 0.72), C, a.h), lch(fija(b.L, 0.45, 0.75), Math.max(0.06, b.C), b.h), lch(0.7, C, b.h),
      oscura ? lch(0.17, 0.03 * cf, a.h) : lch(0.97, 0.012, a.h), oscura ? lch(0.23, 0.04 * cf, a.h) : lch(0.93, 0.025, a.h), null),
    hecho('vivo', 'oscuro', lch(0.66, Math.min(0.3, C * 1.35), a.h), lch(0.7, Math.min(0.26, C * 1.2), b.h), lch(0.78, 0.2, comp),
      lch(0.15, 0.05 * cf, a.h), lch(0.22, 0.07 * cf, a.h), { saturacion: 1.28, contraste: 1.08 }),
    hecho('noche', 'oscuro', lch(0.76, C * 0.85, a.h), lch(0.7, 0.08, b.h), lch(0.82, 0.12, a.h), '#000000', lch(0.13, 0.02, a.h),
      { saturacion: 0.9, oscurecer: 0.38 }),
    hecho('pastel', 'claro', lch(0.66, C * 0.62, a.h), lch(0.74, 0.07, b.h), lch(0.7, 0.1, comp), lch(0.975, 0.015, a.h), lch(0.94, 0.03, a.h),
      { saturacion: 0.72, brillo: 1.1, contraste: 0.92 }),
    hecho('duotono', 'oscuro', lch(0.75, C * 0.9, a.h), lch(0.6, 0.1, (a.h + 25) % 360), lch(0.85, 0.08, a.h), lch(0.12, 0.04 * cf, a.h), lch(0.19, 0.05 * cf, a.h),
      { duotono: [lch(0.16, 0.06, a.h), lch(0.86, Math.min(0.2, C), a.h)] }),
  ];
}

// Combinaciones del círculo de color a partir del color principal: cuánto se gira para el secundario y el acento
const COMBINACIONES = [['analogo', 'Vecinos', 30, -30], ['complementario', 'Opuestos', 180, 150], ['triada', 'Tríada', 120, 240], ['tetrada', 'Cuatro tonos', 90, 180], ['mono', 'Un solo color', 0, 0], ['partido', 'Opuesto partido', 150, 210]];
/** Un juego de colores entero (con sus textos legibles) de tres colores, un fondo y el modo. */
export function juego({ primario, secundario, acento, fondo, superficie }) {
  const modo = luminancia(fondo) < 0.18 ? 'oscuro' : 'claro'; const h = hexALch(primario)[2]; const p = legible(primario, fondo, 3);
  return { modo, primario: p, secundario, acento: legible(acento, fondo, 3), fondo, superficie, texto: modo === 'oscuro' ? lch(0.96, 0.012, h) : lch(0.2, 0.025, h),
    textoSuave: lch(modo === 'oscuro' ? 0.78 : 0.42, 0.02, h), sobrePrimario: contraste('#FFFFFF', p) >= contraste('#111111', p) ? '#FFFFFF' : '#111111' };
}
/** Los juegos que salen de un color: cada combinación en oscuro y en claro. */
export function combinaciones(hex) {
  const [L, C, h] = hexALch(hex); const c = Math.min(0.24, Math.max(0.1, C));
  return COMBINACIONES.flatMap(([id, nombre, a, b]) => [true, false].map((oscuro) => { const l = oscuro ? fija(L, 0.62, 0.8) : fija(L, 0.45, 0.62); const mono = id === 'mono';
    return { id: `${id}-${oscuro ? 'o' : 'c'}`, nombre: `${nombre}${oscuro ? '' : ' claro'}`, colores: juego({ primario: lch(l, c, h), secundario: lch(mono ? l - 0.16 : l, mono ? c * 0.7 : c * 0.9, h + a), acento: lch(mono ? l + 0.12 : l + 0.06, mono ? c * 0.6 : c, h + b + 360),
      fondo: oscuro ? lch(0.16, 0.03, h) : lch(0.975, 0.012, h), superficie: oscuro ? lch(0.23, 0.045, h) : lch(0.935, 0.03, h) }) }; }));
}
// Paletas hechas, por grupos: nombre|principal|secundario|acento|fondo|tarjetas
const HECHAS = {
  Fiesta: ['Navidad clásica|E5383B|2D9D5C|F4C95D|10201A|1C3329', 'Navidad dorada|D4AF37|B3202A|F7E7B4|1B0C0E|34161A', 'Nieve y acebo|C1121F|2A7F62|D4A017|F7F9F8|E6EEEA', 'Halloween|FF7A1A|8E44EC|B7F04A|130C1C|251733', 'San Valentín|FF4D7E|C2185B|FFB3C7|2A0C17|451628', 'Pascua|8E7CE0|5BB98C|F2A65A|FBF8FF|EEE8FB', 'Año Nuevo|F2C14E|7A86FF|FFFFFF|0A0C1C|171B36', 'Carnaval|FF3CAC|2BD2FF|FFE14D|1C0F3A|301C5E'],
  Naturaleza: ['Océano|2EC4D6|2A6FDB|9BF6E4|06202E|0D3347', 'Bosque|5DB075|A3B18A|E9C46A|101C14|1D3024', 'Atardecer|FF7B54|D6336C|FFD56B|261127|3F1D3E', 'Aurora|4DE6B0|7C5CFF|67E8F9|081523|11283D', 'Desierto|D98E4A|A44A3F|F2D0A4|231712|3A271F', 'Lavanda|9D7BE0|C77DBA|7FB7E6|FAF7FF|ECE4FA', 'Otoño|E07A2F|9C2F2F|F2C14E|1F130D|362219', 'Cerezo|EE7FA8|A4597F|8CC084|FFF7FA|FCE6EE', 'Lluvia|7FA6C9|5B7086|C9DCEB|141B22|222D38', 'Tierra|A5673F|6B7F4E|D9A441|FAF5EE|EFE4D5'],
  Neón: ['Cyberpunk|FF2E9A|00E5FF|F9F871|0B0716|1B1033', 'Matrix|39FF88|0FBF61|C6FFDD|020A05|0A1E12', 'Synthwave|FF6AD5|8C5BFF|FFB86B|160A2E|291552', 'Lima eléctrica|C6FF3D|3DDCFF|FF5FA2|0C100A|1B2416', 'Láser rojo|FF3B5C|FF9F1C|FFE66D|10060A|250E16', 'Azul eléctrico|3D7BFF|00D4FF|B28DFF|050A1C|0E1838'],
  Suaves: ['Algodón de azúcar|E58FB8|8FB8E5|F2C078|FFF8FC|F9E9F3', 'Menta|4DB6A0|7CC6A4|F2A48C|F4FBF9|DFF2EC', 'Melocotón|EF8E6D|E8B25C|8DB8A8|FFF8F3|FCE9DE', 'Vainilla|C99A3C|A67C52|7FA99B|FFFCF3|F6EDD6', 'Cielo|5B9BE0|7FC8E8|F0A3B5|F5FAFF|E0EDFB', 'Lila gris|8F84B0|B093A8|86AFA8|F8F7FB|E9E6F0'],
  Elegantes: ['Negro y oro|D4AF37|8C7326|F5E6B3|000000|141109', 'Blanco y negro|FFFFFF|9A9A9A|D6D6D6|000000|1A1A1A', 'Tinta sobre papel|1F1F1F|6B6B6B|B23A2E|FAFAF7|ECEBE5', 'Vino|B23A5B|7A2E45|E0B589|1A0A10|30141E', 'Esmeralda|2FA97C|C9A84C|A8E6CF|07160F|10291D', 'Zafiro|4A7BD8|8FA8D8|E0C179|0A1020|162038', 'Cobre|C77B4A|8A5A44|E8C2A0|15100E|291F1B', 'Grafito|8FA3B0|5F6F7A|E2B45C|14171A|23282D'],
};
export const PALETAS = Object.entries(HECHAS).map(([grupo, l]) => [grupo, l.map((x) => { const [nombre, ...c] = x.split('|'); const [primario, secundario, acento, fondo, superficie] = c.map((y) => `#${y}`); return { id: nombre, nombre, colores: juego({ primario, secundario, acento, fondo, superficie }) }; })]);

/** Un color base (un tono) a un tema de colores, para crear desde cero. */
export function desdeColor(hex, modo = 'oscuro') {
  const [L, C, h] = hexALch(hex);
  return cincoVersiones({ colores: [{ L, C: Math.max(C, 0.1), h, peso: 1, area: 1, hex }, { L: 0.6, C: 0.1, h: (h + 50) % 360, peso: 0.4, area: 0.4 }], luz: modo === 'oscuro' ? 0.3 : 0.8 });
}

/** El filtro del fondo como CSS (para la vista previa; el móvil hace lo mismo al ponerlo). */
export function filtroCss(f) {
  if (!f) return '';
  const p = [];
  if (f.duotono) p.push('grayscale(1)', 'contrast(1.05)');
  if (f.saturacion) p.push(`saturate(${f.saturacion})`);
  if (f.contraste) p.push(`contrast(${f.contraste})`);
  if (f.brillo) p.push(`brightness(${f.brillo})`);
  if (f.oscurecer) p.push(`brightness(${1 - f.oscurecer})`);
  return p.join(' ');
}
