# ImaginArt

Tu móvil Android a tu gusto: **temas, fondos de pantalla, iconos, letras y sonidos**, creados de cualquier foto o de
lo que escribas, en la máxima calidad y a la medida de la pantalla de cada móvil. Con las mismas funciones que el resto
de apps de Manager Dev: entrar con Google, solo para personas invitadas, estadísticas y fallos en Manager Dev,
versiones en pruebas y actualizarse desde la propia app. Se compila en tus Macs.

## Qué hace

- **Un tema de una foto, en 5 versiones**: eliges una foto (tuya o de internet) y saca su paleta (da más peso a lo que
  tiene color y a lo que está en el centro: el rojo de un Ferrari, no el gris del asfalto). Salen 5 versiones:
  **Fiel**, **Vivo**, **Noche** (AMOLED), **Pastel** y **Duotono**, cada una con sus colores, un filtro para el fondo,
  un pack de iconos y una letra. Los colores se calculan en OKLCH y se comprueba que el texto se lea bien.
- **Un tema de cualquier idea, en cualquier idioma**: «navidad», «san valentín», «Ferrari 812», «águila real»,
  «Weihnachten», «桜»… Wikidata lo traduce a 16 idiomas y da su foto «oficial», y se busca a la vez en todas las páginas.
  Salen primero las fotos que mejor quedan en tu pantalla (resolución, forma vertical y las «destacadas» de Wikimedia).
- **Lo ves y lo oyes antes de aplicarlo**: la pantalla de inicio y la de bloqueo a la vez, una muestra de la letra, de los
  iconos con tus apps y de los colores, y los sonidos (▶ para oírlos, 🔀 para cambiarlos): se pone el mismo que oyes.
- **Eliges qué cambiar**: al aplicar un tema puedes dejar sin cambiar el fondo, los colores, los iconos, la letra o el
  notificación, el tono o la alarma; y el fondo, solo en inicio, solo en bloqueo o en los dos.
- **Secciones**: Inicio (eventos, creados para ti, galería e inspiración), Crear (desde foto, desde idea o
  personalizado: tú eliges cada color, colección de iconos, estilo, forma, letra y sonido), Fondos, Iconos, Letras y Sonidos.
- **Nada se mueve ni se quita solo**: aplicar un tema no toca dónde están tus apps ni tus widgets. Los iconos se pueden
  poner en el escritorio, en el cajón de aplicaciones o en los dos.
- **Siempre puedes volver a lo original**: el fondo (el que tenías, si Android deja guardarlo, o el de fábrica), los
  iconos, la letra, los colores y los sonidos. Por separado o todo a la vez.
- **Se retroalimenta y crea temas sola** (una vez al día): para los próximos eventos de todo el mundo (Navidad,
  Año Nuevo chino, San Valentín, Ramadán, Holi, Diwali, Halloween, Día de Muertos… 34 en `web/js/eventos.js`), con lo
  que más te gusta (aprende de lo que buscas, ves, guardas y aplicas) y con lo que más se aplica en la galería. Los
  comparte en la galería para que los demás también los usen.
- **Galería de todos**: los temas que crea ImaginArt y los que comparte la gente; los más usados, los nuevos y los que
  más gustan.
- **Copia de seguridad**: tus temas, lo que has aplicado, tus ajustes y lo aprendido, en tu cuenta. En otro móvil se
  recupera al entrar.
- **Por marca y modelo**: sabe qué deja cambiar cada capa (One UI, HyperOS, EMUI, ColorOS, OxygenOS, Pixel…) y lo abre
  (tienda de temas, letra del sistema). El fondo se recorta y escala a la resolución exacta de la pantalla.
- **«Compartir › ImaginArt»** desde la galería o el navegador: un tema de esa foto o de ese texto.

### La pantalla de inicio de ImaginArt

Escritorio con páginas, widgets, barra de abajo y cajón de aplicaciones (deslizando hacia arriba). Todo se añade, mueve y
quita manteniendo pulsado; lo que hay puesto se guarda aparte del tema (`Escritorio` en `InicioActivity.kt`). **«Volver al
inicio de mi móvil»** (en Inicio, en Iconos, en Ajustes y al final del cajón) vuelve de un toque a la que trae el móvil, que
está como se dejó. Android no deja a una app leer ni copiar los widgets de otra pantalla de inicio.

### Cómo cambia cada cosa en Android

