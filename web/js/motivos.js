// Lo que lleva cada tema para que todo tenga que ver con él: sus dibujos (los de las apps del sistema pasan a ser cosas
// del tema: regalos, campanas y renos en Navidad), su adorno, su forma de icono y su reloj. Los dibujos son de
// Fluent Emoji (Microsoft, MIT); los de estas listas van dentro de la app (motivos.json).

import { norma, temaDe } from './ideas.js';

// id: { d: dibujos (sin repetir, de más a menos propio), f: formas que le van, a: adorno de los logos, r: reloj, s: palabras de sus sonidos }
const M = {
  navidad: { d: 'christmas-tree santa-claus wrapped-gift snowman deer bell candle cookie sled socks snowflake glowing-star mrs-claus chocolate-bar scarf gloves mantelpiece-clock teddy-bear ribbon cup-with-straw evergreen-tree house-with-garden red-heart church', f: ['bola', 'nevado', 'circulo'], a: 'gorro', r: 'lineas' },
  'ano-nuevo': { d: 'fireworks sparkler clinking-glasses bottle-with-popping-cork party-popper confetti-ball mantelpiece-clock mirror-ball top-hat balloon grapes sparkles glowing-star partying-face musical-notes hourglass-done calendar crown', f: ['estrella', 'circulo'], a: 'sparkles', r: 'contorno' },
  reyes: { d: 'crown two-hump-camel wrapped-gift glowing-star prince candle gem-stone camel desert crescent-moon doughnut scroll shooting-star amphora key candy', f: ['escudo', 'estrella'], a: 'crown', r: 'fino' },
  amor: { d: 'heart-with-arrow love-letter rose red-heart bouquet two-hearts ring chocolate-bar kiss-mark teddy-bear heart-with-ribbon wine-glass sparkling-heart dove revolving-hearts strawberry growing-heart candle swan musical-notes', f: ['corazon', 'circulo'], a: 'red-heart', r: 'fino' },
  'ano-nuevo-chino': { d: 'red-paper-lantern dragon-face red-envelope firecracker dumpling moon-cake fortune-cookie teacup-without-handle panda takeout-box chopsticks lotus folding-hand-fan dragon tangerine money-bag blossom fireworks', f: ['farol', 'circulo'], a: 'red-paper-lantern', r: 'vertical' },
  carnaval: { d: 'performing-arts confetti-ball party-popper long-drum maracas trumpet peacock parrot clown-face circus-tent balloon top-hat dress crown mirror-ball feather sparkles trophy', f: ['flor', 'circulo'], a: 'performing-arts', r: 'grueso' },
  halloween: { d: 'jack-o-lantern ghost bat spider-web skull black-cat owl spider candle full-moon candy coffin crystal-ball derelict-house broom person-zombie headstone black-heart lollipop goblin wolf', f: ['calabaza', 'circulo'], a: 'telarana', r: 'grueso' },
  muertos: { d: 'skull candle rosette bouquet guitar maracas headstone bread sunflower trumpet hot-pepper cactus piata performing-arts church taco violin blossom', f: ['flor', 'circulo'], a: 'blossom', r: 'lineas' },
  primavera: { d: 'cherry-blossom tulip butterfly honeybee sunflower hibiscus lady-beetle bird bouquet seedling hatching-chick blossom herb rainbow rabbit-face nest-with-eggs hyacinth honey-pot potted-plant snail watermelon strawberry', f: ['flor', 'hoja'], a: 'cherry-blossom', r: 'fino' },
  pascua: { d: 'rabbit-face egg hatching-chick basket tulip chocolate-bar nest-with-eggs baby-chick cherry-blossom candy ewe butterfly bell seedling ribbon carrot', f: ['huevo', 'flor'], a: 'orejas', r: 'grueso' },
  verano: { d: 'palm-tree sun beach-with-umbrella soft-ice-cream sunglasses watermelon tropical-drink water-wave spiral-shell flamingo crab pineapple sailboat coconut thong-sandal tropical-fish ring-buoy desert-island bikini hibiscus turtle', f: ['ola', 'circulo'], a: 'sun', r: 'grueso' },
  otono: { d: 'maple-leaf fallen-leaf mushroom chestnut hedgehog umbrella-with-rain-drops chipmunk hot-beverage owl fox red-apple grapes scarf pie cricket deer basket books candle leaf-fluttering-in-wind sheaf-of-rice', f: ['hoja', 'circulo'], a: 'maple-leaf', r: 'lineas' },
  invierno: { d: 'snowflake snowman polar-bear penguin scarf gloves ice-skate skis hot-beverage snow-capped-mountain owl mountain-cableway snowboarder ice evergreen-tree cloud-with-snow sled coat fox seal candle', f: ['nevado', 'hexagono'], a: 'snowflake', r: 'fino' },
  ramadan: { d: 'crescent-moon star-and-crescent mosque candle prayer-beads two-hump-camel teapot folded-hands glowing-star kaaba desert open-book honey-pot sparkles night-with-stars camel', f: ['farol', 'escudo'], a: 'crescent-moon', r: 'fino' },
  coches: { d: 'racing-car automobile chequered-flag fuel-pump motorway wheel stopwatch trophy vertical-traffic-light wrench sport-utility-vehicle gear key high-voltage construction oncoming-automobile bridge-at-night rescue-workers-helmet compass toolbox', f: ['hexagono', 'escudo'], a: 'chequered-flag', r: 'cursiva' },
  animales: { d: 'eagle wolf lion tiger-face elephant fox panda owl bear whale giraffe paw-prints leopard parrot dolphin turtle zebra koala penguin flamingo monkey-face crocodile', f: ['hoja', 'circulo'], a: 'paw-prints', r: 'grueso' },
  naturaleza: { d: 'national-park evergreen-tree mountain sunrise-over-mountains herb deer camping mushroom compass volcano deciduous-tree eagle four-leaf-clover butterfly fire hiking-boot rainbow leaf-fluttering-in-wind canoe owl', f: ['hoja', 'montana'], a: 'herb', r: 'lineas' },
  oceano: { d: 'spouting-whale dolphin tropical-fish octopus coral spiral-shell shark turtle jellyfish anchor crab water-wave sailboat diving-mask squid blowfish lobster seal ship desert-island compass droplet', f: ['ola', 'circulo'], a: 'water-wave', r: 'fino' },
  espacio: { d: 'ringed-planet rocket astronaut satellite flying-saucer milky-way comet telescope alien full-moon globe-showing-europe-africa alien-monster shooting-star satellite-antenna glowing-star new-moon-face sun atom-symbol robot', f: ['planeta', 'circulo'], a: 'comet', r: 'tecno' },
  ciudades: { d: 'night-with-stars cityscape-at-dusk taxi metro bridge-at-night office-building tokyo-tower statue-of-liberty bus vertical-traffic-light ferris-wheel hot-beverage cityscape kick-scooter hotel fountain bicycle briefcase', f: ['redondeado', 'hexagono'], a: 'night-with-stars', r: 'vertical' },
  arte: { d: 'artist-palette paintbrush framed-picture crayon classical-building sunflower performing-arts scroll violin pencil water-wave night-with-stars amphora moai fountain-pen magnifying-glass-tilted-left', f: ['flor', 'redondeado'], a: 'artist-palette', r: 'fino' },
  deporte: { d: 'soccer-ball basketball tennis trophy sports-medal running-shoe bicycle boxing-glove goal-net american-football stopwatch volleyball flexed-biceps baseball stadium ping-pong skateboard skis person-surfing chequered-flag bullseye', f: ['escudo', 'hexagono'], a: 'trophy', r: 'cursiva' },
  comida: { d: 'sushi pizza hamburger doughnut strawberry avocado croissant shallow-pan-of-food hot-beverage cupcake taco steaming-bowl ice-cream cherries watermelon cheese-wedge french-fries lemon wine-glass pancakes', f: ['circulo', 'flor'], a: 'cherries', r: 'grueso' },
  musica: { d: 'guitar musical-notes studio-microphone headphone saxophone musical-keyboard drum trumpet violin optical-disk radio level-slider musical-score control-knobs maracas accordion sign-of-the-horns mirror-ball', f: ['circulo', 'nota'], a: 'musical-note', r: 'contorno' },
  // De los eventos que no tienen tema propio
  'san-patricio': { d: 'shamrock four-leaf-clover top-hat beer-mug rainbow coin money-bag clinking-beer-mugs green-heart accordion violin flute castle ewe', f: ['trebol', 'circulo'], a: 'shamrock', r: 'lineas' },
  hanami: { d: 'cherry-blossom shinto-shrine mount-fuji carp-streamer dango japanese-castle folding-hand-fan bento-box teacup-without-handle sushi wind-chime kimono japanese-dolls sake lotus fish', f: ['flor', 'circulo'], a: 'cherry-blossom', r: 'vertical' },
  diwali: { d: 'diya-lamp fireworks sparkler lotus elephant peacock hindu-temple sari rosette curry-rice candle glowing-star firecracker', f: ['flor', 'circulo'], a: 'diya-lamp', r: 'lineas' },
  holi: { d: 'rainbow artist-palette balloon water-pistol lotus elephant party-popper sweat-droplets hibiscus drum peacock confetti-ball', f: ['flor', 'gota'], a: 'rainbow', r: 'grueso' },
  hanukkah: { d: 'menorah star-of-david candle doughnut coin wrapped-gift dove blue-heart synagogue scroll glowing-star', f: ['estrella', 'circulo'], a: 'star-of-david', r: 'lineas' },
  orgullo: { d: 'rainbow rainbow-flag sparkling-heart unicorn party-popper red-heart orange-heart yellow-heart green-heart blue-heart purple-heart mirror-ball lollipop butterfly', f: ['corazon', 'circulo'], a: 'rainbow', r: 'grueso' },
  'semana-santa': { d: 'candle dove church latin-cross trumpet drum olive bread rose herb scroll', f: ['escudo', 'circulo'], a: 'dove', r: 'lineas' },
  'accion-gracias': { d: 'turkey pie maple-leaf ear-of-corn sheaf-of-rice red-apple bread mushroom carrot wine-glass candle chestnut', f: ['hoja', 'circulo'], a: 'maple-leaf', r: 'lineas' },
  oktoberfest: { d: 'beer-mug pretzel clinking-beer-mugs accordion hot-dog tram castle poultry-leg blue-heart sheaf-of-rice', f: ['escudo', 'circulo'], a: 'pretzel', r: 'grueso' },
  fuego: { d: 'fire firecracker fireworks sparkler sun candle volcano water-wave drum collision', f: ['gota', 'circulo'], a: 'fire', r: 'grueso' },
  // Cosas que se buscan mucho
  gatos: { d: 'cat-face black-cat cat paw-prints fish yarn mouse-face glass-of-milk smiling-cat-with-heart-eyes bell package house bird', f: ['orejas', 'circulo'], a: 'paw-prints', r: 'grueso' },
  perros: { d: 'dog-face paw-prints bone guide-dog poodle tennis house dog wolf red-heart evergreen-tree', f: ['circulo', 'hoja'], a: 'bone', r: 'grueso' },
  juegos: { d: 'video-game joystick alien-monster rocket crossed-swords coin red-heart mushroom glowing-star trophy bomb crown key shield game-die gem-stone castle puzzle-piece', f: ['pixel', 'redondeado'], a: 'video-game', r: 'tecno' },
  fantasia: { d: 'dragon castle crossed-swords crystal-ball unicorn magic-wand shield person-mage bow-and-arrow crown gem-stone scroll person-fairy wolf eagle key amphora', f: ['escudo', 'hexagono'], a: 'crossed-swords', r: 'lineas' },
  egipto: { d: 'camel desert eye scorpion snake amphora cat sun palm-tree scroll old-key crown crocodile', f: ['escudo', 'circulo'], a: 'sun', r: 'lineas' },
};
// Palabras que llevan a un motivo aunque no sean uno de los temas de ideas.js
const PALABRAS = [
  [/\b(pascua|easter)\b/, 'pascua'], [/\b(patricio|irland\w*|trebol|patrick)\b/, 'san-patricio'], [/\b(sakura|hanami|cerezos?|japon\w*|tokio|kioto)\b/, 'hanami'], [/\bdiwali\b/, 'diwali'], [/\bholi\b/, 'holi'], [/\b(januca|hanukkah)\b/, 'hanukkah'],
  [/\b(orgullo|pride|arcoiris|rainbow)\b/, 'orgullo'], [/\bsemana santa\b/, 'semana-santa'], [/\b(accion de gracias|thanksgiving)\b/, 'accion-gracias'], [/\boktoberfest\b/, 'oktoberfest'], [/\b(fallas|san juan|fuego|hoguera|fire)\b/, 'fuego'],
  [/\b(gat[oa]s?|gatitos?|cats?|kitten)\b/, 'gatos'], [/\b(perr[oa]s?|perritos?|cachorros?|dogs?|puppy)\b/, 'perros'], [/\b(videojuegos?|gaming|gamer|arcade|pixel|mario|zelda|minecraft|retro)\b/, 'juegos'],
  [/\b(fantasia|dragon(es)?|magia|castillos?|medieval|harry potter|elfos?|wizard)\b/, 'fantasia'], [/\begipt\w*|\bpiramides?\b/, 'egipto'],
  [/\b(ferrari|lamborghini|porsche|bmw|audi|mercedes|mustang|tesla|bugatti|mclaren|formula 1|f1|motos?|coches?|car)\b/, 'coches'], [/\b(aguilas?|lobos?|leon(es)?|tigres?|osos?|buhos?|caballos?|elefantes?|zorros?|leopardos?|ciervos?|eagle|wolf|lion|tiger)\b/, 'animales'],
  [/\b(ballenas?|tiburon(es)?|delfin(es)?|medusas?|olas?|submarin\w*|arrecife)\b/, 'oceano'], [/\b(planetas?|nebulosas?|saturno|jupiter|marte|astronautas?|star wars|luna|estrellas)\b/, 'espacio'],
  [/\b(futbol|baloncesto|tenis|surf|madrid|barca|champions|ciclismo|esqui)\b/, 'deporte'], [/\b(bosques?|montanas?|cascadas?|lagos?|selva)\b/, 'naturaleza'], [/\b(flores|rosas?|tulipan(es)?|jardin|lavanda|girasoles)\b/, 'primavera'],
  [/\b(nueva york|paris|londres|new york|skyline|rascacielos)\b/, 'ciudades'], [/\b(cafe|sushi|pizza|helados?|chocolate|frutas?)\b/, 'comida'], [/\b(guitarras?|piano|rock|jazz|vinilo|concierto)\b/, 'musica'], [/\b(monet|klimt|dali|picasso|van gogh|hokusai)\b/, 'arte'],
];
const DE_EVENTO = { 'san-valentin': 'amor', eid: 'ramadan', 'sant-jordi': 'amor', 'feria-abril': 'carnaval', 'dia-madre': 'primavera', 'star-wars': 'espacio', 'dia-muertos': 'muertos', nochevieja: 'ano-nuevo', fallas: 'fuego', 'san-juan': 'fuego' };

