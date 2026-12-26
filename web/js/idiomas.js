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
  'águila real': 'golden eagle', 'aguila real': 'golden eagle', 'búho real': 'eagle owl', 'pavo real': 'peacock', 'tigre blanco': 'white tiger', 'lobo ibérico': 'iberian wolf', 'oso polar': 'polar bear', 'caballito de mar': 'seahorse', 'fuegos artificiales': 'fireworks', 'vía láctea': 'milky way', 'arco iris': 'rainbow', 'campo de lavanda': 'lavender field',
  navidad: 'christmas', 'san valentin': 'valentine love hearts', 'san valentín': 'valentine love hearts', halloween: 'halloween', otoño: 'autumn', otono: 'autumn',
  invierno: 'winter snow', verano: 'summer beach', primavera: 'spring flowers', playa: 'beach', montaña: 'mountain', montana: 'mountain', nieve: 'snow', lluvia: 'rain',
  atardecer: 'sunset', amanecer: 'sunrise', noche: 'night sky', ciudad: 'city skyline', bosque: 'forest', mar: 'sea ocean', flores: 'flowers', gatos: 'cats', perros: 'dogs',
  coches: 'sports cars', 'año nuevo': 'new year fireworks', 'ano nuevo': 'new year fireworks', pascua: 'easter', carnaval: 'carnival', 'dia de muertos': 'day of the dead',
  'día de muertos': 'day of the dead', minimalista: 'minimalist', abstracto: 'abstract', neon: 'neon', neón: 'neon', espacio: 'space galaxy', futbol: 'football', fútbol: 'football',
};
// Para traducir palabra a palabra las frases que no están en Wikidata («gato negro en la nieve»)
const PALABRAS = Object.fromEntries(`gato cat,gatos cats,perro dog,perros dogs,lobo wolf,lobos wolves,zorro fox,leon lion,tigre tiger,aguila eagle,buho owl,caballo horse,caballos horses,oso bear,
ciervo deer,pajaro bird,pajaros birds,mariposa butterfly,ballena whale,delfin dolphin,serpiente snake,dragon dragon,unicornio unicorn,flor flower,flores flowers,rosa rose,rosas roses,arbol tree,arboles trees,
hoja leaf,hojas leaves,bosque forest,selva jungle,montana mountain,montanas mountains,rio river,lago lake,mar sea,oceano ocean,playa beach,isla island,cascada waterfall,desierto desert,cielo sky,nubes clouds,
niebla fog,lluvia rain,tormenta storm,nieve snow,nevado snowy,nevada snowy,hielo ice,fuego fire,agua water,luna moon,sol sun,estrellas stars,estrella star,noche night,atardecer sunset,amanecer sunrise,
invierno winter,verano summer,otono autumn,primavera spring,navidad christmas,ciudad city,calle street,casa house,cabana cabin,castillo castle,puente bridge,faro lighthouse,templo temple,torre tower,
tren train,barco boat,avion airplane,coche car,coches cars,moto motorcycle,motos motorcycles,camino road,paisaje landscape,paisajes landscapes,luces lights,luz light,velas candles,cafe coffee,libro book,libros books,
rojo red,roja red,rojos red,rojas red,azul blue,azules blue,verde green,verdes green,negro black,negra black,blanco white,blanca white,dorado gold,oro gold,rosado pink,morado purple,naranja orange,amarillo yellow,
antiguo vintage,futurista futuristic,oscuro dark,oscura dark,bonito beautiful,abstracto abstract,minimalista minimalist,neon neon,acuarela watercolor,guitarra guitar,musica music,futbol football,espacio space,galaxia galaxy,
ola wave,olas waves,mares seas,rios rivers,lagos lakes,bosques forests,playas beaches,islas islands,cascadas waterfalls,volcan volcano,lava lava,arena sand,dunas dunes,coral coral,peces fish,pez fish,tiburon shark,tortuga turtle,
pulpo octopus,medusa jellyfish,pinguino penguin,elefante elephant,jirafa giraffe,mono monkey,rana frog,abeja bee,colibri hummingbird,loro parrot,cisne swan,pavo peacock,conejo rabbit,ardilla squirrel,panda panda,gorila gorilla,
planeta planet,planetas planets,tierra earth,marte mars,cometa comet,rayo lightning,rayos lightning,arcoiris rainbow,niebla fog,viento wind,escarcha frost,copos snowflakes,otonal autumn,nocturno night,nocturna night,
calavera skull,fantasma ghost,bruja witch,calabaza pumpkin,calabazas pumpkins,vampiro vampire,angel angel,demonio demon,robot robot,guerrero warrior,samurai samurai,caballero knight,espada sword,corona crown,magia magic,
corazon heart,corazones hearts,amor love,beso kiss,boda wedding,fiesta party,globos balloons,regalos gifts,regalo gift,fuegos fireworks,campanas bells,arbolito tree,chocolate chocolate,fresas strawberries,fruta fruit,frutas fruits,
edificio building,edificios buildings,rascacielos skyscraper,iglesia church,catedral cathedral,palacio palace,ruinas ruins,jardin garden,ventana window,puerta door,escaleras stairs,carretera road,puerto harbor,molino windmill,
deportivo sports,deportiva sports,deportivos sports,clasico classic,clasica classic,clasicos classic,carrera race,carreras racing,motor engine,camion truck,bicicleta bicycle,velero sailboat,submarino underwater,helicoptero helicopter,
piano piano,violin violin,bateria drums,microfono microphone,baloncesto basketball,tenis tennis,surf surf,esqui ski,ajedrez chess,videojuegos videogame,anime anime,
turquesa turquoise,gris gray,plata silver,plateado silver,marron brown,violeta violet,pastel pastel,colores colorful,colorido colorful,oscuros dark,claro light,brillante bright,gigante giant,pequeno small,salvaje wild,salvajes wild,
cristal glass,madera wood,marmol marble,metal metal,humo smoke,tinta ink,geometrico geometric,textura texture,fondo background,arte art,cuadro painting,pintura painting,japones japanese,japonesa japanese`
  .split(',').map((x) => x.trim().split(' ')));
