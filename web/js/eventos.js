// Eventos de todo el mundo y temas de inspiración. Con ellos ImaginArt crea temas sola (los de los próximos eventos
// salen antes de que lleguen) y sugiere qué buscar. Cada uno: qué buscar (en inglés, para todas las páginas), su color,
// la letra y los iconos que le van, y un sonido.

const D = 86_400_000;
const dia = (a, m, d) => new Date(a, m - 1, d);
/** Domingo de Pascua (cálculo gregoriano). */
function pascua(a) {
  const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3);
  const i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451);
  const mes = Math.floor((i + m - 7 * n + 114) / 31), di = ((i + m - 7 * n + 114) % 31) + 1;
  return dia(a, mes, di);
}
const enesimo = (a, m, diaSemana, n) => { const p = dia(a, m, 1); const d = 1 + ((diaSemana - p.getDay() + 7) % 7) + (n - 1) * 7; return dia(a, m, d); };
const ultimo = (a, m, diaSemana) => { const u = dia(a, m + 1, 0); return dia(a, m, u.getDate() - ((u.getDay() - diaSemana + 7) % 7)); };
// Los que siguen a la luna: sus fechas de los próximos años
const TABLA = {
  'ano-nuevo-chino': { 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23] },
  ramadan: { 2026: [2, 18], 2027: [2, 8], 2028: [1, 28], 2029: [1, 16], 2030: [1, 6], 2031: [12, 15] },
  eid: { 2026: [3, 20], 2027: [3, 10], 2028: [2, 27], 2029: [2, 14], 2030: [2, 4], 2031: [1, 24] },
  diwali: { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14] },
  holi: { 2026: [3, 4], 2027: [3, 22], 2028: [3, 11], 2029: [3, 1], 2030: [3, 20], 2031: [3, 9] },
  hanukkah: { 2026: [12, 4], 2027: [12, 24], 2028: [12, 12], 2029: [12, 1], 2030: [12, 20], 2031: [12, 9] },
};
const deTabla = (id) => (a) => { const f = TABLA[id][a]; return f ? dia(a, f[0], f[1]) : null; };

