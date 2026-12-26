// Las ideas de ImaginArt: escenas concretas («Cabaña nevada bajo la aurora») en vez de palabras sueltas. Cada una lleva
// su búsqueda en inglés, corta, para que todas las páginas encuentren fotos. Sirven para tres cosas: lo que se sugiere
// en la app, las búsquedas de más que hacen que «invierno» traiga fotos muy distintas, y los temas que crea ella sola.

import { EVENTOS } from './eventos.js';

/** Para comparar textos: sin acentos, mayúsculas ni espacios de más. */
export const norma = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[«»"'¡!¿?.,;:()]/g, ' ').replace(/\s+/g, ' ').trim();

// [id, nombre, emoji, palabras que lo nombran, búsqueda general, ideas «Nombre|búsqueda», letra, iconos, ¿sale en Inspiración?]
const TEMAS_IDEAS = [
  ['invierno', 'Invierno', '❄️', 'invierno,winter,invernal,nieve,snow,nevada,frio', 'winter snow', ['Cabaña nevada bajo la aurora|snow cabin aurora', 'Bosque helado al amanecer|frozen forest sunrise', 'Lago congelado azul|frozen lake ice', 'Copo de nieve en macro|snowflake macro', 'Zorro rojo en la nieve|red fox snow', 'Calle nevada con farolas|snow street night', 'Cumbres con niebla y nieve|snowy mountain fog', 'Cueva de hielo turquesa|ice cave', 'Tren cruzando la nevada|train snow', 'Ramas con escarcha|frost branch', 'Búho nival|snowy owl', 'Aldea alpina de noche|alpine village winter'], 'raleway', 'ph', 0],
  ['navidad', 'Navidad', '🎄', 'navidad,christmas,xmas,navideno,weihnachten,noel', 'christmas', ['Mercado navideño iluminado|christmas market night', 'Árbol con luces doradas|christmas tree lights', 'Bola de cristal en macro|christmas ornament macro', 'Chimenea y calcetines|christmas fireplace', 'Casita de jengibre|gingerbread house', 'Velas y ramas de abeto|christmas candle', 'Reno en la nieve|reindeer snow', 'Luces desenfocadas|christmas bokeh', 'Pueblo nevado en Navidad|christmas village snow', 'Acebo y bayas rojas|holly berries'], 'mountains-of-christmas', 'ph', 0],
  ['ano-nuevo', 'Año Nuevo', '🎆', 'ano nuevo,new year,nochevieja,fin de ano', 'new year fireworks', ['Fuegos artificiales sobre el mar|fireworks sea', 'Ciudad bajo los fuegos|fireworks city skyline', 'Copas de champán doradas|champagne glasses', 'Bengalas en la noche|sparkler night', 'Confeti dorado|gold confetti', 'Reloj a medianoche|clock tower night', 'Purpurina negra y oro|gold glitter black'], 'monoton', 'ph', 0],
  ['reyes', 'Reyes Magos', '👑', 'reyes magos,reyes,epiphany', 'three wise men', ['Camellos en el desierto|camels desert sunset', 'Estrella sobre las dunas|desert stars night', 'Corona de oro y joyas|gold crown jewels', 'Mosaico dorado bizantino|byzantine mosaic gold', 'La adoración en un cuadro|adoration of the magi'], 'cinzel-decorative', 'ph', 0],
  ['amor', 'Amor', '💘', 'san valentin,amor,valentine,love,romantico,corazon,corazones', 'love hearts', ['Rosas rojas con rocío|red rose dew', 'Corazones de luces|heart bokeh', 'París al atardecer|paris sunset', 'Pétalos sobre el agua|petals water', 'Cisnes en el lago|swans lake', 'Globos rosas en el cielo|pink balloons sky', 'El beso de Klimt|klimt kiss'], 'great-vibes', 'ph', 0],
  ['ano-nuevo-chino', 'Año Nuevo chino', '🧧', 'ano nuevo chino,chinese new year', 'chinese lantern', ['Farolillos rojos de noche|red lanterns night', 'Dragón dorado|chinese dragon gold', 'Templo entre la niebla|chinese temple fog', 'Ciruelo en flor|plum blossom', 'Danza del león|lion dance'], 'ma-shan-zheng', 'solar', 0],
  ['carnaval', 'Carnaval', '🎭', 'carnaval,carnival', 'carnival mask', ['Máscaras de Venecia|venetian mask', 'Plumas de samba|samba feathers', 'Confeti de colores|colorful confetti', 'Desfile de noche en Río|rio carnival', 'Góndolas y disfraces|venice carnival costume'], 'bungee', 'tabler', 0],
  ['halloween', 'Halloween', '🎃', 'halloween,terror,miedo', 'halloween', ['Calabazas encendidas|jack o lantern night', 'Bosque embrujado con niebla|spooky forest fog', 'Mansión abandonada|abandoned mansion', 'Cuervo bajo la luna|raven moon', 'Murciélagos al anochecer|bats sunset', 'Cementerio gótico|gothic cemetery fog', 'Telaraña con gotas|spider web dew', 'Gato negro de ojos amarillos|black cat eyes'], 'creepster', 'ph', 0],
  ['muertos', 'Día de Muertos', '💀', 'dia de muertos,day of the dead,catrina', 'day of the dead', ['Catrina con flores|catrina', 'Altar de cempasúchil|marigold altar', 'Calaveras de azúcar|sugar skull', 'Papel picado de colores|papel picado', 'Velas en Michoacán|michoacan cemetery candles'], 'special-elite', 'tabler', 0],
  ['primavera', 'Primavera', '🌸', 'primavera,spring,flores,flowers,hanami,cerezos', 'spring flowers', ['Cerezos sobre el río|cherry blossom river', 'Campo de tulipanes|tulip field', 'Abeja entre la lavanda|bee lavender', 'Mariposa en macro|butterfly macro', 'Prado alpino florido|alpine meadow flowers', 'Rocío sobre una hoja|dew leaf macro', 'Túnel de glicinas|wisteria tunnel', 'Amapolas al sol|poppy field sunset', 'Jardín japonés|japanese garden'], 'quicksand', 'ph', 0],
  ['verano', 'Verano', '🏖️', 'verano,summer,playa,beach', 'summer beach', ['Cala turquesa desde el aire|aerial beach turquoise', 'Palmeras a contraluz|palm tree sunset', 'Ola rompiendo por dentro|wave barrel', 'Girasoles al atardecer|sunflower field sunset', 'Hamaca en el trópico|hammock beach', 'Faro y mar en calma|lighthouse sea', 'Tortuga entre corales|sea turtle reef', 'Casetas de playa de colores|beach huts', 'Noche de verano estrellada|milky way beach'], 'pacifico', 'ph', 0],
  ['otono', 'Otoño', '🍂', 'otono,autumn,fall,herbst', 'autumn leaves', ['Camino de hojas doradas|autumn path', 'Puente entre arces rojos|japanese maple bridge', 'Bosque naranja con niebla|autumn forest fog', 'Lago que refleja el otoño|autumn lake reflection', 'Setas en el musgo|mushroom moss', 'Lluvia en la ventana|rain window', 'Ciervo entre la bruma|deer fog', 'Viñedos en octubre|vineyard autumn', 'Café, libro y manta|coffee book cozy'], 'lora', 'ph', 0],
  ['ramadan', 'Ramadán', '🌙', 'ramadan,eid,eid al-fitr', 'ramadan lantern', ['Farol árabe encendido|arabic lantern', 'Mezquita al anochecer|mosque sunset', 'Luna creciente|crescent moon', 'Geometría islámica|islamic geometric pattern', 'Cúpula de mosaicos|mosque ceiling'], 'amiri', 'solar', 0],
  ['coches', 'Coches', '🏎️', 'coches,coche,cars,coches deportivos', 'sports car', ['Ferrari bajo luces de neón|ferrari night', 'Porsche clásico en la costa|classic porsche', 'Lamborghini en la lluvia|lamborghini rain', 'Mustang en el desierto|mustang desert', 'Interior de un clásico|vintage car interior', 'Estelas de luz en la autopista|light trails highway', 'Le Mans de noche|le mans race', 'JDM en Tokio|jdm tokyo', 'Deportivo entre la niebla|sports car fog', 'Motor cromado en detalle|chrome engine'], 'orbitron', 'tabler', 1],
  ['animales', 'Animales', '🦅', 'animales,animals,animales salvajes,fauna', 'wildlife', ['Águila real en vuelo|golden eagle flight', 'Lobo en la ventisca|wolf snow', 'Tigre en el agua|tiger water', 'Ojo de leopardo|leopard eye', 'Ballena saltando|whale breaching', 'Caballos al galope en la playa|horses beach', 'Colibrí suspendido|hummingbird flight', 'Medusas en la oscuridad|jellyfish dark', 'Elefantes bajo el Kilimanjaro|elephant kilimanjaro', 'Camaleón de colores|chameleon macro'], 'cinzel', 'ph', 1],
  ['naturaleza', 'Naturaleza', '🏔️', 'naturaleza,nature,paisaje,paisajes,montanas,montana,montanas 4k', 'nature landscape', ['Aurora sobre un fiordo|aurora fjord', 'Dolomitas al alba|dolomites sunrise', 'Cascada entre el musgo|waterfall moss', 'Volcán en erupción|volcano eruption', 'Secuoyas con rayos de sol|redwood sun rays', 'Dunas del Sáhara|sahara dunes', 'Playa negra de Islandia|iceland black beach', 'Tormenta con rayos|lightning storm', 'Terrazas de arroz|rice terraces', 'Mar de nubes|sea of clouds'], 'nunito', 'ph', 1],
  ['oceano', 'Océano', '🌊', 'oceano,ocean,mar,sea,oceanos', 'ocean waves', ['Arrecife lleno de peces|coral reef fish', 'Bajo la ola|underwater wave', 'Mar embravecido y faro|storm lighthouse waves', 'Bioluminiscencia en la orilla|bioluminescence beach', 'Mantarraya desde abajo|manta ray', 'Barco hundido|shipwreck underwater', 'Iceberg partido en dos|iceberg'], 'comfortaa', 'ph', 1],
  ['espacio', 'Espacio', '🪐', 'espacio,space,universo,cosmos,espacio nebulosa,galaxia', 'space galaxy', ['Pilares de la Creación|pillars of creation', 'Anillos de Saturno|saturn rings', 'Astronauta sobre la Tierra|astronaut earth', 'Vía Láctea en el desierto|milky way desert', 'Tormentas de Júpiter|jupiter storm', 'Nebulosa de Orión|orion nebula', 'Dunas de Marte|mars dunes', 'Eclipse total|total solar eclipse', 'Cohete despegando de noche|rocket launch night', 'Luna gigante tras la montaña|full moon mountain'], 'exo-2', 'tabler', 1],
  ['ciudades', 'Ciudades', '🌃', 'ciudades,ciudad,city,ciudad de noche', 'city skyline night', ['Callejón de Tokio con lluvia|tokyo rain night', 'Nueva York entre nubes|new york fog skyline', 'Tejados de París|paris rooftops', 'Santorini blanco y azul|santorini', 'Hong Kong en vertical|hong kong buildings', 'Venecia al amanecer|venice sunrise', 'Templo de Kioto en otoño|kyoto temple autumn', 'Escalera de caracol|spiral staircase', 'Metro futurista|subway architecture', 'Marrakech en detalle|marrakech architecture'], 'montserrat', 'tabler', 1],
  ['arte', 'Arte', '🖼️', 'arte,art,pintura,cuadros,arte clasico', 'painting masterpiece', ['La noche estrellada|van gogh starry night', 'Nenúfares de Monet|monet water lilies', 'La gran ola de Hokusai|hokusai great wave', 'Oro y mosaico de Klimt|klimt gold', 'Caminante entre nubes|caspar david friedrich', 'Vidriera gótica|stained glass window', 'Bodegón holandés oscuro|dutch still life flowers', 'Carteles de Mucha|alphonse mucha', 'Tormenta de Turner|turner sea storm', 'Geometría de Kandinsky|kandinsky'], 'playfair-display', 'ph', 1],
  ['estilos', 'Estilos', '✨', 'estilos,abstracto,abstract,fondos abstractos', 'abstract background', ['Ciudad cyberpunk en neón|cyberpunk city neon', 'Atardecer synthwave|synthwave sunset', 'Mármol negro y oro|black marble gold', 'Tinta que se disuelve en agua|ink in water', 'Papel recortado en capas|paper art', 'Cristal y luz prismática|prism light', 'Líneas minimalistas|minimalist lines', 'Art déco dorado|art deco gold', 'Fractal infinito|fractal', 'Acuarela pastel|pastel watercolor'], 'rajdhani', 'ph', 1],
  ['minimalista', 'Minimalista', '◻️', 'minimalista,minimal,minimalist,minimalismo,simple', 'minimalist', ['Árbol solitario en la niebla|lone tree fog', 'Duna y sombra|sand dune shadow', 'Pared blanca y sombra de palma|palm shadow wall', 'Pájaro en el cable|bird wire minimal', 'Escaleras blancas|white stairs architecture', 'Barca en el agua en calma|boat calm water', 'Luna sobre degradado|moon gradient sky'], 'inter', 'ph', 0],
  ['deporte', 'Deporte', '⚽', 'deporte,deportes,sport,sports', 'sports action', ['Estadio lleno de noche|football stadium night', 'Fórmula 1 bajo la lluvia|formula 1 rain', 'Surfista en el tubo|surfer barrel', 'Escalada en roca|rock climbing', 'Esquí en nieve virgen|powder skiing', 'Moto inclinada en la curva|motogp', 'Canasta al atardecer|basketball hoop sunset', 'Ciclistas en el puerto|cycling mountain road', 'Velero de regata|sailing regatta'], 'bebas-neue', 'tabler', 1],
  ['comida', 'Comida', '🍣', 'comida,food', 'food photography', ['Sushi sobre pizarra negra|sushi dark', 'Café con arte en la espuma|latte art', 'Especias del zoco|spice market', 'Chocolate fundido|melted chocolate', 'Cítricos a contraluz|citrus slices', 'Macarons en tonos pastel|macarons', 'Ramen humeante|ramen', 'Cóctel con humo|smoky cocktail', 'Frutos rojos con gotas|berries water drops'], 'fredoka', 'ph', 1],
  ['musica', 'Música', '🎸', 'musica,music', 'music instrument', ['Guitarra entre humo|electric guitar smoke', 'Vinilo girando|vinyl record', 'Piano con luz de ventana|piano window light', 'Concierto con láseres|concert lasers', 'Saxofón en un club de jazz|saxophone jazz', 'Micrófono antiguo|vintage microphone', 'Violín en detalle|violin closeup', 'Sintetizador y cables|modular synthesizer'], 'righteous', 'tabler', 1],
  ['gatos', 'Gatos', '🐱', 'gatos,gato,gatito,gatitos,cat,cats,kitten', 'cats', ['Gatito que asoma|kitten', 'Gato negro de ojos amarillos|black cat', 'Gato naranja al sol|orange cat', 'Gato en la ventana|cat window', 'Gatos de cerca|cat closeup', 'Maine coon|maine coon', 'Gato siamés|siamese cat', 'Lince en la nieve|lynx'], 'fredoka', 'ph', 0],
  ['perros', 'Perros', '🐶', 'perros,perro,cachorro,cachorros,dog,dogs,puppy', 'dog', ['Cachorro en la hierba|puppy', 'Husky en la nieve|husky', 'Golden retriever|golden retriever', 'Border collie corriendo|border collie', 'Corgi feliz|corgi', 'Pastor alemán|german shepherd', 'Labrador en el agua|labrador'], 'fredoka', 'ph', 0],
  ['fuego', 'Fuego', '🔥', 'fuego,fire,llamas,hoguera,lava', 'fire flames', ['Hoguera en la playa|campfire', 'Río de lava|lava', 'Volcán de noche|volcano eruption night', 'Brasas y chispas|sparks', 'Cielo en llamas|red sky sunset', 'Chimenea encendida|fireplace'], 'bebas-neue', 'ph', 0],
  ['fantasia', 'Fantasía', '🐉', 'fantasia,fantasy,dragones,dragon,magia,castillos,castillo', 'fantasy landscape', ['Dragón sobre el castillo|dragon castle', 'Castillo entre la niebla|castle fog', 'Bosque mágico|magic forest', 'Islas que flotan|floating island', 'Neuschwanstein en otoño|neuschwanstein', 'Torre del mago|fantasy tower'], 'cinzel', 'ph', 0],
  ['egipto', 'Egipto', '🐪', 'egipto,egypt,piramides,piramide,faraon', 'egypt pyramid', ['Pirámides al atardecer|pyramids sunset', 'La Esfinge|sphinx', 'Camellos en las dunas|camels desert', 'Templo de Karnak|egypt temple', 'Dunas del Sahara|sahara dunes'], 'cinzel', 'solar', 0],
];

export const IDEAS = TEMAS_IDEAS.map(([id, nombre, emoji, palabras, en, ideas, letra, iconos, inspira]) => ({
  id, nombre, emoji, palabras: palabras.split(','), en, letra, iconos, inspira: !!inspira, ideas: ideas.map((i) => { const [n, q] = i.split('|'); return { nombre: n, en: q }; }),
}));
export const INSPIRACION = IDEAS.filter((t) => t.inspira);

// Para lo que no está en la lista («dragón», «Ferrari 812»): la misma cosa vista de formas distintas
const ANGULOS = [['de noche', 'night'], ['al atardecer', 'sunset'], ['entre la niebla', 'fog'], ['en blanco y negro', 'black white'], ['en primer plano', 'closeup'], ['en neón', 'neon'], ['en estilo minimalista', 'minimalist'], ['en acuarela', 'watercolor']];

const IDEA_POR_NOMBRE = new Map(IDEAS.flatMap((t) => t.ideas.map((i) => [norma(i.nombre), { ...i, tema: t }])));
const TEMA_POR_PALABRA = new Map(IDEAS.flatMap((t) => [...t.palabras, t.nombre].map((p) => [norma(p), t])));

export const eventoDe = (texto) => EVENTOS.find((e) => norma(e.nombre) === norma(texto)) || null;
/** El tema al que pertenece un texto. dentro: vale también si solo lo menciona («paisaje de invierno»). */
export function temaDe(texto, { dentro = true } = {}) {
  const n = norma(texto);
  const t = TEMA_POR_PALABRA.get(n) || IDEA_POR_NOMBRE.get(n)?.tema;
  if (t || !dentro) return t || null;
  for (const [p, x] of TEMA_POR_PALABRA) if (` ${n} `.includes(` ${p} `)) return x;
  return null;
}

/**
 * Qué buscar si el texto es una idea, un tema o un evento conocido: { en, variantes: [otras búsquedas del mismo tema] }.
 * Si es «algo + ángulo» («dragón de noche»): { base: 'dragón', angulo: 'night' }. Si no se conoce, null.
 */
export function planConocido(texto) {
  const n = norma(texto);
  const idea = IDEA_POR_NOMBRE.get(n);
  if (idea) return { en: idea.en, variantes: [] };
  const t = TEMA_POR_PALABRA.get(n);
  if (t) return { en: t.en, variantes: t.ideas.map((i) => i.en) };
  const ev = eventoDe(texto);
  if (ev) return { en: ev.busca.split(' ').slice(0, 3).join(' '), variantes: [] };
  for (const [es, en] of ANGULOS) if (n.endsWith(` ${norma(es)}`)) return { base: String(texto).trim().split(/\s+/).slice(0, -es.split(' ').length).join(' '), angulo: en };
  return null;
}

/** Desordenar siempre igual con la misma semilla (así lo sugerido no cambia cada vez que se repinta la pantalla). */
export function barajar(lista, semilla) {
  let s = 2166136261; for (const c of String(semilla)) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  const azar = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}

/** Ideas concretas y distintas entre sí para un texto cualquiera (sus nombres, que se pueden buscar tal cual). */
export function ideasPara(texto, n = 6, semilla = '') {
  const t = temaDe(texto); const yo = norma(texto);
  if (t && / anime$/.test(yo)) return ideasPara(t.nombre, n, semilla).map((x) => `${x} anime`);
  if (t) return barajar(t.ideas, `${t.id}${semilla}`).map((i) => i.nombre).filter((x) => norma(x) !== yo).slice(0, n);
  const base = planConocido(texto)?.base || String(texto).trim();
  return barajar(ANGULOS, `${base}${semilla}`).map(([es]) => `${base} ${es}`).filter((x) => norma(x) !== yo).slice(0, n);
}