const VACIAS = new Set('de del la el los las un una unos unas en con y a al por para sobre bajo entre'.split(' '));
const sinAcentos = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Una frase, palabra a palabra: lo que no se conoce (nombres propios) se queda igual. */
export function porPalabras(texto) {
  const l = String(texto).split(/\s+/).filter(Boolean);
  if (!l.some((w) => PALABRAS[sinAcentos(w)])) return texto;
  return l.filter((w) => !VACIAS.has(sinAcentos(w))).map((w) => PALABRAS[sinAcentos(w)] || w).join(' ');
}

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
  let res = { local: t, ingles: idioma === 'es' ? porPalabras(t) : t, todos: [t] };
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
        const d = await pedirJson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&titles=${encodeURIComponent(`File:${archivo}`)}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=500&iiextmetadatafilter=Artist|LicenseShortName`);
        const p = Object.values(d.query?.pages || {})[0]; const i = p?.imageinfo?.[0];
        if (i && i.width >= 1000) {
          res.imagen = { id: `cm-${p.pageid}`, url: i.url, vista: i.thumburl, ancho: i.width, alto: i.height, titulo: ingles, autor: String(i.extmetadata?.Artist?.value || '').replace(/<[^>]+>/g, '').slice(0, 80),
            licencia: i.extmetadata?.LicenseShortName?.value || 'Libre', enlace: i.descriptionurl, fuente: 'Wikidata · Commons', destacada: true, tam: 'commons' };
        }
      }
    }
  } catch { return res; /* sin conexión: lo escrito, y sin recordarlo, para traducirlo bien la próxima vez */ }
  c[k] = res; guardar();
  return res;
}