// [id, nombre, emoji, fecha(año) → Date, duración en días, busca (inglés), color, letra (Fontsource), iconos, sonido, dónde]
export const EVENTOS = [
  ['ano-nuevo', 'Año Nuevo', '🎆', (a) => dia(a, 1, 1), 2, 'new year fireworks night', '#FFD54F', 'monoton', 'ph', 'fireworks celebration', 'Todo el mundo'],
  ['reyes', 'Reyes Magos', '👑', (a) => dia(a, 1, 6), 1, 'three kings epiphany gold star', '#C9A227', 'cinzel-decorative', 'ph', 'bells chime', 'España y Latinoamérica'],
  ['ano-nuevo-chino', 'Año Nuevo chino', '🧧', deTabla('ano-nuevo-chino'), 3, 'chinese new year red lanterns', '#D32F2F', 'ma-shan-zheng', 'solar', 'gong', 'China y Asia'],
  ['san-valentin', 'San Valentín', '💘', (a) => dia(a, 2, 14), 1, 'valentine love hearts roses', '#E91E63', 'great-vibes', 'ph', 'harp romantic', 'Todo el mundo'],
  ['carnaval', 'Carnaval', '🎭', (a) => new Date(pascua(a).getTime() - 47 * D), 5, 'carnival masks colorful', '#8E24AA', 'bungee', 'tabler', 'samba drums', 'Brasil, Canarias, Venecia…'],
  ['ramadan', 'Ramadán', '🌙', deTabla('ramadan'), 30, 'ramadan lantern crescent moon', '#1B5E20', 'amiri', 'solar', 'oud', 'Países musulmanes'],
  ['eid', 'Eid al-Fitr', '🕌', deTabla('eid'), 3, 'eid mubarak mosque lights', '#00897B', 'amiri', 'solar', 'celebration', 'Países musulmanes'],
  ['holi', 'Holi', '🎨', deTabla('holi'), 2, 'holi festival colors powder', '#FF4081', 'baloo-2', 'ph', 'festival', 'India'],
  ['san-patricio', 'San Patricio', '☘️', (a) => dia(a, 3, 17), 1, 'saint patrick shamrock green ireland', '#2E7D32', 'uncial-antiqua', 'ph', 'irish flute', 'Irlanda'],
  ['fallas', 'Fallas', '🔥', (a) => dia(a, 3, 15), 5, 'fallas valencia fireworks', '#FF6D00', 'bungee', 'tabler', 'firecrackers', 'Valencia'],
  ['primavera', 'Primavera', '🌸', (a) => dia(a, 3, 20), 30, 'spring flowers blossom', '#F48FB1', 'quicksand', 'ph', 'birds singing', 'Hemisferio norte'],
  ['hanami', 'Hanami (cerezos)', '🌸', (a) => dia(a, 3, 28), 14, 'cherry blossom sakura japan', '#F8BBD0', 'zen-maru-gothic', 'ph', 'koto', 'Japón'],
  ['semana-santa', 'Semana Santa', '✝️', (a) => new Date(pascua(a).getTime() - 7 * D), 8, 'holy week procession candles', '#6A1B9A', 'cinzel', 'tabler', 'church bells', 'España y Latinoamérica'],
  ['pascua', 'Pascua', '🐣', pascua, 2, 'easter eggs pastel spring', '#AED581', 'fredoka', 'ph', 'birds', 'Todo el mundo'],
  ['sant-jordi', 'Sant Jordi', '🌹', (a) => dia(a, 4, 23), 1, 'red rose book', '#C62828', 'playfair-display', 'ph', 'page turn', 'Cataluña'],
  ['feria-abril', 'Feria de Abril', '💃', (a) => new Date(pascua(a).getTime() + 14 * D), 7, 'seville fair flamenco', '#D81B60', 'dancing-script', 'ph', 'flamenco guitar', 'Sevilla'],
  ['dia-madre', 'Día de la Madre', '💐', (a) => enesimo(a, 5, 0, 1), 1, 'mother day flowers bouquet', '#EC407A', 'parisienne', 'ph', 'music box', 'España (1.er domingo de mayo)'],
  ['star-wars', 'Día de Star Wars', '⚔️', (a) => dia(a, 5, 4), 1, 'galaxy space stars nebula', '#212121', 'orbitron', 'tabler', 'laser sci-fi', 'Todo el mundo'],
  ['orgullo', 'Orgullo', '🏳️‍🌈', (a) => dia(a, 6, 28), 7, 'rainbow pride colors', '#7E57C2', 'rubik', 'ph', 'party', 'Todo el mundo'],
  ['san-juan', 'San Juan', '🔥', (a) => dia(a, 6, 23), 2, 'bonfire beach night summer', '#FF7043', 'pacifico', 'ph', 'fire crackling', 'España'],
  ['verano', 'Verano', '🏖️', (a) => dia(a, 6, 21), 60, 'summer beach tropical turquoise', '#00BCD4', 'pacifico', 'ph', 'ocean waves', 'Hemisferio norte'],
  ['dia-padre', 'Día del Padre', '👔', (a) => dia(a, 3, 19), 1, 'father day', '#1565C0', 'oswald', 'tabler', 'whistle', 'España (19 de marzo)'],
  ['oktoberfest', 'Oktoberfest', '🍺', (a) => { const s = dia(a, 10, 3); return new Date(s.getTime() - 16 * D); }, 16, 'oktoberfest bavaria beer pretzel', '#1976D2', 'unifrakturmaguntia', 'tabler', 'accordion', 'Alemania'],
  ['otono', 'Otoño', '🍂', (a) => dia(a, 9, 22), 60, 'autumn leaves forest golden', '#E65100', 'lora', 'ph', 'rain', 'Hemisferio norte'],
  ['hispanidad', 'Día de la Hispanidad', '🇪🇸', (a) => dia(a, 10, 12), 1, 'spain flag', '#C62828', 'cinzel', 'tabler', 'trumpet', 'España'],
  ['diwali', 'Diwali', '🪔', deTabla('diwali'), 5, 'diwali lamps lights festival', '#FFA000', 'yatra-one', 'solar', 'sitar', 'India'],
  ['halloween', 'Halloween', '🎃', (a) => dia(a, 10, 31), 3, 'halloween pumpkin spooky night', '#FF6F00', 'creepster', 'ph', 'spooky witch laugh', 'Todo el mundo'],
  ['dia-muertos', 'Día de Muertos', '💀', (a) => dia(a, 11, 1), 2, 'day of the dead catrina marigold', '#F57C00', 'special-elite', 'tabler', 'mariachi', 'México'],
  ['black-friday', 'Black Friday', '🛍️', (a) => new Date(enesimo(a, 11, 4, 4).getTime() + D), 4, 'black gold luxury', '#FFC107', 'bebas-neue', 'tabler', 'cash register', 'Todo el mundo'],
  ['accion-gracias', 'Acción de Gracias', '🦃', (a) => enesimo(a, 11, 4, 4), 1, 'thanksgiving autumn harvest', '#8D6E63', 'merriweather', 'ph', 'harvest', 'EE. UU. y Canadá'],
  ['hanukkah', 'Janucá', '🕎', deTabla('hanukkah'), 8, 'hanukkah menorah candles', '#1E88E5', 'frank-ruhl-libre', 'solar', 'bells', 'Comunidades judías'],
  ['invierno', 'Invierno', '❄️', (a) => dia(a, 12, 21), 80, 'winter snow landscape frozen', '#4FC3F7', 'raleway', 'ph', 'wind snow', 'Hemisferio norte'],
  ['navidad', 'Navidad', '🎄', (a) => dia(a, 12, 25), 13, 'christmas tree lights snow', '#C62828', 'mountains-of-christmas', 'ph', 'christmas bells jingle', 'Todo el mundo'],
  ['nochevieja', 'Nochevieja', '🥂', (a) => dia(a, 12, 31), 1, 'champagne gold glitter party', '#FFD700', 'monoton', 'ph', 'clock bells', 'Todo el mundo'],
].map(([id, nombre, emoji, fecha, dur, busca, color, letra, iconos, sonido, donde]) => ({ id, nombre, emoji, fecha, dur, busca, color, letra, iconos, sonido, donde }));

