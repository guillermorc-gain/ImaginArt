// Lo que deja cambiar cada marca. Android solo deja a una app cambiar el fondo y los sonidos; los iconos y las letras
// del sistema dependen de la capa de cada marca. ImaginArt cambia todo lo que puede ella sola, y para el resto dice
// dónde está en tu móvil (y lo abre). Los iconos y las letras cambian siempre en la pantalla de inicio de ImaginArt.

export const MARCAS = [
  { id: 'samsung', re: /samsung/i, reloj: 'Mantén pulsada la pantalla de bloqueo y toca el reloj: eliges letra, color y tamaño.', nombre: 'Samsung', capa: 'One UI', solos: false, colores: 'En «Paleta de colores», apágala, vuelve a encenderla y elige la primera',
    letras: 'Ajustes › Pantalla › Tamaño y estilo de fuente › Estilo de fuente (más en Galaxy Store)', iconos: 'Good Lock › Theme Park, o la pantalla de inicio de ImaginArt',
    temas: 'Galaxy Themes', letrasSistema: true, materialYou: 11 },
  { id: 'xiaomi', re: /xiaomi|redmi|poco/i, solos: true, reloj: 'Mantén pulsada la pantalla de bloqueo y elige otro estilo.', nombre: 'Xiaomi', capa: 'HyperOS / MIUI', colores: 'Temas › Fondo y colores (los toma del fondo)',
    letras: 'Temas › Fuentes (o Ajustes › Pantalla › Fuente)', iconos: 'Temas › Iconos, o la pantalla de inicio de ImaginArt', temas: 'Temas', letrasSistema: true, materialYou: 12 },
  { id: 'huawei', re: /huawei/i, reloj: 'Mira en los ajustes de tu móvil, en «Pantalla de bloqueo», o mantenla pulsada.', nombre: 'Huawei', capa: 'EMUI / HarmonyOS', colores: 'Temas › Mis temas › Personalizar',
    letras: 'Temas › Texto', iconos: 'Temas › Iconos, o la pantalla de inicio de ImaginArt', temas: 'Temas', letrasSistema: true, materialYou: 99 },
  { id: 'honor', re: /honor/i, reloj: 'Mira en los ajustes de tu móvil, en «Pantalla de bloqueo», o mantenla pulsada.', nombre: 'Honor', capa: 'MagicOS', colores: 'Ajustes › Pantalla de inicio y fondo › Colores',
    letras: 'Temas › Fuentes', iconos: 'Temas › Iconos', temas: 'Temas', letrasSistema: true, materialYou: 13 },
  { id: 'oppo', re: /oppo/i, solos: true, reloj: 'Mira en los ajustes de tu móvil, en «Pantalla de bloqueo», o mantenla pulsada.', nombre: 'OPPO', capa: 'ColorOS', colores: 'Ajustes › Fondos de pantalla y estilo › Colores del sistema (del fondo)',
    letras: 'Ajustes › Pantalla y brillo › Fuente', iconos: 'Ajustes › Fondos de pantalla y estilo › Iconos', temas: 'Tienda de temas', letrasSistema: true, materialYou: 12 },
  { id: 'realme', re: /realme/i, solos: true, reloj: 'Mira en los ajustes de tu móvil, en «Pantalla de bloqueo», o mantenla pulsada.', nombre: 'realme', capa: 'realme UI', colores: 'Ajustes › Personalizaciones › Colores (del fondo)',
    letras: 'Ajustes › Pantalla y brillo › Fuente', iconos: 'Ajustes › Personalizaciones › Iconos', temas: 'Tienda de temas', letrasSistema: true, materialYou: 12 },
  { id: 'oneplus', re: /oneplus/i, solos: true, reloj: 'Mira en los ajustes de tu móvil, en «Pantalla de bloqueo», o mantenla pulsada.', nombre: 'OnePlus', capa: 'OxygenOS', colores: 'Ajustes › Personalizaciones › Colores (del fondo)',
    letras: 'Ajustes › Personalizaciones › Fuente', iconos: 'Ajustes › Personalizaciones › Iconos', temas: 'Personalizaciones', letrasSistema: true, materialYou: 12 },
  { id: 'vivo', re: /vivo|iqoo/i, reloj: 'Mira en los ajustes de tu móvil, en «Pantalla de bloqueo», o mantenla pulsada.', nombre: 'vivo', capa: 'Funtouch / OriginOS', colores: 'i Theme › Fondos',
    letras: 'i Theme › Fuentes', iconos: 'i Theme › Iconos', temas: 'i Theme', letrasSistema: true, materialYou: 13 },
  { id: 'google', re: /google|pixel/i, solos: true, reloj: 'En «Fondo y estilo» › Pantalla de bloqueo › Reloj.', nombre: 'Google Pixel', capa: 'Pixel', colores: 'Se cambian solos con el fondo (Material You): Fondo y estilo › Colores del fondo',
    letras: 'Android no deja cambiar la letra del sistema en un Pixel: se cambia en la pantalla de inicio de ImaginArt', iconos: 'Fondo y estilo › Iconos temáticos, o la pantalla de inicio de ImaginArt', temas: 'Fondo y estilo', letrasSistema: false, materialYou: 12 },
  { id: 'motorola', re: /motorola|moto/i, solos: true, reloj: 'En «Personalizar» › Pantalla de bloqueo › Reloj.', nombre: 'Motorola', capa: 'Hello UI / My UX', colores: 'Personalizar › Colores (del fondo)',
    letras: 'Personalizar › Fuente', iconos: 'Personalizar › Forma de los iconos, o la pantalla de inicio de ImaginArt', temas: 'Personalizar', letrasSistema: true, materialYou: 12 },
  { id: 'nothing', re: /nothing/i, solos: true, reloj: 'Mira en los ajustes de tu móvil, en «Pantalla de bloqueo», o mantenla pulsada.', nombre: 'Nothing', capa: 'Nothing OS', colores: 'Ajustes › Personalización › Colores (del fondo)',
    letras: 'Solo la pantalla de inicio de ImaginArt', iconos: 'Iconos monocromos de Nothing, o la pantalla de inicio de ImaginArt', temas: 'Personalización', letrasSistema: false, materialYou: 12 },
  { id: 'sony', re: /sony/i, solos: true, reloj: 'Mira en los ajustes de tu móvil, en «Pantalla de bloqueo», o mantenla pulsada.', nombre: 'Sony Xperia', capa: 'Xperia', colores: 'Ajustes › Pantalla › Fondo y estilo', letras: 'Solo la pantalla de inicio de ImaginArt',
    iconos: 'La pantalla de inicio de ImaginArt', temas: 'Fondo y estilo', letrasSistema: false, materialYou: 12 },
  { id: 'asus', re: /asus/i, reloj: 'Mira en los ajustes de tu móvil, en «Pantalla de bloqueo», o mantenla pulsada.', nombre: 'ASUS', capa: 'ZenUI', colores: 'Ajustes › Pantalla › Tema', letras: 'Ajustes › Pantalla › Fuente', iconos: 'Ajustes › Pantalla › Iconos', temas: 'Tema', letrasSistema: true, materialYou: 12 },
];
const OTRA = { id: 'otra', solos: true, reloj: 'Mira en los ajustes de tu móvil, en «Pantalla de bloqueo», o mantenla pulsada.', nombre: 'Android', capa: 'Android', colores: 'Ajustes › Fondo y estilo (en Android 12 o más, los colores salen del fondo)',
  letras: 'Ajustes › Pantalla › Fuente (si tu móvil lo tiene), o la pantalla de inicio de ImaginArt', iconos: 'La pantalla de inicio de ImaginArt', temas: 'Fondo y estilo', letrasSistema: false, materialYou: 12 };

