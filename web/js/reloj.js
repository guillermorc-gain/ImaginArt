// El reloj de la pantalla de inicio: cada tema trae el suyo y se puede cambiar por cualquiera de estos. Aquí se dibuja en
// la muestra (medidas en cqw: partes del ancho del móvil); en el móvil lo pinta Reloj.kt con las mismas medidas.
import { lch, hexALch } from './color.js';

export const RELOJES = [['lineas', 'Clásico'], ['fino', 'Fino'], ['grueso', 'Grande'], ['vertical', 'Apilado'], ['contorno', 'Contorno'], ['cursiva', 'Deportivo'], ['tecno', 'Digital'], ['palabras', 'En palabras'], ['pastilla', 'Cápsula'], ['analogico', 'De agujas'], ['ninguno', 'Sin reloj']];
export const COLORES_RELOJ = [['blanco', 'Blanco'], ['prim', 'Color principal'], ['acento', 'Acento']];

/** El color del reloj, siempre claro para que se lea sobre la foto. */
export function colorReloj(cual, c) {
  if (cual !== 'prim' && cual !== 'acento') return '#FFFFFF';
  const [, C, h] = hexALch(cual === 'prim' ? c.primario : c.acento || c.primario);
  return lch(0.86, Math.min(C, 0.13), h);
}
const NUM = ['doce', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once'];
const MIN = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const DECENAS = { 3: 'treinta', 4: 'cuarenta', 5: 'cincuenta' };
/** «Son las|diez y|cuarenta y dos» (en tres renglones). */
export function enPalabras(h, m) {
  const min = m < 30 ? MIN[m] : DECENAS[Math.floor(m / 10)] + (m % 10 ? ` y ${MIN[m % 10]}` : '');
  return [h % 12 === 1 ? 'Es la' : 'Son las', NUM[h % 12] + (m ? ' y' : ''), min || 'en punto'];
}
export const horaCorta = (d = new Date()) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
export const fechaLarga = (d = new Date()) => d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });

/** El reloj de un tema en HTML. adornos: direcciones de sus dibujos (o []). */
export function relojHtml(reloj, { familia = '', colores, adornos = [], fecha = true } = {}) {
  const estilo = reloj?.estilo || 'lineas'; if (estilo === 'ninguno') return '';
  const d = new Date(); const h = d.getHours(); const m = d.getMinutes(); const mm = String(m).padStart(2, '0');
  const fuente = familia ? `font-family:'${familia.replace(/['"<>]/g, '')}',sans-serif;` : '';
  let hora = `<b>${h}:${mm}</b>`;
  if (estilo === 'vertical') hora = `<b>${String(h).padStart(2, '0')}</b><b>${mm}</b>`;
  if (estilo === 'palabras') hora = enPalabras(h, m).map((x) => `<b>${x}</b>`).join('');
  if (estilo === 'analogico') {
    const aguja = (g, l, w) => `<line x1="50" y1="50" x2="${50 + l * Math.sin((g * Math.PI) / 180)}" y2="${50 - l * Math.cos((g * Math.PI) / 180)}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"/>`;
    hora = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="rgba(0,0,0,.28)" stroke="currentColor" stroke-width="2.5"/>${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; const r = i % 3 ? 40 : 37; return `<line x1="${50 + r * Math.sin(a)}" y1="${50 - r * Math.cos(a)}" x2="${50 + 42 * Math.sin(a)}" y2="${50 - 42 * Math.cos(a)}" stroke="currentColor" stroke-width="${i % 3 ? 1.6 : 3}" stroke-linecap="round"/>`; }).join('')}${aguja((h % 12) * 30 + m / 2, 22, 5)}${aguja(m * 6, 33, 3.4)}<circle cx="50" cy="50" r="3.6" fill="currentColor"/></svg>`;
  }
  return `<div class="rj rj-${estilo}" style="${fuente}color:${colorReloj(reloj?.color, colores)};--rj:${colorReloj(reloj?.color, colores)}">${adornos.length && reloj?.adorno ? `<span class="rj-adorno">${adornos.slice(0, 3).map((u) => `<img src="${u}" alt="">`).join('')}</span>` : ''}
    <span class="rj-hora">${hora}</span>${fecha ? `<small>${fechaLarga(d)}</small>` : ''}</div>`;
}