/** Cuándo es la próxima vez (o si está pasando ahora): { inicio, fin, dentro (días hasta que empiece; 0 si ya), ahora }. */
export function cuando(ev, hoy = new Date()) {
  const h = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  for (const a of [h.getFullYear() - 1, h.getFullYear(), h.getFullYear() + 1]) {
    const i = ev.fecha(a); if (!i) continue;
    const f = new Date(i.getTime() + (ev.dur - 1) * D);
    if (f >= h) return { inicio: i, fin: f, dentro: Math.max(0, Math.round((i - h) / D)), ahora: i <= h };
  }
  return null;
}
/** Los eventos de los próximos días (y los que están pasando ahora), los más cercanos primero. */
export function proximos(dias = 45, hoy = new Date()) {
  return EVENTOS.map((e) => ({ ...e, ...cuando(e, hoy) })).filter((e) => e.inicio && e.dentro <= dias).sort((a, b) => a.dentro - b.dentro);
}

// Temas para inspirarse (lo que más se busca). [id, nombre, emoji, ideas (lo que se busca), color, letra, iconos]
export const INSPIRACION = [
  ['coches', 'Coches', '🏎️', ['Ferrari 812 Superfast', 'Lamborghini Revuelto', 'Porsche 911 GT3', 'Bugatti Chiron', 'Ford Mustang', 'McLaren 750S', 'Aston Martin DB12', 'Tesla Model S', 'Mercedes AMG GT', 'BMW M4'], '#D50000', 'orbitron', 'tabler'],
  ['animales', 'Animales', '🦅', ['águila real', 'león', 'lobo', 'tigre de Bengala', 'búho real', 'zorro rojo', 'orca', 'caballo salvaje', 'pantera', 'colibrí'], '#8D6E63', 'merriweather', 'ph'],
  ['naturaleza', 'Naturaleza', '🏔️', ['aurora boreal', 'Dolomitas', 'cascada', 'bosque de niebla', 'Islandia', 'lavanda Provenza', 'desierto del Sáhara', 'fiordos de Noruega', 'arrecife de coral', 'volcán'], '#2E7D32', 'nunito', 'ph'],
  ['espacio', 'Espacio', '🪐', ['nebulosa', 'Saturno', 'galaxia Andrómeda', 'Tierra desde el espacio', 'Marte', 'telescopio James Webb', 'luna llena', 'agujero negro', 'Vía Láctea', 'eclipse solar'], '#311B92', 'exo-2', 'tabler'],
  ['ciudades', 'Ciudades', '🌃', ['Tokio de noche', 'Nueva York skyline', 'París torre Eiffel', 'Dubái', 'Venecia', 'Barcelona Sagrada Familia', 'Hong Kong', 'Londres', 'Santorini', 'Kioto'], '#1A237E', 'montserrat', 'tabler'],
  ['arte', 'Arte', '🖼️', ['Van Gogh noche estrellada', 'Monet nenúfares', 'Klimt', 'Hokusai la gran ola', 'Sorolla', 'Vermeer', 'Turner', 'Kandinsky', 'Mucha art nouveau', 'Caspar David Friedrich'], '#5D4037', 'playfair-display', 'ph'],
  ['deporte', 'Deporte', '⚽', ['fútbol estadio', 'Fórmula 1', 'MotoGP', 'baloncesto', 'surf', 'esquí', 'tenis', 'ciclismo', 'escalada', 'boxeo'], '#00C853', 'bebas-neue', 'tabler'],
  ['estilos', 'Estilos', '✨', ['cyberpunk neón', 'synthwave retro', 'minimalista', 'acuarela', 'vaporwave', 'art déco dorado', 'mármol', 'origami', 'pixel art', 'degradado abstracto'], '#FF00E5', 'rajdhani', 'ph'],
  ['comida', 'Comida', '🍣', ['sushi', 'café latte art', 'frutas tropicales', 'pizza napolitana', 'macarons', 'tapas', 'helado', 'chocolate', 'té matcha', 'cócteles'], '#FF8F00', 'fredoka', 'ph'],
  ['musica', 'Música', '🎸', ['guitarra eléctrica', 'piano de cola', 'vinilo', 'concierto rock', 'jazz', 'DJ', 'violín', 'batería', 'orquesta', 'festival'], '#6200EA', 'righteous', 'tabler'],
].map(([id, nombre, emoji, ideas, color, letra, iconos]) => ({ id, nombre, emoji, ideas, color, letra, iconos }));