/** La marca de este móvil (de movil() en nativo.js), con lo que se puede cambiar y cómo. */
export function marcaDe(m) {
  const t = `${m?.marca || ''} ${m?.fabricante || ''} ${m?.modelo || ''}`;
  const b = MARCAS.find((x) => x.re.test(t)) || OTRA;
  const v = Number(m?.android?.split?.('.')?.[0] || 0);
  return { ...b, coloresDelFondo: v >= b.materialYou, version: v };
}

/** Qué cambia ImaginArt sola en este móvil y qué hay que tocar en sus ajustes: [{ que, solo, como }]. */
export function queSeCambia(m) {
  const b = marcaDe(m);
  return [
    { que: 'Fondo de pantalla', solo: true, como: m?.bloqueo === false ? 'En la pantalla de inicio (este móvil no deja poner otro en la de bloqueo)' : 'En la pantalla de inicio y la de bloqueo, recortado a tu pantalla' },
    { que: 'Colores del sistema', solo: b.coloresDelFondo, como: b.coloresDelFondo ? `Los toma del fondo nuevo (${b.capa}). ${b.colores}` : b.colores },
    { que: 'Iconos', solo: m?.esInicio, como: m?.esInicio ? 'Ya usas la pantalla de inicio de ImaginArt' : `Con la pantalla de inicio de ImaginArt. En tu ${b.nombre}: ${b.iconos}` },
    { que: 'Letra', solo: m?.esInicio, como: `En la pantalla de inicio de ImaginArt. ${b.letrasSistema ? `Para todo el móvil: ${b.letras}` : b.letras}` },
    { que: 'Sonidos', solo: true, como: 'Llamadas, notificaciones y alarma (Android pide permiso una vez)' },
  ];
}