/** Cómo se llama cada motivo (para elegirlo). */
export const NOMBRES = { navidad: '🎄 Navidad', 'ano-nuevo': '🎆 Año Nuevo', reyes: '👑 Reyes', amor: '💘 Amor', 'ano-nuevo-chino': '🧧 Año Nuevo chino', carnaval: '🎭 Carnaval', halloween: '🎃 Halloween', muertos: '💀 Día de Muertos', primavera: '🌸 Primavera', pascua: '🐣 Pascua', verano: '🏖️ Verano', otono: '🍂 Otoño', invierno: '❄️ Invierno', ramadan: '🌙 Ramadán', coches: '🏎️ Coches', animales: '🦅 Animales', naturaleza: '🏔️ Naturaleza', oceano: '🌊 Océano', espacio: '🪐 Espacio', ciudades: '🌃 Ciudades', arte: '🖼️ Arte', deporte: '⚽ Deporte', comida: '🍣 Comida', musica: '🎸 Música', 'san-patricio': '☘️ San Patricio', hanami: '⛩️ Japón', diwali: '🪔 Diwali', holi: '🎨 Holi', hanukkah: '🕎 Janucá', orgullo: '🏳️‍🌈 Orgullo', 'semana-santa': '🕊️ Semana Santa', 'accion-gracias': '🦃 Acción de Gracias', oktoberfest: '🍺 Oktoberfest', fuego: '🔥 Fuego', gatos: '🐱 Gatos', perros: '🐶 Perros', juegos: '🎮 Videojuegos', fantasia: '🐉 Fantasía', egipto: '🐪 Egipto' };