// La letra que le va a un tema según lo que se busca (cuando no viene de un evento): palabras → letra de Fontsource
const LETRAS_POR_PALABRA = [
  [/ferrari|lambo|porsche|bugatti|mclaren|coche|car|f1|f[óo]rmula|motor|racing|tesla|bmw|amg|mustang/i, 'orbitron'],
  [/cyber|neon|ne[óo]n|futur|sci-?fi|tech|robot/i, 'rajdhani'],
  [/espacio|space|galax|nebul|planet|cosmo|estrell|astron/i, 'exo-2'],
  [/navidad|christmas|xmas|papa noel|santa/i, 'mountains-of-christmas'],
  [/halloween|terror|horror|zombi|calabaza/i, 'creepster'],
  [/amor|love|valent|rom[áa]nt|coraz[óo]n|heart|boda|wedding/i, 'great-vibes'],
  [/retro|pixel|8 ?bit|arcade|game|videojuego/i, 'press-start-2p'],
  [/synthwave|80s|ochenta|vaporwave|disco/i, 'monoton'],
  [/japon|jap[óo]n|tokio|kioto|sakura|anime|manga/i, 'zen-maru-gothic'],
  [/china|chino|drag[óo]n/i, 'ma-shan-zheng'],
  [/[áa]rab|marrak|desiert|sahara|dub[áa]i/i, 'amiri'],
  [/arte|museo|cuadro|pintur|van gogh|monet|klimt|elegant|lujo|luxury|m[áa]rmol|gold|oro/i, 'playfair-display'],
  [/[áa]guila|le[óo]n|lobo|tigre|animal|eagle|wolf|lion|b[úu]ho/i, 'cinzel'],
  [/flor|flower|jard[íi]n|primavera|pastel|acuarela/i, 'quicksand'],
  [/playa|beach|surf|tropical|verano|summer/i, 'pacifico'],
  [/f[úu]tbol|football|deporte|sport|basket|gym|boxeo/i, 'bebas-neue'],
  [/minimal|simple|limpio|clean/i, 'inter'],
  [/naturaleza|bosque|forest|monta[ñn]a|mountain|lago/i, 'nunito'],
];
export function letraPara(texto) { for (const [re, l] of LETRAS_POR_PALABRA) if (re.test(texto)) return l; return null; }