| | Cómo |
|---|---|
| Fondo de pantalla | La app lo pone sola (inicio y bloqueo), descargado en su calidad original y recortado a tu pantalla. |
| Colores del sistema | En Android 12 o más (Material You) salen del fondo nuevo. Además, la app y su pantalla de inicio se ponen del color del tema. |
| Iconos | Android no deja a una app cambiar los de otra pantalla de inicio: ImaginArt trae **su propia pantalla de inicio** (funciona en cualquier marca) y también crea **accesos directos** con el icono nuevo en la tuya. Cada app recibe un dibujo de Iconify (las marcas, su logo de Simple Icons); las que no tienen, su propio icono teñido. |
| Letra | En la pantalla de inicio de ImaginArt y en la propia app. Para todo el móvil, abre donde lo deja tu marca (Samsung, Xiaomi, OPPO, vivo, Huawei…). |
| Sonidos | Tono de llamada, notificación y alarma (Android pide «Modificar ajustes del sistema» una vez). |

## De dónde saca el contenido

Todo gratis y sin claves (lista completa, que crece sola con las fuentes de Openverse, en Ajustes › Páginas):
Wallhaven (fondos hasta 8K), Wikimedia Commons, Openverse (Flickr, museos, NASA… 800 millones de obras), NASA,
Art Institute of Chicago, Cleveland Museum of Art, Wikidata (idiomas), Iconify (200.000 iconos), Fontsource y Google
Fonts (1.700 letras) y audio de Openverse y Wikimedia.

Dentro de la app (sin conexión): `web/iconos.json` (1.280 iconos de Phosphor, Material Design Icons, Tabler, Remix, Lucide,
Fluent, Solar —CC BY 4.0, 480 Design— y Simple Icons, sacados de Iconify) y `web/sonidos/` (122 sonidos: 43 de ImaginArt,
hechos con muestras de tonejs-instruments —CC BY 3.0—, y 79 de Android —AOSP, Apache 2.0—).

## Dónde se guarda en la nube (gratis aunque haya muchos temas)

- **Firestore** del proyecto de Manager Dev: solo el tema (unos 2 KB): `imaginArtGaleria/{tema}` (la galería) e
  `imaginArt/{uid}/…` (la copia de cada persona). Las reglas están en `firestore.rules` del repositorio Manager-Dev.
- **Fotos de internet**: no se copian, el tema guarda su dirección. No ocupan nada.
- **Fotos que sube la gente** al compartir un tema: en la rama `galeria` de este repositorio (público), las sube el
  servicio de Manager Dev (`/imaginart/subir`) con su `GITHUB_TOKEN`, que necesita permiso de escritura en
  «Contents» de ImaginArt. GitHub las sirve gratis y no tiene límite de espacio en la práctica.

## Cómo está hecho

| Carpeta | Qué hay |
|---|---|
| `web/` | La pantalla (HTML + JS sin compilar). `color.js` (paleta y 5 versiones), `creador.js` (temas, lo aprendido y crear sola), `fuentes.js` e `idiomas.js` (páginas de contenido), `eventos.js`, `ideas.js` (escenas concretas para cada tema), `iconos.js` (packs), `marcas.js`, `galeria.js` (nube) y `app.js`. |
| `android/` | App Kotlin: WebView con `web/` dentro de la APK y lo nativo: entrar con Google (Credential Manager, o el navegador), fondos, sonidos, iconos y accesos directos, letras, la pantalla de inicio de ImaginArt (`InicioActivity`) y el actualizador. Paquete `com.guillermorc.imaginart`. |
| `.github/workflows/` | `publicar.yml` compila la APK en tus Macs (`mis-macs`) y la publica en Releases (v1.N, en pruebas). `claude.yml` para los encargos a Claude Code. |

## Puesta en marcha (una vez)

1. **Firebase** (proyecto de Manager Dev) › Configuración › Tus apps › Añadir app › Android, paquete
   `com.guillermorc.imaginart`, SHA-1 `09:E1:DC:BC:6A:9A:20:59:AF:6D:19:8B:76:23:45:12:13:85:5A:46` y SHA-256
   `DE:93:94:9B:E6:2C:C9:29:E2:49:06:B5:3B:DD:AD:73:88:1F:4A:25:E4:E9:14:A5:50:88:F0:4C:F5:40:4A:91`. Así se entra
   con Google en el propio móvil; sin esto, se entra por el navegador.
2. Publicar las reglas de `firestore.rules` (Manager-Dev) en Firestore.
3. Que el `GITHUB_TOKEN` de Vercel pueda escribir en ImaginArt (para las fotos de la galería).
4. Invitar a la gente desde Manager Dev (app «ImaginArt»).

## Descargar

<https://manager-dev-actualizaciones.vercel.app/app/imaginart> (para personas invitadas).