let datos = null;
/** Los dibujos que van en la app: { nombre: svg por dentro (32×32) }. */
export const dibujosDeMotivos = () => (datos ||= fetch(new URL('../motivos.json', import.meta.url)).then((r) => r.json()).catch(() => { datos = null; return {}; }));

/** El motivo de un texto o de un tema ('navidad', 'halloween'…) o ''. */
export function motivoDe(x) {
  if (!x) return '';
  if (typeof x === 'object') return M[x.motivo] ? x.motivo : motivoDe(DE_EVENTO[x.evento] || x.evento) || motivoDe(x.busqueda) || motivoDe(x.nombre);
  if (M[x]) return x;
  const n = norma(x);
  return PALABRAS.slice(0, 11).find(([re]) => re.test(n))?.[1] || (M[temaDe(n)?.id] ? temaDe(n).id : '') || PALABRAS.find(([re]) => re.test(n))?.[1] || '';
}
/** Lo que lleva un motivo. Vale su nombre ('navidad') o un pack de iconos con dibujos propios (nombres). */
export const motivo = (x) => { const id = x?.motivo ?? x; if (x?.nombres?.length > 3) return { id: 'propio', dibujos: x.nombres, formas: ['circulo'], adorno: x.nombres[0], reloj: 'lineas' }; return M[id] ? { id, dibujos: M[id].d.split(' '), formas: M[id].f, adorno: M[id].a, reloj: M[id].r } : null; };
export const MOTIVOS = Object.keys(M);
/** Todos los dibujos que se usan (para hacer motivos.json: herramientas/motivos.mjs). */
export const TODOS_LOS_DIBUJOS = () => [...new Set(MOTIVOS.flatMap((id) => [...M[id].d.split(' '), M[id].a]))];
