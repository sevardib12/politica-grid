# Urna

Urna reúne tres juegos de trivia sobre la política colombiana en una sola aplicación. La página principal (`#/`) es un menú tipo acordeón: una tarjeta por juego (solo una abierta a la vez) con su reto diario, su partida libre y sus reglas. La barra superior solo trae el logo con «Urna» (vuelve al menú) y el botón de Estadísticas, que abre las de los tres juegos desde cualquier pantalla. El logo está en `public/urna-logo.png`; los íconos de la app (`public/icons/`) y el favicon (`public/favicon.png`) se generaron de ese mismo archivo, sobre fondo blanco.

- **Política Grid**: cuadrícula 3×3 de los años 80 a 2026, inspirada en *Futbol 11 Grid* e *Immaculate Grid*.
- **Política Top 10**: listas de 10 o 5 filas (los últimos presidentes, los más votados, los ministros…), inspirada en *Futbol 11 Top 10* / *Football Tenable*. Ver [Política Top 10](#política-top-10).
- **Arma el Gabinete**: llenar las 24 sillas del gobierno (con los 18 ministerios) con políticos de los partidos que sortea una ruleta. Ver [Arma el Gabinete](#arma-el-gabinete).

Todo corre en el cliente: sin backend, con estadísticas y racha diaria en `localStorage`.

Se puede **instalar como app** desde el navegador del celular y vuelve a abrir sin conexión (`public/manifest.webmanifest` e `public/sw.js`: la red primero y la copia guardada si no hay señal). El service worker solo se registra en la versión compilada (`npm run build`), no en `npm run dev`.

**Stack:** React 19 + Vite + TypeScript + Tailwind CSS v4 (modo oscuro) + `lucide-react`, con la fuente Archivo de Google Fonts.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc -b && vite build
npm run validate   # valida la base de datos y el generador de tableros (Grid)
npm run simulate   # simula partidas contra el motor del juego (Grid)
npm run validate:top10  # valida las 59 listas de Top 10 y prueba la coincidencia de nombres
npm run validate:gabinete  # prueba Arma el Gabinete: sorteo, reto diario, reglas y fotos del juego
npm run validate:reloj  # prueba los relojes de los tres juegos: turnos, jugadas tardías y página congelada
npm run fotos      # descarga de Wikimedia Commons retratos de los políticos a public/politicians/
npm run logos      # descarga logos de partidos a public/parties/
npm run creditos   # busca autor y licencia de cada foto y logo (después de fotos o logos)
npm run congreso   # baja de Congreso Visible los listados y perfiles de congresistas (scripts/.cache/cv/)
npm run congreso:generar  # cruza esos perfiles con la base y reescribe records/congresistas.ts
```

## Diseño: «Noche electoral»

El escenario es el estudio de una noche de elecciones y lo que se juega se ve como papel electoral. El diseño de referencia (guía de estilo y pantallas) está en un lienzo de Claude Design, en la página «Rediseño · Noche electoral».

- **Color** (`src/index.css`, `@theme`): azul noche `ink` #080D1E, superficies `panel` #0F1830, `line` #263559, oro `gold` #FFCD1C para la acción y azul `cyan` #6B8DFF para tiempo y pistas. El papel (`papel` #F4F0E6, `tinta` #101632, `tinta-2`, `tinta-azul`, `tinta-roja`) se usa para el tarjetón de Grid, el boletín de Top 10, la papeleta del reto diario y las sillas ocupadas del Gabinete. Los grises `slate` están ajustados hacia el azul.
- **Firma**: la franja tricolor 2 : 1 : 1 (`<Franja />`), arriba de la barra, en los papeles y en las ventanas.
- **Letra**: Archivo, de Google Fonts, con eje de ancho. `font-display` la usa condensada, en negrita y mayúsculas para títulos y cifras del marcador.
- **Piezas comunes**: `btn-primary`, `btn-secondary`, `btn-tinta`, `tag`, `etiqueta`, `papel` y `tachado` (utilidades en `src/index.css`); `Marcador`, `Cifra`, `Sello`, `Chip` y `Segmented` (`src/components/ui.tsx`); `Papeleta`, `PanelLibre`, `Ayuda` y `EstadoReto` (`src/components/MenuPiezas.tsx`).
- **Grid en celular**: volver, título y marcador van en dos filas y las reglas quedan debajo, para que el tablero entero quepa en la primera pantalla (a 375 × 812). Los encabezados usan Archivo condensada en vez de letra más chica (mínimo 10,5 px), y el aviso de acierto o fallo flota abajo sin mover el tablero.
- **Fondo de Arma el Gabinete**: una ilustración nocturna de la fachada de la Casa de Nariño (`public/fondos/casa-de-narino.webp`, 2000 × 1800), centrada arriba, detrás del contenido. Llegó desde el lienzo de Design; su origen y licencia no están verificados, así que conviene confirmarlos antes de publicar en otro lugar.

## Rutas

La ruta vive en el hash, sin servidor ni router (`src/routing/route.ts`). El menú arma la URL con lo que elijas y el juego arranca la partida directamente; una URL escrita a mano funciona igual.

| Ruta | Parámetros (todos opcionales) |
| --- | --- |
| `#/` | Menú principal. Cualquier ruta desconocida también lleva aquí. |
| `#/creditos` | Fuentes, créditos, aviso no oficial y privacidad (`CreditosScreen.tsx`). El pie de todas las pantallas enlaza aquí. |
| `#/grid` | `reto=diario` · `tiempo=0\|90\|60\|40` (segundos por turno) · `dificultad=easy\|normal\|hard\|legend` (sin efecto en el reto diario, que fija la suya cada día) |
| `#/top10` | `reto=diario` · `categoria=aleatoria\|cargos\|congreso\|alcaldias\|presidenciales` · `modo=normal\|contrarreloj` · `jugadores=1\|2` |
| `#/gabinete` | `reto=diario` · `temporizador=cronometro\|turno\|contrarreloj` · `dificultad=normal\|dificil` |

Un parámetro ausente o inválido se reemplaza por el valor por defecto (`DEFAULT_SETTINGS`: Grid sin tiempo y Normal; Top 10 aleatoria, normal, un jugador; Gabinete con cronómetro y Normal), así que `#/grid` a secas abre una partida libre. Dentro de una partida, «← Cambiar juego» vuelve al menú.

## Política Grid: cómo se juega

Cada casilla cruza el criterio de su fila con el de su columna (p. ej. *Senador/a* × *Partido Liberal*). Hay que ubicar un político distinto que cumpla ambos en cada una de las 9 casillas.

| Opción | Valores |
| --- | --- |
| **Modo** | **Búsqueda libre**: 9 casillas abiertas, buscador con autocompletado (debounce, sin tildes) y 9 intentos en total. |
| **Temporizador** | Sin tiempo, 90 s, 60 s, 40 s **por turno**. Si se acaba, termina la partida. |
| **Dificultad** | **Fácil**: ≥ 7 políticos válidos por casilla. **Normal**: 4 a 8. **Difícil**: criterios de nicho (circunscripción de Cámara, comisiones, asambleas, década exacta) con varias casillas de 2 o 3 opciones. **Leyenda**: 1 o 2 respuestas por casilla en toda la base de datos. |
| **Reto diario** | Mismo tablero para todos cada día (semilla = fecha). La dificultad depende del día de la semana; solo cuenta el primer intento. |

Al terminar (victoria, tiempo, errores o intentos) se puede tocar cualquier casilla para ver el **solucionario**: todos los políticos que cumplían el cruce y qué cargos o partidos los validaban.

Decisiones de diseño donde el enunciado dejaba margen:

- Un político repetido en la búsqueda libre no gasta intento.
- La racha diaria cuenta días consecutivos con el reto diario **ganado**.

## Estructura

```
src/
  data/
    types.ts            interfaz Politician y vocabularios cerrados (partidos, ministerios…)
    builder.ts          build() y d(): fichas compactas → Politician completo y estricto
    records/*.ts        los políticos, por grupo (presidencia, congreso, mesas, territorial, gabinete, ministros, administrativos, regional, congresistas)
    politicians.ts      POLITICIANS (2.445 políticos), POLITICOS_TABLERO (384) y comprobación de ids únicos
    parties.ts          catálogo de partidos: id, nombre oficial, sigla, colores y logo
    partyLogos.ts       GENERADO por `npm run logos` (no editar a mano)
    partyColors.ts      color del partido principal para los bordes de los avatares
    photos.ts           GENERADO por `npm run fotos` (no editar a mano)
    creditos.ts         GENERADO por `npm run creditos`: autor y licencia de cada foto y logo
    top10Types.ts       Top10Challenge / Top10Item
    top10Lists.ts       TOP10_LISTS: reúne las listas de top10/
    top10/*.ts          las listas por grupo (cargos-*, votos, presidenciales)
  top10/                motor de Política Top 10 (match, engine, daily, stats, share, people)
  utils/
    criteria.ts         catálogo de criterios (fila/columna) y redundancias
    gridGenerator.ts    generador de tableros + validación de solución
    matching.ts         emparejamiento bipartito (algoritmo de Kuhn)
    reloj.ts            reloj de las partidas: no depende de la hora del equipo
    rng.ts, text.ts, search.ts, color.ts
  game/
    engine.ts           reducer puro de Búsqueda libre
    useGame.ts          hook (temporizador, ubicación automática, avisos)
    stats.ts, share.ts  estadísticas, racha diaria, texto compartible
  routing/
    route.ts            ruta en el hash: parseHash, routeHash, navigate y useRoute
    settings.ts         ajustes de partida libre de cada juego y sus valores por defecto
  stats/                estadísticas de los tres juegos compartidas por todas las pantallas (StatsProvider, useStats)
  components/           pantallas y piezas de interfaz (MenuScreen y GameCard: el menú; *Setup: lo que se despliega en cada tarjeta)
scripts/
  validate.ts           comprueba la base de datos y 300 tableros por dificultad
  simulate.ts           simula partidas completas contra el motor
  validate-top10.ts     comprueba las listas de Top 10 (estructura, orden, aliases) y el motor de nombres
  validate-reloj.ts     comprueba los relojes de los tres juegos
  fetch-official-photos.mjs   descarga retratos a public/politicians/ (npm run fotos)
  fetch-creditos.mjs          autor y licencia de fotos y logos (npm run creditos)
  fetch-party-logos.mjs       descarga logos a public/parties/ (npm run logos)
public/
  politicians/          retratos locales ({id}.jpg|png)
  parties/              logos locales ({id}.png)
```

## Motor de tableros

`generateBoard(dificultad, semilla)` elige 3 criterios de fila y 3 de columna con un muestreo constructivo sobre una matriz precalculada de intersecciones, y **solo devuelve un tablero si existe una asignación de 9 políticos distintos que llene las 9 casillas** (emparejamiento bipartito). Nunca hay tableros sin solución.

- Evita cruces redundantes: un criterio que implica a otro (*Senador/a* ↔ *Presidente/a del Senado*, *Alcalde/sa de Cali* ↔ *Alcalde/sa*, …) no se cruza con él.
- Varía los tableros: al menos 3 categorías distintas, sin tres décadas en un mismo eje, sin más de dos décadas en total.
- `npm run validate` genera 300 tableros por dificultad y comprueba rangos de respuestas, existencia de solución y que la solución guardada sea válida; todo corre en menos de 1 ms por tablero.

## Datos

La base tiene **2.445 políticos**: las 154 fichas originales, hechas a mano; 353 fichas agregadas en bloque (ver [Fichas regionales](#fichas-regionales)), de las que 111 también generan tableros; 102 fichas de ministros (ver [Fichas de ministros](#fichas-de-ministros)); 17 de directores de departamentos administrativos (ver [Fichas de directores](#fichas-de-directores)); 1.717 congresistas de 1998 a 2030 (ver [Fichas de congresistas](#fichas-de-congresistas)); 68 ministros de 1978 a 2018 con militancia documentada, 22 de Hacienda y de Gobierno/Interior y 46 de las otras 13 carteras (ver [Correcciones de partido](#correcciones-de-partido)); 19 personas del M-19 (`records/m19.ts`): senadores y representantes de 1991 y 1994, y constituyentes de 1991, tomados de las tablas de Wikipedia y de la lista de Semana (los nombres incompletos y las homonimias se omiten, y el género de estas fichas es `Sin dato`, porque la fuente no lo dice); y 15 figuras de la UP, el Partido Comunista y Progresistas (`records/up.ts`, ver [Correcciones de partido](#correcciones-de-partido)). De todas, 384 generan tableros y 2.061 valen solo como respuesta (`perfil_regional`). Las 154 originales siguen el esquema multidimensional pedido (identificación, partidos, Congreso, poder territorial, carrera presidencial, ejecutivo/diplomacia/control, décadas e hitos), más `presidente` y `vicepresidente` en la carrera presidencial.

Cobertura de los criterios de nicho (políticos por criterio):

| Criterio | Políticos |
| --- | --- |
| Presidentes de comisión | I: 7 · II: 4 · III: 4 · IV: 2 · V: 7 · VI: 2 · VII: 3 · Acusaciones: 2 |
| Vicepresidentes de la mesa directiva | 13 (Senado 2020-2026, Cámara 2014-2019 y 2022-2023, según la ficha) |
| Presidentes del Senado / de la Cámara | 25 / 18 (Senado completo desde 2001 salvo Valencia Cossio y Pinedo Vidal) |
| Circunscripción de Cámara | Bogotá 18 · Antioquia 8 · Valle 6 · Cundinamarca 5 · Norte de Santander 3 · Córdoba 3 · Caldas 3 · el resto 1-2 |

Cómo se compilaron y qué esperar:

- Se escribieron a partir de conocimiento general y se **contrastaron con Wikipedia** (fichas individuales, listas de presidentes del Senado y de la Cámara y las elecciones de 2026) en noviembre de 2026. En esa pasada se corrigieron varios datos (lugares de nacimiento, cargos, partidos). La ampliación de noviembre de 2026 (`records/mesas.ts`) añadió presidentes de comisión, vicepresidentes y representantes con su circunscripción a partir de las fichas y de notas de prensa sobre la instalación de las comisiones.
- **Criterio editorial: ante la duda, el dato se omite.** El juego prefiere dejar fuera una respuesta correcta antes que validar una falsa. Por eso algunas fichas son parciales y algunos criterios de nicho tienen pocos políticos.
- `region_origen` es la región del **lugar de nacimiento** según la ficha (p. ej. Roy Barreras nació en Bogotá aunque su carrera sea vallecaucana). Cuando la ficha no lo consigna vale `'Sin dato'`: esa ficha no entra en ningún criterio de origen.
- Las presidencias de comisión se tomaron de la elección de la mesa directiva de cada legislatura; no se cubrieron todos los años (hay datos de 2013-14, 2018-19, 2020-2026).
- «Militó en 3 o más partidos» se deriva automáticamente de `partidos`; el primer partido de la lista es el principal (color del avatar).
- «Gabinete de X» incluye ministros y altos consejeros o directores de departamento administrativo cuando la ficha lo indica. Desarrollo Económico y Comercio Exterior cuentan como `Comercio`; Comunicaciones, como `TIC`; Gobierno, como `Interior`.
- Pendientes conocidos: los presidentes de comisión de 2026-2027 de las Comisiones III y IV del Senado (Sara Castellanos, Liliana Benavides), VI (Carlos Guevara) y varias de la Cámara (Uscátegui, Jay-Pang, Cuello, Bermúdez, Salazar) no se agregaron porque no hallé fichas verificables; tampoco los presidentes de la Cámara Carlos Cuenca (2019-20), Augusto Posada y Carlos Alberto Zuluaga, ni los del Senado Fabio Valencia Cossio y Miguel Pinedo Vidal.
- Ocho fichas de representantes (`'Sin dato'`) tienen solo circunscripción, partido y comisión: faltan su lugar de nacimiento y su trayectoria previa.

### Fichas regionales

`records/regional.ts` agrega **353 personas** (gobernadores, alcaldes de capitales y concejales):

| Cargo | Alcance | Fuente |
| --- | --- | --- |
| Gobernadores | Los 32 departamentos, elegidos en 2011, 2015, 2019 y 2023 (periodos 2012–2027) | Wikipedia (es): «Elecciones regionales de Colombia de 2011/2015/2019/2023» |
| Alcaldes de capitales | Las 30 capitales con alcalde propio y Bogotá, mismas elecciones | Ídem (en San Andrés el gobernador hace de alcalde) |
| Concejales | Bogotá 2020–2023 y 2024–2027 · Medellín 2024–2027 · Barranquilla 2020–2023 y 2024–2027 · Cali 2024–2027 | Anexos del Concejo de Bogotá, «Concejo de Medellín», «Concejo de Barranquilla» y elecciones locales de Barranquilla 2023 (Wikipedia); sitio oficial del Concejo de Cali |

**Todos sus cargos.** Además del cargo por el que entraron, cada ficha se completó con la ficha (infobox) de su artículo de Wikipedia (98 personas) y con su perfil en Congreso Visible (Uniandes; 20 personas, aceptado solo si coincide el lugar de algún cargo, la circunscripción o el departamento de nacimiento, para no confundir homónimos). Se cuentan Senado y Cámara (con circunscripción), gobernaciones, alcaldías y concejos de las ciudades del vocabulario, asambleas, ministerios (con el gobierno según la fecha), embajadas y órganos de control, y las décadas de cada cargo. 105 fichas ganaron cargos; por ejemplo, Rodrigo Villalba Mosquera quedó como alcalde de Neiva, representante, ministro de Agricultura de Pastrana, senador y gobernador del Huila. «Guido Echeverry» y «Guido Echeverri» (dos grafías en las tablas) se unieron en una sola ficha.

**Cuáles generan tableros.** Las 111 personas con artículo en Wikipedia o que pasaron por el Congreso o un ministerio entran en `POLITICOS_TABLERO` como cualquier otra ficha. Las 242 restantes (sobre todo concejales sin trayectoria documentada) llevan `perfil_regional: true`: **valen como respuesta correcta**, salen en el buscador y al final del solucionario, pero no generan ni calibran tableros, para que un tablero «Fácil» no dependa de nombres que casi nadie conoce. Aun así suman respuestas aceptadas: unas 18 por tablero fácil, 6–7 por normal o difícil y casi 1 por leyenda (`npm run validate`).

Criterios de rigor:

- **Partido**: el de la tabla de resultados solo si es un único partido del catálogo (una coalición de varios queda vacía), más los que registran el infobox de Wikipedia o Congreso Visible.
- **Origen** (lugar de nacimiento): solo si lo da el artículo de Wikipedia o Congreso Visible; si no, `'Sin dato'`.
- **Género**: del artículo cuando existe; si no, del nombre de pila, con los casos dudosos verificados uno a uno.
- Dos fichas existentes se completaron: Elsa Noguera (gobernadora del Atlántico 2020–2023) y José Octavio Cardona (alcalde de Manizales 2016–2019).
- Erratas de Wikipedia corregidas con otra fuente: «Freddy de Jesús Varón Orozco» (Barranquilla 2020–2023) es Barón Orozco, como en la lista de 2024 con votos de la Registraduría.

No incluye: encargados ni gobernadores o alcaldes de elecciones atípicas; alcaldes de municipios que no son capital; concejales de Medellín y Cali 2020–2023 (Wikipedia solo da el más votado de cada partido).

### Fichas de ministros

`records/ministros.ts` agrega **102 personas**: los ministros de las listas Top 10 (Hacienda, Interior, Defensa, Relaciones Exteriores, Educación, Salud, Comercio, Transporte, Ambiente, Trabajo, Minas, Justicia, Agricultura, Vivienda y TIC) que no estaban en la base, más las ministras del Deporte y de Ciencia del gabinete actual. Con ellas, cada cartera pasó de 1–10 a 9–18 ministros en la base, y los criterios «Ministro/a de…» dejan de depender de unos pocos nombres. Se añadió el gobierno **De la Espriella** (7 de agosto de 2026): su gabinete tiene 20 personas.

- **Cartera, periodo y gobierno**: salen de la lista Top 10 de esa cartera (a su vez de la tabla de Wikipedia del ministerio); el gobierno de una cartera nunca se deduce del año.
- **Artículo de Wikipedia**: se busca por nombre y solo se acepta si menciona la cartera y Colombia. De su ficha (infobox) salen los cargos adicionales (Congreso, gobernaciones, alcaldías, concejos, otras carteras, embajadas, órganos de control), el partido y el lugar de nacimiento. Congreso Visible se usa solo para quien pasó por el Congreso y con verificación (cuatro fichas).
- **No cuentan**: encargados e interinos (p. ej. un «Gobernador ad hoc» o una alcaldesa encargada), viceministros, directores, rectores y altos consejeros. El gobernador de Cundinamarca designado por el presidente en 2015 (Guillermo Rivera) se omitió.
- **Género y origen**: del artículo; donde no hay lugar de nacimiento queda `'Sin dato'`.
- **Fichas existentes corregidas**: Elsa Noguera fue ministra de Vivienda con Santos (no con Duque) y hoy de Transporte; Ordóñez, Lara Restrepo, Beltrán y Paola Holguín entran al gabinete De la Espriella; Ordóñez y Noguera suman el partido que registra la tabla del gabinete.
- **Homónimos**: «Mauricio Santamaría Salamanca» (ministro de Salud 2010–2012) se confundía con Mauricio Cárdenas Santamaría; la lista Top 10 ahora usa su nombre completo.
- **Fuera del esquema**: las carteras de Cultura, Deporte, Ciencia e Igualdad no son criterios; sus titulares actuales solo cuentan para «Gabinete de De la Espriella».
- **Fotos**: las fichas nuevas aún no tienen foto (Wikimedia limita la descarga); `npm run fotos` las toma cuando se pueda.

### Fichas de directores

`records/administrativos.ts` agrega las personas que dirigieron el DAPRE, el DNP, el DANE o Prosperidad Social, y un vicepresidente, que no estaban en la base. El cargo y el periodo vienen de la tabla de directores de cada departamento en Wikipedia; el partido, el lugar de nacimiento y el género, del artículo de cada persona. Quien no tenía un artículo verificable (o cuyo artículo era de otra persona homónima) no entra.

- `ejecutivo.departamentos_administrativos` guarda el departamento (`DAPRE`, `DNP`, `DANE`, `Prosperidad Social`). Son datos descriptivos: el juego «Arma el Gabinete» no restringe los cargos.
- `presidente` y `vicepresidente` en `ejecutivo` se rellenan desde `presidencial` en `build()`; no se escriben dos veces.
- Quedan fuera los directores sin artículo verificable: Nhora Mondragón, Juan Manuel Alvarado, Mauricio Perfetti, Esteban Piedrahíta, Hernando José Gómez, Carolina Rentería, entre otros. Y Víctor Manuel Muñoz (DAPRE 2021–2022) y Santiago Montenegro (DNP): el artículo que aparece con su nombre no es el de esa persona. Por eso son 17 fichas y no 20.
- Los ministros que dirigieron un departamento (por ejemplo, Susana Correa, Laura Sarabia, Mauricio Lizcano) ya estaban en la base y se etiquetan con sus cargos.

### Correcciones de partido

`records/correcciones.ts` corrige el partido de fichas que ya existían, cada corrección con su fuente. Se aplica en `politicians.ts` después de construir todas las fichas, así que no toca los archivos generados y sobrevive a una nueva descarga. Si una corrección apunta a un id que no existe, la base no carga.

Las reglas:

- **Militancia, no gobierno.** El partido de un ministro es el suyo, no el del presidente al que sirvió. Se revisaron los 27 ministros que tenían solo el partido de su presidente: los 12 dudosos (técnicos, sobre todo) se cotejaron con la ficha de su artículo de Wikipedia. Nueve coincidían; se corrigieron Irene Vélez (Pacto Histórico, no Colombia Humana), Germán Ávila (fue secretario general del Polo) y Omar Andrés Camacho (también Colombia Humana).
- **Coaliciones.** Quien llegó al Congreso en una lista de coalición conserva su partido de origen. Congreso Visible registra la lista («Pacto Histórico Coalición», «Alianza por Colombia», «Coalición Cambio Radical – Alma»…), no el partido, así que esas fichas quedaban sin partido o en el de la lista. Con la lista oficial de senadores 2026–2030 (senado.gov.co), que da el partido de cada uno, se corrigieron 16 senadores: Luis Carlos Rúa, Wilder Escobar y Gustavo Moreno pasan a ASI; Aída Avella suma la Unión Patriótica; Carlos Benavides, el Polo; Alex Flórez, Pedro Flórez y Ferney Silva, Colombia Humana; Martha Peralta queda solo en MAIS; y otros siete reciben el partido que no tenían (Pedraza, Villalba, Padilla, Enríquez y tres de Cambio Radical).
- **El Pacto Histórico ya es un partido.** El Polo, la UP y el Partido Comunista se fusionaron en él en 2025, Progresistas se sumó en diciembre de 2025 y Colombia Humana en marzo de 2026 (Wikipedia: «Pacto Histórico (coalición política)»). Por eso quien viene de esos partidos y está hoy en el Pacto lleva los dos partidos: Avella, Benavides, los Flórez y Silva conservan el Pacto junto al de origen. Lo mismo para 8 congresistas de 2022 que Wikipedia da como avalados por Colombia Humana (Gloria Flórez, Isabel Zuleta, Esmeralda Hernández, Agmeth Escaf, María Fernanda Carrascal, Jorge Bastidas, Carmen Ramírez Boscán) o por el Polo (Robert Daza). También para los dirigentes de la UP y del PCC que estaban solo en el Pacto (Gabriel Becerra, Jahel Quiroga, Heidy Sánchez, María Eugenia Londoño). Y para los militantes cuyo artículo registra el Pacto: Gloria Inés Ramírez, Germán Umaña, Germán Ávila, Ricardo Bonilla, Cielo Rusinque y Guillermo Alfonso Jaramillo. No cuenta quien salió del partido antes de la fusión (Ángela María Robledo, Antonio Navarro, Jorge Robledo), ni el MAIS, que no se fusionó. Hay 39 personas con el Pacto y su partido de origen; antes eran 15.
- **Unión Patriótica y Partido Comunista.** `records/up.ts` agrega 14 figuras históricas, cada una con el artículo de Wikipedia que la respalda: Bernardo Jaramillo Ossa, Jaime Pardo Leal, Manuel Cepeda Vargas, Leonardo Posada, Pedro Luis Valencia, Henry Millán, José Antequera, Braulio Herrera, Diego Montaña Cuéllar, Gilberto Vieira, Alfredo Vázquez Carrizosa, Jaime Caycedo, Patricia Ariza y Antonio Quiroz. Entra también quien el artículo llama aliado de la UP aunque no militara en ella (Vieira). Octavio Sarmiento, que estaba sin partido, pasa a la UP y al Partido Liberal. La UP tiene ahora 25 personas, antes 6; el Partido Comunista Colombiano y Progresistas son partidos nuevos en el catálogo (12 y 4 personas). Progresistas reúne el movimiento de Petro de 2011 (Petro, Guillermo Alfonso Jaramillo, Hollman Morris, que se agrega) y el partido de María José Pizarro de 2025. Los dos partidos nuevos se dibujan con su escudo de sigla hasta que se descarguen sus logos (`npm run logos`).
- **Ministros que faltaban.** `records/ministros-tablas.ts` agrega 6 ministros de Hacienda (la tabla del ministerio en Wikipedia trae el partido de cada uno desde 1982) y 16 de Gobierno/Interior (el anexo de ministros da nombre y periodo; el partido sale del artículo de cada persona). Solo entra quien tiene partido documentado; quedan fuera los interinos (Héctor Riveros), quien no tiene artículo (Rosa Yolanda Villavicencio) y quien no tiene partido en su artículo (María Fernanda Suárez). Carlos Holguín Sardi y Fabio Valencia Cossio ganan su paso por Interior.
- **Las otras 13 carteras (1978–2018).** Las tablas de ministros de Wikipedia de Defensa, Relaciones Exteriores, Justicia, Educación, Trabajo, Minas y Energía, Agricultura, Ambiente, TIC, Vivienda, Transporte, Salud y Comercio dan 215 nombramientos. De las personas que no estaban en la base se leyó el artículo con la API de Wikipedia: la ficha (infobox) da el partido, el lugar de nacimiento y otros cargos (Congreso, gobernaciones, alcaldías, embajadas, órganos de control), y la primera frase da el género («es un economista», «es una política»). Entran 46 con partido documentado, entre ellos Rodrigo Lara Bonilla, Enrique Parejo, Alfonso Gómez Méndez, Diego Uribe Vargas, Augusto Ramírez Ocampo, Olga Duque de Ospina, Carlos Rodado Noriega, Amylkar Acosta y Sergio Díaz-Granados. Quedan fuera 45 cuya ficha no registra partido (técnicos, diplomáticos como María Emma Mejía o Carolina Barco, y casi todos los militares de Defensa: Camacho Leyva, Vega Uribe, Samudio, Tapias, Padilla de León…) y 31 sin artículo o cuya búsqueda solo dio otra persona. Otros 17 ministros que ya estaban en la base ganan la cartera o el gobierno que les faltaba (Fernando Carrillo y Andrés González en Justicia, Guillermo Perry y Federico Renjifo en Minas, Juan Camilo Restrepo en Minas, Alfonso López Caballero en Agricultura, Juan Lozano en Ambiente…), y María Fernanda Campo, Santiago Rojas y Sandra Suárez, el partido que registra la tabla de su ministerio. Las carteras antecesoras cuentan como la actual: Comunicaciones como TIC, Obras Públicas como Transporte, Comercio Exterior y Desarrollo Económico como Comercio, Protección Social como Salud, y Ambiente, Vivienda y Desarrollo Territorial (2003–2011) como Ambiente y Vivienda; Interior y de Justicia (2003–2011) cuenta solo como Interior.
- **Duplicado.** Álvaro Leyva estaba dos veces (como ministro y como constituyente del M-19). Quedó una ficha, con la AD M-19, la Constituyente de 1991 y su paso por Minas con Betancur.
- **Más duplicados (diciembre de 2026).** Otras cinco personas estaban dos veces, porque Congreso Visible las registra con otro nombre: Pablo Catatumbo (Jorge Torres Victoria), Marta Lucía Ramírez («Ramírez de Rincón»), Amylkar Acosta («Amilkar David»), Samuel Arrieta («Buelvas» y «Vuelvas») y José Gonzalo Gutiérrez Triviño. Este último tenía dos perfiles; [La Silla Vacía](https://www.lasillavacia.com/silla-nacional/el-tarjeton-a-la-camara-por-bogota/) confirma que el senador de 2007 y el representante de después de 2010 son el mismo, y como su padre se llama igual, el periodo 2002–2006 en la Cámara se omite. Las equivalencias están en `MISMA_PERSONA` y `UNIR_PERFILES` (`scripts/congreso-visible-generar.ts`), así que sobreviven a una nueva descarga. `npm run validate` falla si aparecen dos fichas que parecen la misma persona; los homónimos ya revisados están en `DISTINTAS`.

**Pendiente** (no se hizo por falta de una fuente que dé el partido de origen o la militancia en lote):

- Cámara 2022–2026 y 2026–2030, y Senado 2022–2026: los elegidos en la lista del Pacto Histórico que no se nombraron arriba siguen solo en el Pacto (85 fichas), y los de otras coaliciones, sin partido. La página de la Cámara no publica la lista con partidos, y Wikipedia da la lista de elección, no el partido de origen. La tabla del Pacto en Wikipedia sí trae el partido de cada uno (Sandra Jaimes, Catalina Pérez, David Toro, Susana Gómez…), pero esa parte de la página no se pudo leer textualmente.
- UP: Pedro Nel Jiménez y Octavio Vargas Cuéllar (congresistas asesinados; sin artículo, y no consta de qué cámara eran), Hernán Motta (sin artículo), Iván Márquez e Imelda Daza (no se leyeron sus artículos), y las víctimas que solo aparecen en la parte de la página de la UP que no se pudo leer textualmente.
- Ministros anteriores a las tablas: la de Trabajo empieza en 2011, la de Salud en 2002, la de TIC en 2010, la de Vivienda en 2011, la de Transporte en 1992 y la de Comercio en 1991. Faltan los titulares de Trabajo y Seguridad Social, Salud, Comunicaciones, Obras Públicas y Desarrollo Económico de 1978 a esos años; Wikipedia no tiene un anexo con ellos.
- Los 31 ministros de 1978–2018 sin artículo en Wikipedia (Nazly Lozano, Mariana Uribe de Eusse, Carlos Ronderos, Morris Harf…) y los 45 cuyo artículo no da partido: hay que buscar su militancia en otra fuente.
- Superintendentes: el esquema aún no tiene ese cargo y no hay una lista con militancia (la página de la Superintendencia de Industria y Comercio en Wikipedia ni siquiera lista a sus superintendentes).

### Fichas de congresistas

`records/congresistas.ts` agrega **1.717 congresistas** que faltaban: 629 senadores y 1.215 representantes a la Cámara (127 estuvieron en ambas corporaciones), de los cuatrienios 1998–2002 a 2026–2030, tomados de [Congreso Visible](https://congresovisible.uniandes.edu.co) (Uniandes). Se detectó al notar que Rafael Nieto Loaiza (senador 2026–2030 por el Centro Democrático) no se podía responder: la base tenía solo 169 de las 1.889 personas que pasaron por el Senado o la Cámara según Congreso Visible entre 1998 y 2026. Ahora hay 761 senadores y 1.328 representantes en total (antes, 128 y 112); los senadores del Centro Democrático pasan de unos 15 a 57.

- **Cómo se hizo**: `npm run congreso` baja los listados de Cámara y Senado de cada cuatrienio y el perfil de cada persona (1.889 perfiles, con 3 conexiones y pausas entre peticiones; reanuda si se corta). `npm run congreso:generar` cruza cada perfil con las fichas escritas a mano por nombre (palabras en común, sin tildes) y reescribe `records/congresistas.ts`; se puede repetir cuando cambie el Congreso (con `-- --listados` se vuelven a bajar los listados). Si hay un homónimo (otro género o, con solo dos palabras en común, otra región) se crea una ficha aparte.
- **Qué lleva cada ficha**: nombre, género y lugar de nacimiento (si el perfil lo trae; si no, `'Sin dato'`: 440 fichas), el partido que las avaló en cada periodo, Senado o Cámara con la circunscripción territorial (`departamentos_camara`; las curules especiales e internacionales no suman departamento), las décadas de sus periodos y, cuando el texto de su trayectoria pública encaja con el vocabulario, alcaldías, gobernaciones, concejos, asambleas, ministerios y embajadas (116 fichas). Los nombres sin tilde (`Angel`, `Fernandez`) la recuperan si otra ficha la trae; se quitó la tilde de más de «Luís».
- **Partidos**: solo los que coinciden exactamente con uno del catálogo. Las coaliciones («Coalición…», «Partido Liberal… Coalición») y los movimientos fuera del catálogo quedan sin partido (346 fichas): ante la duda, se omite. Se agregó **Opción Ciudadana** al catálogo (Convergencia Ciudadana desde 1997, PIN desde 2009 y Opción Ciudadana desde 2013 son el mismo partido); no tiene logo todavía y se dibuja como escudo con sigla. Siguen fuera, entre otros, el Movimiento Nacional Conservador, Apertura Liberal, Alas Equipo Colombia, MIR y Fuerza Progresista.
- **Fichas existentes**: 65 recibieron datos que les faltaban (representante o senador, circunscripción, partido, décadas o región), siempre agregando, nunca quitando (`conComplementos` en el mismo archivo). Un caso se corrigió a mano: Gustavo Bolívar nació en Girardot (Cundinamarca), no en Bogotá. Congreso Visible se equivoca a veces en el lugar de nacimiento (por ejemplo, ubica a Humberto de la Calle en Valle y a Rodrigo Lara Restrepo en Bucaramanga, cuando nacieron en Manzanares y en Neiva), así que para fichas que ya existían solo se usa para rellenar `'Sin dato'`.
- **Cuáles generan tableros**: ninguna. Todas llevan `perfil_regional: true`: valen como respuesta, salen en el buscador y al final del solucionario, y no cambian la generación ni la calibración de los tableros (`npm run validate` sigue dando 60/60 por dificultad). Con ellas, una casilla como «Senador/a × Partido Conservador» acepta cientos de respuestas, así que el solucionario las muestra de 40 en 40.
- **Juego Arma el Gabinete**: las fichas con partido entran al sorteo de su partido. Como el sorteo pesa por número de políticos, el Partido Liberal (628) y el Conservador (329) salen mucho más que el resto; el reto diario cambia respecto a la versión anterior.
- **Límites**: Congreso Visible no tiene datos anteriores a 1998; los congresistas de antes solo están si ya tenían ficha (18 fichas originales de congresistas no tienen perfil en Congreso Visible por eso o por llevar otro nombre). Las cifras de 2026–2030 (103 senadores y 186 representantes) son las que Congreso Visible tenía el 18 de noviembre de 2026; si hay reemplazos posteriores, hay que repetir la descarga. La base dice «Cámara» de 18 personas (por ejemplo Iván Cepeda, Ingrid Betancourt, Roy Barreras o Piedad Córdoba) cuyo perfil solo tiene Senado: puede ser de antes de 1998 o un dato por revisar. No hay fotos para las fichas nuevas (`npm run fotos` solo busca por Wikipedia a quienes tienen un artículo indicado a mano).

### Agregar un político

Edita el archivo de `src/data/records/` que corresponda:

```ts
build({
  id: 'apellido-nombre',
  nombre: 'Nombre Apellido',
  genero: 'Masculino',
  region: 'Antioquia',
  partidos: ['Partido Liberal'],            // el primero es el principal
  congreso: { senador: true },              // solo lo que es verdadero
  territorial: { alcalde: ['Medellín'] },
  decadas: d('1990s-2000s'),
})
```

Los vocabularios están tipados (`types.ts`): una errata en un partido, departamento o ciudad falla en `npm run build`. Si necesitas un valor nuevo, añádelo allí; el criterio correspondiente aparece solo en los tableros en cuanto haya al menos un político que lo cumpla. Después corre `npm run validate`.

## Política Top 10

Cada reto es una lista de **10 o 5 filas** numeradas. De cada fila se ve, antes de acertar, el número, el logo del partido (`<PartyLogo />`) y una pista (años en el cargo, votos…); el nombre está oculto. Se escribe en una caja única al pie y, al acertar, la fila se rellena en verde con el nombre, la foto (si el político está en la base de Política Grid) y un dato extra.

| Opción | Valores |
| --- | --- |
| **Fallos** | 3 vidas. Un nombre que no está en la lista cuesta una; un intento vago o ambiguo no. |
| **Rendirse** | Botón de bandera (pide confirmar): revela las filas que faltan con su `dato_extra`. |
| **Modo de tiempo** | **Normal** (sin límite) o **Contrarreloj 2 min** (120 s en cuenta regresiva; al llegar a 0 termina la partida). |
| **Reto diario** | La misma lista para todos cada día: recorre las 59 listas en un orden fijo y mezclado, sin repetir hasta agotarlas. Solo cuenta el primer intento. La **racha** cuenta los días en que se aciertan **todas** las filas. Las listas añadidas después del 17 de noviembre de 2026 entran solo desde el 18; antes de esa fecha el ciclo es el anterior (`top10/daily.ts`), para no cambiar retos ya publicados. |
| **Partida libre** | Categoría (o «Aleatoria») + modo de tiempo. |
| **Duelo por turnos** | Dos jugadores en el mismo teléfono. Se turnan: acertar suma la fila y pasa el turno; un nombre que no está cuesta una vida a quien lo escribió y también pasa el turno. Cada uno tiene 3 vidas, sin contrarreloj. Los duelos no suman a las estadísticas. |
| **Compartir** | Texto con emojis: `1️⃣🟩 2️⃣🟩 3️⃣🟥 …`, vidas y modo (o el marcador del duelo). |
| **Wikipedia y reporte** | Cada fila revelada enlaza a su búsqueda en Wikipedia (es). «¿Un dato no cuadra?» abre un aviso prellenado en GitHub con la lista o la casilla. |

**Coincidencia de nombres** (`src/top10/match.ts`): sin tildes ni mayúsculas, se acepta el nombre completo, un alias o cualquier tramo del nombre que incluya un apellido (`Galán`, `Carlos Fernando Galán`, `Lucho Garzón`, `Fico`, `de la Espriella`). Un nombre de pila suelto (`Gustavo`) no cuenta. Se perdona una errata (dos si el texto tiene 9 o más letras). Si lo escrito sirve para dos filas (los dos *Jaime Pumarejo* de Barranquilla) o es demasiado vago, el juego avisa sin quitar vida y, entre homónimos, se asigna la fila que falta. El autocompletado sugiere nombres de **todo** el juego (no solo de la lista actual), para no delatar las respuestas, y se puede apagar.

### Las listas

`src/data/top10Lists.ts` reúne **59 listas** (36 de 10 filas y 23 de 5), 475 filas y 344 personas, con el esquema `Top10Challenge` → `Top10Item { posicion, nombre, aliases, partido, pista_visible, dato_extra }` más `fuente` y `nota` por lista (se muestran al terminar). `partido` es un `Partido` del catálogo o `null` (independiente o movimiento sin entrada): con `null` se pinta un marcador neutro.

| Categoría | Listas |
| --- | --- |
| **Últimos en el cargo** (27) | Presidentes · vicepresidentes · alcaldes de Bogotá, Medellín, Cali y Barranquilla · gobernadores de Antioquia (5) · presidentes del Senado y de la Cámara · ministros de Hacienda, Interior, Defensa, Educación, Salud, Comercio, Transporte y Ambiente · cancilleres · ministros de Trabajo y de Minas (5) · ministros de Justicia, Agricultura, Vivienda y TIC (10 cada una) · procuradores, contralores y fiscales (5) |
| **Más votados en Congreso** (3) | Senado 2022 (5), 2018 y 2014 |
| **Gobernaciones, alcaldías y concejos** (16) | Alcaldes de Bogotá por votación total y por porcentaje (5) · gobernadores más votados de 2011, 2015, 2019 y 2023 · alcaldes de capitales más votados de esas mismas elecciones · gobernadores 2023 con mayor porcentaje (5) · gobernadoras y alcaldesas de capitales más votadas 2011–2023 (5) · concejales electos más votados de Barranquilla, Bogotá y Medellín 2023 |
| **Presidenciales e hitos** (13) | Primera vuelta de 1994, 1998, 2002, 2006, 2010, 2014, 2018, 2022 y 2026 (5) · últimos 5 derrotados en segunda vuelta · 5 mujeres más votadas · top 10 de votos en una segunda y en una primera vuelta |

Las listas de **concejales de Bogotá y Medellín 2023** salen de las tablas de Wikipedia que traen el voto de cada persona; las de **Cali 2023** no están porque la página solo trae votos por partido y no encontré otra fuente verificable (la Registraduría o el Observatorio Cali Visible serían las fuentes). **Senado 2026** tampoco entró: las fuentes no coinciden en las cifras y el escrutinio por persona no está publicado de forma verificable.

Partidos de los ministros: las tablas de Vivienda y TIC en Wikipedia registran la afiliación de cada titular; las de Justicia y Agricultura no, así que esas filas quedan sin marcar salvo Juan Guillermo Zuluaga (Partido de la U, según la base).

Reglas de las listas «Últimos…»: la fila 1 es la más reciente; **cada persona cuenta una vez**, por su periodo más reciente (Peñalosa, Mockus o Char aparecen una sola vez aunque hayan repetido), y **no se cuentan interinos ni encargados**.

### De dónde salen los datos y qué quedó fuera

Todos los datos se contrastaron en noviembre de 2026 con Wikipedia (es/en: anexos de presidentes, alcaldes, ministerios, órganos de control y páginas de cada elección) y, en los hechos de 2026 más recientes (contralor Laverde, ministro Ordóñez), con prensa. Cada lista guarda su `fuente` y, si hace falta, una `nota`.

- **Cifras de votos**: Wikipedia da el escrutinio en unas elecciones y el preconteo en otras, y a veces las dos con diferencias pequeñas (p. ej., Petro en 2022: 11.281.013 o 11.292.758 votos en la segunda vuelta). Se usa una sola fuente por lista y se avisa en `nota`; el orden de las filas no cambia entre fuentes. Las cifras de Senado 2022 son del preconteo; las de Senado 2014 y 2018, de la tabla de senadores electos de Wikipedia. **El 5.º puesto de la primera vuelta de 2022 (John Milton Rodríguez, 271.386) viene de la edición en inglés**; los otros cuatro, de la edición en español.
- **Pedido que no se pudo cumplir tal cual**:
  - *Cámara por Bogotá, Antioquia, Valle y Atlántico (2022)* y *concejales de Bogotá 2019 y de Cali 2023*: faltan. Los votos **por candidato** solo están completos en el sitio de la Registraduría (no consultable de forma automática). Los concejales de Bogotá y Medellín 2023 sí están porque sus tablas de Wikipedia traen el voto de cada persona; en Cali, la página solo trae votos por partido y la prensa no alcanza para un ranking de diez nombres. Se prefirió no publicarlas antes que inventar o adivinar.
  - *Senado 2022 (Top 10)* quedó en **Top 5**: solo hay cinco filas verificadas.
  - *Últimos 10 derrotados en segunda vuelta (1994–2022)* quedó en **Top 5**: solo ha habido siete segundas vueltas (1994, 1998, 2010, 2014, 2018, 2022 y 2026).
  - *Top 5 gobernadores de Antioquia más votados* y *constituyentes de 1991*: no se hallaron votos por candidato; en su lugar, «Últimos 5 gobernadores de Antioquia».
  - *«Presidentes desde Betancur hasta Petro»* son 9 nombres; con Abelardo de la Espriella (posesionado el 7 de agosto de 2026) son 10.
- Los alcaldes de 1988–1990 de Barranquilla son un caso especial: ganó Jaime Pumarejo Certain, pero el Consejo de Estado anuló mesas y declaró ganador a su primo Gustavo Certain Duncan.

- **Listas regionales** (`top10/regionales.ts`): votos y porcentajes de los ganadores según las tablas de Wikipedia de las elecciones regionales de 2011, 2015, 2019 y 2023, las mismas de las fichas regionales. Pueden diferir un poco del escrutinio oficial (Galán 2023: 1.499.734 aquí y 1.497.596 en El Tiempo). Tres filas de la fuente estaban incompletas: Pasto 2023 sin votos (no entra en el top: unos 74.000 según la prensa), Santa Marta 2023 sin porcentaje y Riohacha 2023 con una errata («35;67%»). Por eso no hay lista de alcaldes por porcentaje. Las listas de concejales de Barranquilla, Bogotá y Medellín 2023 solo incluyen a los elegidos y excluyen las listas cerradas (su cifra es de la lista, no de cada persona). En Medellín también se excluye a Juan Carlos Upegui: sus 95.863 votos coinciden con su votación como candidato a la alcaldía.

Para agregar una lista, escribe una entrada con `lista({...})` en el archivo de `src/data/top10/` que corresponda (cada fila es `[nombre, aliases, partido, pista, extra]`) y corre `npm run validate:top10`: comprueba posiciones, que el nombre y cada alias lleven a su fila, que los votos bajen (o los años retrocedan) fila a fila y los avisos de aliases ambiguos.

## Arma el Gabinete

Tercer juego de Urna (ruta `#/gabinete`). Hay que llenar las 24 sillas del gobierno (presidencia, vicepresidencia, los 18 ministerios y cuatro departamentos administrativos) con políticos de los partidos que sortea una ruleta. Los ministerios van en orden de precedencia; el de Igualdad y Equidad no está porque la Corte Constitucional tumbó su ley de creación y el [Decreto 0626 de 2026](https://cancilleria.gov.co/normograma/compilacion/docs/decreto_0626_2026.htm) lo puso en liquidación desde junio de 2026. Cualquier político del partido sorteado puede ir en cualquier silla: el cargo no restringe nada.

| Opción | Valores |
| --- | --- |
| **Reto diario** | Misma secuencia de partidos para todos (Mulberry32 sembrado con la fecha AAAAMMDD). Cronómetro y sin límite de turno. Racha y récord de tiempo; solo cuenta el primer intento. |
| **Temporizador** | **Sin tiempo** (cronómetro que cuenta para el récord), **15 s por turno** (si se acaba, es un error y sale otro partido) o **Contrarreloj 5 min** (todo el gabinete: unos 12 s por silla, como los 2 min que había con 11 sillas). |
| **Dificultad** | **Normal**: sugerencias con foto desde 2 letras. **Difícil**: sugerencias solo desde 3 letras. |
| **Comodines** | Dos «Re-sortear partido», que cambian el partido sin costar error. |
| **Errores** | Nombrar a alguien que no militó en el partido sorteado, repetir a alguien ya nombrado y que se acabe el turno. Con 3 errores pierdes. |

**Reloj.** El tiempo corre solo cuando se puede jugar: los 2 s que gira la ruleta no cuentan en el turno, en el contrarreloj ni en el récord. El motor revisa el tiempo antes de cada jugada, así que una respuesta tardía no entra; si la página estuvo congelada (un celular que suspende la pestaña), al volver cobra todos los turnos vencidos. Los tres juegos miden con `src/utils/reloj.ts`, que no se altera al cambiar la hora del equipo y sí cuenta el tiempo que estuvo dormido. Grid y Top 10 siguen la misma regla de las respuestas tardías.

**Sorteo.** Cada giro elige un partido con la misma probabilidad que los demás, entre los que todavía tienen al menos un político sin usar (`elegirUniforme` en `src/utils/cabinetRandomizer.ts`). El número de políticos de cada partido no pesa: un partido chico sale tanto como el Liberal. La partida libre usa `crypto.getRandomValues`; el reto diario, Mulberry32 con la fecha. La secuencia del día sigue la misma regla y consume un político por giro (`src/gabinete/daily.ts`), así no depende de lo que haga cada jugador.

**Candidatos.** Juega toda la base de datos, con o sin foto: cada político sale en el sorteo de cada uno de sus partidos (`partidos`). Quien no tiene partido registrado no sale en la ruleta, pero se puede escribir su nombre y sería un error. Sin foto (o si falla al cargar), la silla muestra las iniciales.

**Código.** `src/gabinete/` (motor puro en `engine.ts`, reto diario en `daily.ts`, estadísticas en `stats.ts`, reloj en `useGabinete.ts`), `src/components/Gabinete*.tsx` y `Ruleta.tsx`. Pruebas: `npm run validate:gabinete` (las 24 sillas, sorteo, reto diario, reglas, temporizadores, un robot que juega 200 partidas y que toda foto registrada exista).

## Logos de partidos

`src/data/parties.ts` es el catálogo de los 33 partidos del vocabulario: `id` (slug), nombre oficial, `sigla`, `color_primario` y `color_secundario` (tomados mirando cada logo; no hay manuales de marca oficiales) y `logo_url`. `npm run logos` (`scripts/fetch-party-logos.mjs`) busca la página del partido en Wikipedia, lee el parámetro `logo` de su ficha, baja la miniatura de 250 px desde Wikimedia (los SVG llegan como PNG) y comprueba que sea una imagen real de más de 1 KB. Guarda autor y licencia (`logo_licencia`) y rechaza un mismo archivo para dos partidos.

`<PartyLogo />` muestra el logo sobre un recuadro claro (`bg-white/95`, `object-contain`); si no hay imagen, o falla, dibuja un **escudo con la sigla** en los colores del partido. Se usa en los encabezados del tablero, en la esquina de los avatares, en el solucionario y en cada fila de Top 10.

**27 de 33 con logo.** Los de *Centro Democrático* (el emblema del hombre con la mano al corazón) y *Alianza Verde* (el logo «Partido Verde» con el girasol) los aportó el usuario; `HINTS.manual` en el script impide que `npm run logos` los sobrescriba. Quedan como escudo con sigla *Partido Comunista Colombiano*, *Progresistas* y *Opción Ciudadana* (su logo aún no se ha buscado con `npm run logos`), *Sí Colombia*, *Colombia Democrática* y *Colombianas y Colombianos por la Paz*: Wikipedia solo enlaza para ellos el logo de «Somos» (su sucesor) o el de otro partido, y no hay logo propio en Commons. Los logos son emblemas de cada organización, usados aquí solo para identificarla; el autor y la licencia de cada archivo están en `creditos.ts` y se ven en `#/creditos`.

## Retratos

**Solo se publican fotos con licencia libre comprobable.** `npm run fotos` (`scripts/fetch-official-photos.mjs`) descarga retratos de Wikimedia Commons a `public/politicians/` (agente `PoliticaGridApp/1.0`), valida `image/*`, más de 5 KB y proporciones de retrato, y escribe `src/data/photos.ts` (`foto_url`, `foto_fuente`, `foto_origen`, `foto_archivo`). Después, `npm run creditos` busca el autor y la licencia de cada archivo y escribe `src/data/creditos.ts`; si alguno no tiene licencia libre, falla. `npm run validate` comprueba que ninguna foto quede sin crédito ni sin uso. Opciones: `--force`, `--only=id,id`, `--no-wiki`, `--dry`, `--verbose`. El solucionario muestra autor y licencia; sin foto, o si falla la carga, salen las iniciales.

**Fotos retiradas (28 de diciembre de 2026).** Eran 70. La Cámara (25) y el Senado (9) prohíben reproducir su contenido sin autorización, y Congreso Visible (35) reserva todos los derechos. La otra es una foto de la agencia Colprensa que está en Commons, pero sale de la página de un periódico y su licencia no es creíble. Para 50 de esas 70 personas se agregó una foto libre de Commons, aprobada una por una; las otras 20 aparecen con sus iniciales (ver abajo). Con permiso escrito de esas entidades, `--con-permiso` vuelve a usarlas como fuente. Las otras 100 se compararon con su archivo de Commons (contenido, imagen o dimensiones exactas).

**Las 50 de reemplazo** se guardaron en JPEG de hasta 480 px de alto. Trece se recortaron a mano para que se vea la cara; `npm run fotos -- --force` las cambiaría por la imagen sin recortar. Siguen con iniciales: Jennifer Arias, Germán Blanco, Mónica Bocanegra, Octavio Cardona, Alejandro Carlos Chacón, Leonardo Gallego, Luis Humberto Gómez Gallo, Enrique Gómez, Kelyn González, María Eugenia Lopera, Ernesto Macías, Maritza Martínez, José David Name, José Luis Pérez Oyuela, Marcos Daniel Pineda, Paulino Riascos, Óscar Sánchez León, David Toro, Germán Varón y Olga Lucía Velásquez. En Commons, «David Toro» es un presidente boliviano, y las fotos de Name y Pineda tienen una licencia dudosa.

Limitaciones: Wikimedia limita (HTTP 429) las descargas de miniaturas, así que el script espera y reintenta, y una pasada completa tarda; las búsquedas en Presidencia y en buscadores no se automatizan (no se eluden bloqueos anti-bot).
