# [Nombre pendiente] — Documento de Diseño

> Documento vivo. Se amplía sesión a sesión. Última actualización: 17 agosto 2026.

## 1. Pitch

MMO espacial 2D con vista cenital, **100% sandbox**: no hay civilización
preexistente, todo lo construyen los jugadores. Universo único y persistente,
dividido en chunks (sectores), con exploración de frontera inexplorada y
dominio territorial por jugadores, corporaciones o alianzas. Referencia
principal: **Avorion** (minería por rareza, sectores en grid, territorio de
facciones, crafteo como núcleo). Referencia estructural: **EVE Online**
(seguridad tipo CONCORD, corporaciones/alianzas).

## 1.1 Premisa narrativa

Se descubre un agujero negro en la órbita de Júpiter que resulta ser un
puente de Einstein-Rosen (wormhole). Al otro lado hay un lugar inalcanzable
desde la Vía Láctea por medios convencionales: el panorama celestial (las
estrellas, todo) no coincide con nada del universo observable conocido. No
se sabe dónde están. La humanidad manda una fuerza de seguridad (tipo
CONCORD de EVE Online) al otro lado del wormhole para ayudar a los primeros
colonos/jugadores a asentarse — es la única facción con la que el jugador
puede jugar (raza jugable única: humana).

### 1.1.1 Los precursores y otras civilizaciones

Los wormholes no son un accidente ni algo exclusivo de la humanidad: fueron
creados por unos **seres muy superiores** (los "precursores"), con un
propósito que no se conoce — ni se pretende revelar del todo, es y debe
seguir siendo ambiguo (en la línea de los Forerunner de *Halo* o el "gran
filtro" de *Mass Effect*: un misterio que da contexto permanente sin
necesidad de una respuesta final y cerrada).

Como consecuencia, la humanidad **no es la única especie** que ha cruzado
uno de estos wormholes a este lugar: hay **otras razas y civilizaciones
distintas haciendo exactamente lo mismo**, colonizando sus propias zonas
del mismo espacio, cerca unas de otras. Son **facciones NPC**, no jugables
— el jugador siempre es humano, pero convive/compite/negocia en un
universo compartido con estas otras civilizaciones, lo cual da profundidad
al dominio territorial más allá de "corps de jugadores contra otras corps
de jugadores": puede haber territorio en disputa con facciones NPC enteras.

Las ruinas y anomalías precursoras (ver 5.1) son el rastro físico de estos
seres superiores — restos de tecnología o estructuras que ni humanos ni las
otras razas NPC terminan de entender del todo.

#### 1.1.2 Cuántas facciones y cómo se comportan

**Decisión: tres facciones definidas en el lore, una implementada primero.**

El número está limitado por arte, no por diseño. Cada facción cuesta línea
de naves, arte de estación, IA, tabla de botín y vía de reputación propia —
y la naveteca humana ya lleva 41 naves FHI para dar idea de la escala. Tres
es el mínimo para que existan rivalidades entre ellas (con dos solo hay un
eje) sin que el coste de arte se dispare. Se escriben las tres desde el
principio para que el universo se sienta poblado, pero **el modelo de datos
se hace para N y se construye una entera antes de empezar la segunda**.

Cada una define una **forma distinta de interactuar**, no solo un aspecto
distinto:

| Facción | Postura | Función en el juego |
|---|---|---|
| **Territorial** | Hostil dentro de su radio de influencia, indiferente fuera | El muro: bloquea zonas de botín alto. Peligro puro |
| **Mercante** | Neutral por defecto, con estaciones atracables | La zanahoria: vende tecnología no crafteable, con acceso limitado por reputación |
| **Errante** | Sin territorio fijo, flotas que se desplazan | El clima: no se puede planificar ni farmear con comodidad |

Hay **una rivalidad** entre la territorial y la mercante: subir reputación
con una la baja con la otra. La errante queda fuera del eje, para que no
todo el sistema social sea una única barra con dos extremos.

#### 1.1.3 Diferencias visuales y tecnológicas

Regla: **una silueta, una paleta y un rasgo mecánico** por facción, no
árboles tecnológicos completos. En un top-down 2D con zoom variable (5.7),
lo que hace falta es reconocer de un vistazo quién está disparando.

- **Territorial** — angular y pesada, paleta oscura, mucho blindaje y poca
  velocidad.
- **Mercante** — formas redondeadas y luminosas, escudos y apoyo antes que
  daño bruto.
- **Errante** — siluetas asimétricas u orgánicas, muy rápidas, movimiento
  errático.

#### 1.1.4 ¿Se expanden?

**Decisión: la presión va en un solo sentido — los jugadores empujan, las
facciones no avanzan solas.**

Una expansión real de imperios NPC exigiría simulación de mundo en segundo
plano, que es justo lo que 5.4.1 prohíbe (y es, por sí sola, una
funcionalidad de la escala de *Stellaris*). En su lugar:

- Cada chunk tiene un valor de **influencia** de facción derivado de la
  semilla (5.5.1).
- Destruir sus estructuras y flotas **baja esa influencia**, y la bajada se
  guarda como delta en Supabase. Los jugadores pueden expulsar a una
  facción de una zona.
- La influencia **se regenera con el tiempo**, calculada de forma perezosa
  al despertar el chunk a partir del último timestamp — mismo patrón que la
  regeneración de recursos (5.4.1). Si dejas de presionar, vuelven.

Coste de implementación: prácticamente nulo. Sensación resultante: bastante
parecida a la de un mundo que reacciona.

**Pendiente de definir:** nombres y lore concreto de las tres; cuál se
implementa primero (la territorial es la más barata: no necesita interiores
de estación atracables ni interfaz de comercio); ritmo de regeneración de
influencia; si la reputación con facciones NPC es independiente de la de
CONCORD (4.3.3) o comparten sistema.

**Decisión tomada:** no tienen zonas fijas reservadas en el mapa — están
**dispersas y se descubren** igual que el resto de la frontera (recursos,
ruinas, fauna). No hay "territorio de la civilización X" predefinido de
antemano; su presencia en un chunk es parte de lo que revela la
exploración, coherente con que el universo entero es desconocido incluso
para ellos.

## 2. Stack técnico

- **Cliente**: Phaser (HTML/JS)
- **Servidor de estado en tiempo real**: Colyseum
- **Persistencia / Auth**: Supabase
- **Cámara**: fija sobre la nave/personaje (sigue al jugador), vista cenital en ambos modos (vuelo y a pie)

## 3. Pilares de diseño

- **Exploración** — el mapa no está todo revelado; se descubre chunk a chunk.
- **Progresión** — minado/comercio → mejoras de nave → naves más grandes/mejores.
- **Riesgo escalonado** — cuanto más lejos del centro, más recompensa y más peligro.
- **Territorio** — el dominio de un chunk es visible, disputable y tiene dueño (jugador, corp o alianza).

## 4. Estructura del universo — zona de entrada y frontera

No hay anillos con lore de facción; la seguridad decae con la distancia al
**punto de entrada del wormhole**, no por una división administrativa
preexistente.

| Zona | Seguridad | PvP | Notas |
|---|---|---|---|
| Entrada (spawn) | Flota CONCORD activa | No / muy penalizado | Alrededor del wormhole. Varios puntos de spawn que rotan según carga de la zona (ver 4.1). |
| Zona intermedia | Vigilancia decreciente al alejarse | Posible, con consecuencias | Transición gradual, no un anillo fijo con nombre. |
| Frontera / espacio abierto | Sin ley | Total | Dominio territorial 100% de jugadores/corps/alianzas. Aquí vive todo el sandbox territorial. |
| Frontera inexplorada | N/A | N/A | Chunks vírgenes, revelados vía descubrimiento (ver sección 5). |

### 4.1 Spawn de jugadores nuevos

Los jugadores nuevos no aparecen todos en el mismo punto fijo: aparecen en
**varios puntos de entrada distintos alrededor del wormhole**, y el sistema
rota/asigna el punto de spawn según la carga de cada zona (para no
saturar una sola room de Colyseum con todos los jugadores nuevos del
servidor). Cada punto de spawn tiene su propia presencia CONCORD.

#### 4.1.1 Puntos de spawn — cuántos y cómo rotan

**Decisión: 3 puntos activos, rotación por número de jugadores, no por
tiempo.** Rotar por tiempo metería a gente en zonas vacías o las
saturaría según la hora sin motivo real; rotar por carga es la misma
lógica que ya rige toda la escalera de 5.4 — la ocupación es la señal, no
el reloj.

- **3 puntos simultáneos** — el mínimo para repartir sin fragmentar en
  exceso el onboarding, y coherente con que solo hay una facción humana
  (1.1.2): tres puntos NPC humanos, no tres por facción.
- **Umbral de asignación: ~15 jugadores por punto.** Por debajo, todo
  spawn nuevo va al punto con menos gente; al llegar al umbral, el
  siguiente jugador se reasigna al próximo punto con hueco. Mismo
  disparador que la tabla de 5.4, así que se recalibran juntos.
- Cada punto es su **propia room** de Colyseum, con su propia presencia
  CONCORD — no son sub-zonas de una room compartida. Es lo que evita
  saturar una sola room con todo el onboarding del servidor.
- **No rotan geográficamente.** Son 3 ubicaciones fijas en el chunk de
  entrada, no puntos que se mueven. "Rotar" es a qué punto fijo se asigna
  al jugador nuevo, no que los puntos cambien de sitio.

**Pendiente de definir:** si el umbral de 15 se ajusta por telemetría real
una vez haya jugadores; si un jugador puede elegir manualmente su punto de
spawn (p. ej. para reunirse con amigos que ya están dentro) o es siempre
automático.

### 4.2 Estación hub inicial (a pie)

En el wormhole de llegada hay una **estación humana ya construida**, NPC,
levantada por la operación de colonización desde el sistema solar — es el
"hub" de inicio del juego. El jugador puede **bajar de la nave y caminar
por dentro de la estación**, también en vista cenital (estilo GTA2): un
segundo modo de juego además del vuelo espacial.

Dentro de la estación, a pie, el jugador puede:
- Interactuar socialmente con NPCs (lore, guía inicial)
- Comprar/vender equipo básico (vendors NPC) — esto resuelve el bootstrap
  del jugador nuevo (ver 8.1): la estación humana es la única fuente de
  equipo no fabricado por jugadores, coherente con la premisa narrativa
  (la trajeron los propios humanos, no es "loot" del mundo sandbox)
- Acceder a hangar y fabricación básica

**A futuro, las estaciones construidas por jugadores también serán
explorables a pie**, no solo el hub NPC inicial — el modo "a pie estilo
GTA2" es una mecánica transversal del juego, no algo exclusivo del tutorial.

**Decisión tomada:** el interior de una estación es una **instancia/room
separada** de Colyseum. El jugador vuela en su nave por el sector (cámara
fija sobre la nave), y al atracar/aterrizar en una estación hay una
**transición** que lo lleva a esa instancia interior — desde fuera, en el
sector, la estación solo se ve como un casco/estructura; lo de dentro
(pasillos, hangar, NPCs, otros jugadores a pie) vive en su propia room,
igual que un chunk pero a escala humana. Aplica tanto al hub NPC inicial
como a futuras estaciones construidas por jugadores.

#### 4.2.1 La nave mientras estás a pie — depende del tamaño de estación

**Decisión:** no hay una regla única. El tamaño de la estación determina
cuán segura queda tu nave, y eso convierte "dónde atraco" en una decisión
táctica real en vez de un trámite.

| Tamaño | Dónde queda la nave | Seguridad |
|---|---|---|
| Pequeña | Fuera, a la vista en el chunk | Vulnerable — atracar aquí es asumir riesgo |
| Mediana | Fuera, en el perímetro de la estación | Protegida parcialmente |
| Grande | Dentro, en hangar interior | Invulnerable, no existe como objeto en el chunk |

Consecuencias de diseño que esto abre:

- Las estaciones grandes son **puerto seguro** de verdad. Eso las convierte
  en objetivo estratégico y da sentido a construirlas en territorio propio
  (sección 6).
- En la frontera, si solo hay estaciones pequeñas, bajar a pie es
  arriesgado — coherente con el gradiente de riesgo del resto del juego.
- **Desconexión:** la vulnerabilidad aplica solo con el jugador conectado.
  Al desconectar, la nave pasa a estado guardado en esa estación sea cual
  sea su tamaño. Es lo coherente con 5.4.1 (nada se simula sin jugadores
  delante) y evita el destrozo de reputación que supone perder la nave
  estando offline.

**Pendiente de definir:** qué clasifica una estación como pequeña, mediana
o grande (¿coste, módulos, tamaño construido?); qué significa exactamente
"protegida parcialmente" en las medianas — la propuesta es **torretas de
la propia estructura** que disparan al agresor, en vez de una reducción
abstracta de daño: es legible, se puede equipar/mejorar, y un grupo
suficientemente grande puede superarlas (coherente con la filosofía del
gradiente de CONCORD, 4.3). Falta también decidir qué pasa con las naves
guardadas dentro de una estación grande si esa estación es destruida o
conquistada (¿se pierden, hay custodia de activos tipo EVE?).

#### 4.2.2 Transición y capacidad

**Transición nave → estación: fundido corto (~1s).** Sin secuencia de
atraque jugable ni pantalla de carga explícita. Matiz técnico: el fundido
de salida dura ~1s fijo, pero la entrada **espera a que el join a la room
interior se complete**. Si tarda más de la cuenta (Render free tier
despertando, ver 14.1), se mantiene el fundido con un texto discreto de
"atracando" en vez de dejar la pantalla congelada sin explicación.

**Capacidad: una sola room por estación, con cola si se llena.** No se
instancian copias del interior. La cola no bloquea al jugador en una
pantalla de espera: sigue volando en el chunk con un indicador de
"solicitando acceso" y entra cuando se libera plaza.

**Pendiente de definir:** capacidad numérica de una room interior (empezar
por un valor de trabajo e instrumentar, igual que en 5.4). Y una excepción
a valorar: el **hub inicial** es donde aparece todo jugador nuevo (4.1);
si se llena y encola, el bloqueo cae justo en el peor momento posible del
onboarding. Como el hub no tiene territorio en juego, entra dentro de lo
que 5.4 sí permite instanciar — conviene decidir si se le aplica esa
excepción.

#### 4.2.3 Clases de estación

**Decisión: tres clases discretas por plano de construcción**, no tamaño
libre ni derivado del número de módulos.

| Clase | Nave al bajar a pie | Interior | Rol |
|---|---|---|---|
| **Puesto** (pequeña) | Fuera, vulnerable | Mínimo: hangar + un par de salas | Avanzadilla barata, desechable, frontera |
| **Estación** (mediana) | Fuera, con torretas | Medio | Base operativa de un grupo pequeño |
| **Bastión** (grande) | Dentro, invulnerable | Amplio, varias zonas | Puerto seguro y ancla de territorio |

El motivo de que sean discretas y no libres es técnico y decisivo: **cada
interior es una room con un mapa que hay que autorizar y construir**. Con
tres clases se diseñan tres interiores; con tamaño libre habría que generar
interiores proceduralmente para cada estructura del universo, que es un
proyecto en sí mismo.

La sensación sandbox se mantiene con **módulos como mejoras dentro de la
clase** (torretas, mercado, refinería, capacidad de hangar, fabricación),
no como algo que cambie la clase. Una estación mediana bien equipada puede
ser más útil que un bastión pelado, pero nunca dará hangar interior.

El hub NPC inicial (4.2) es, por definición, un bastión.

**Pendiente de definir:** si un puesto puede *ascender* a estación pagando
la diferencia, o hay que construir una nueva desde cero (lo primero es más
amable, lo segundo hace que la elección inicial pese más).

#### 4.2.4 Pérdida de una estación — custodia de activos

Qué pasa con las naves y la carga guardadas dentro cuando una estación es
destruida o conquistada:

- **Una parte se pierde como botín.** Un porcentaje de lo almacenado (valor
  de partida a calibrar, del orden del 20%) cae como restos saqueables por
  el atacante. Sin esto, atacar una estación no compensa y nadie ataca.
- **El resto entra en custodia.** Reaparece en la estación amiga o NPC más
  cercana tras una demora en tiempo real y pagando una comisión. No se
  pierde, pero recuperarlo cuesta tiempo y dinero.
- **La custodia es dato con fecha**, no simulación: una fila en Supabase
  con destino y timestamp de disponibilidad, evaluada al abrirla (5.4.1).

Esto es viable *porque* la destrucción de una estación no es instantánea:
con ventanas de vulnerabilidad y timers de refuerzo (ver 6.2 y 5.4.1) el
defensor tiene aviso y ventana para evacuar. Perderlo todo sin previo aviso
sería otra cosa; perder un 20% tras haber tenido oportunidad de sacar lo
importante es riesgo asumible.

Efecto lateral útil: la comisión de custodia es un **sumidero de créditos**
natural, que ayuda con la pregunta abierta de la economía (sección 9).

**Pendiente de definir:** porcentaje exacto de botín, duración de la demora
y cuantía de la comisión; si la custodia aplica igual en conquista pacífica
(cambio de dueño sin destruir) que en destrucción total.

### 4.3 CONCORD — mecánica de respuesta

La seguridad no es una frontera dura (no hay una línea donde "aquí sí,
aquí no") sino un **gradiente continuo según distancia al wormhole de
entrada**:

- **Junto al wormhole**: respuesta instantánea ante cualquier agresión
  (disparar a otro jugador sin motivo, robar carga/mineral ajeno, destruir
  estructuras ajenas — cualquier acto agresivo activa la intervención).
- **A medida que te alejas**: la respuesta se vuelve más lenta y más
  débil — tarda más en llegar y la fuerza que manda es menor (más fácil de
  superar en número por un grupo organizado).
- **Pasado cierto punto**: CONCORD deja de responder por completo. No hay
  una distancia fija anunciada al jugador — se siente jugando, no se lee en
  un mapa con colores.

Esto significa que un grupo de jugadores organizado y numeroso puede, en
teoría, **imponerse a CONCORD por número** en las zonas donde su presencia
ya es débil — no son invencibles en todas partes, solo cerca del punto de
entrada.

#### 4.3.1 Fórmula de degradación

**La distancia se mide en saltos, no en unidades.** El universo son chunks
discretos conectados por puntos de salto (5.1): dos coordenadas contiguas
de la grilla pueden no estar conectadas entre sí. Lo que importa es
`d` = número de saltos desde el chunk del wormhole de entrada.

Dos variables degradan de forma distinta, y a propósito:

| Variable | Curva | Valores de partida |
|---|---|---|
| **Retardo** de llegada | Lineal con `d` | `2s + 8s × d` |
| **Fuerza** enviada | Geométrica con `d` | `F0 × k^d`, con `F0` = 8 naves y `k` = 0.6 |

Con esos valores la fuerza cae 8 → 4.8 → 2.9 → 1.7 → 1.0 → 0.6, es decir
**CONCORD deja de responder alrededor del quinto salto**, sin que en ningún
momento se le anuncie al jugador dónde está esa línea. El retardo lineal se
percibe como "la ayuda viene, pero tarda"; la caída geométrica de la fuerza
hace que la burbuja segura tenga un borde práctico nítido aunque no
declarado. Todo el radio de seguridad del juego se calibra con dos números,
`F0` y `k`.

**La respuesta no escala con el número de atacantes.** Es deliberado: si
CONCORD siempre iguala a quien agrede, es invencible en todas partes y se
rompe la premisa ya tomada de que un grupo organizado puede superarla. Con
fuerza fija por distancia, un grupo puede *calcular* cuántas naves necesita
— y eso es contenido emergente, no un fallo.

#### 4.3.2 Qué manda CONCORD

**Naves NPC reales que llegan, combaten y pueden ser destruidas.** No un
golpe instantáneo e inevitable tipo EVE. Esto no es preferencia estética:
viene forzado por la decisión ya tomada de que CONCORD es superable por
número. Un instakill no se puede superar por número, solo evitar.

Ventaja práctica: reutiliza el sistema de combate existente (8.4) en vez de
exigir una mecánica aparte.

**Nota de rendimiento:** las naves de CONCORD son entidades NPC dentro de
la room, justo lo que la escalera de degradación de 5.4 intenta limitar. Un
tumulto grande en un chunk lleno es el peor caso posible. Hace falta un
**tope absoluto de naves CONCORD simultáneas por room**, independiente de
lo que diga la fórmula.

#### 4.3.3 Flag y reputación

Dos capas, con horizontes temporales distintos:

- **Flag de combate** — corto, del orden de minutos. Se activa al cometer
  un acto agresivo. Mientras dura: CONCORD y las torretas de estructuras
  (4.2.1) disparan a la vista, y no se puede atracar en estaciones NPC. Se
  enfría solo. Implementado como timestamp (5.4.1), no como tick.
- **Reputación** — persistente. Baja rápido al agredir y sube muy despacio.
  Efectos: precios y acceso en el hub NPC (4.2), y **pasado cierto umbral
  el jugador es proscrito**: CONCORD le dispara sin necesidad de que agreda,
  con lo que la zona de entrada deja de ser habitable para él.

La reputación tiene que ser **recuperable, pero lentamente**. Si es
irreversible es un baneo encubierto; si se recupera fácil no significa
nada.

Efecto emergente que conviene aceptar como diseño y no como problema: el
umbral de proscrito **empuja a los agresores reincidentes hacia la
frontera**, generando de forma natural una población de forajidos en el
exterior sin necesidad de facciones asignadas.

#### 4.3.4 CONCORD no patrulla

**Decisión:** CONCORD solo responde a agresiones; no hay patrullas
recorriendo chunks. Motivos: unas patrullas permanentes serían entidades
NPC ardiendo CPU en cada chunk de la zona de entrada, justo contra 5.4; y
además hacen que la zona segura se sienta *vigilada* en vez de
*cubierta*, que es un tono distinto del que busca el juego.

Única excepción: el chunk del hub tiene presencia estática visible, como
ambientación y señal de que ahí la respuesta es inmediata.

**Pendiente de definir:** calibración fina de `F0`, `k` y el retardo con
jugadores reales; qué clase de naves manda CONCORD y si varía con `d`;
duración exacta del flag de combate; umbral de proscrito y ritmo de
recuperación de reputación; si robar carga pesa igual que disparar.

## 5. Sistema de chunks

### 5.1 Modelo espacial — sistemas discretos, no mosaico continuo

**Decisión:** la grilla `(x, y)` es **metadato del mapa**, no una superficie
jugable continua. Cada chunk es un espacio cerrado del que se sale por un
punto de salto; no se cruza el borde navegando.

Razones:

- **El borde es lo caro.** En un mosaico continuo, un jugador cerca del
  límite tendría que ver a los del chunk vecino. Eso obliga a replicar
  entidades entre rooms (proxies fantasma, sincronía room↔room, autoridad
  ambigua sobre quién simula un proyectil que cruza) o a poner una pared
  invisible — y con la pared ya no hay continuidad, con lo que no se gana
  nada frente a un salto explícito. EVE usa puertas exactamente por esto.
- **Fragmentar va contra el objetivo de población.** Las rooms de Colyseum
  son objetos dentro del mismo proceso Node: 40 rooms con 2 jugadores
  rinden peor que 4 con 20 (cada room paga su coste fijo de simulation
  loop, diffing y encoding) y además el juego *parece* vacío. Con población
  baja, concentrar es rendimiento **y** sensación de mundo vivo.

La grilla no se pierde: sigue dando coordenadas reales para el mapa
estelar, cálculo de distancias, semillas de generación procedural y el
gradiente de CONCORD (ver 4.3). Lo que cambia es que el espacio entre
chunks no es transitable a motor — es un salto.

### 5.2 Granularidad — qué merece room propia

Criterio: se separa en room propia cuando **la simulación es distinta**, no
cuando el espacio es distinto.

| Elemento | ¿Room propia? | Motivo |
|---|---|---|
| Chunk / sistema espacial | Sí, 1:1 | Unidad base de simulación |
| Interior de estación (a pie) | Sí | Otro tickrate, otra física, pocas entidades → barato, y saca jugadores del sim espacial |
| Planeta, cinturón de asteroides, ruina precursora | No | Misma simulación y mismo espacio: son POIs *dentro* de la room del chunk |

### 5.3 Ciclo de vida de las rooms

- Se instancia bajo demanda al entrar el primer jugador.
- **No se destruye al salir el último.** Se aplica histéresis: `autoDispose`
  desactivado y temporizador propio de **3 minutos**. Sin esto, dos
  jugadores cruzándose en un punto de salto provocan un ciclo
  crear → volcar a Supabase → destruir → recrear que cuesta más que
  mantener la room viva.
- **El volcado a Supabase no espera al temporizador.** Se persiste en el
  momento en que la room se queda vacía. Motivo: en Render free tier el
  servicio entero se duerme por inactividad y puede llevarse por delante
  una room dormida sin avisar; la histéresis solo sirve para no recrear el
  objeto en memoria, nunca como ventana de persistencia.
- Mientras está vacía, la room **duerme**: simulation interval parado del
  todo (no reducido). Una room dormida es prácticamente gratis.
- Al expirar el temporizador, se destruye. El estado ya está guardado.

### 5.4 Carga: degradar, no instanciar

**Decisión:** no se crean copias de un chunk lleno. Instanciar espacio
disputable rompe el sandbox territorial — si un chunk con 150 jugadores se
parte en dos, bloquear un punto de salto deja de significar nada, y lo
mismo con emboscadas y asedios. Todo el dominio de territorio (sección 6)
depende de que **haya un solo lugar físico**. EVE prefiere degradar el
tiempo antes que duplicar el espacio, por esta razón exacta.

Instanciar sí es legítimo donde no hay territorio en juego: interiores de
estación, misiones cerradas, anomalías personales.

Escalera de degradación cuando un chunk satura, en este orden:

1. **Bajar `patchRate` progresivamente** con la ocupación. Requiere primero
   **desacoplar simulación de patch**: hoy `TICK_RATE = 20` hace de las dos
   cosas. La simulación se queda fija en 20 Hz y el patch arranca en 15.
   Con la interpolación de 5.7 apenas se nota y es donde más CPU se
   recupera.
2. **Bajar la frecuencia de lo lejano, NUNCA su radio** (ver 8.4.7). Lo
   cercano sigue al `patchRate` de la fila; lo lejano se actualiza mucho
   más despacio pero **no desaparece**. A 2500 unidades y con la cámara
   alejada, una nave ocupa poquísimos píxeles: refrescarla 3 veces por
   segundo en lugar de 15 es imperceptible, y cuesta una quinta parte.
3. **Congelar lo no crítico**: asteroides y NPCs pasan a dormidos; solo
   naves y proyectiles siguen a tick completo.
4. **Cola en el punto de salto**, presentada de forma diegética
   ("esperando autorización de salto"), no como error.

Valores de partida, por ocupación de la room:

| Jugadores | `patchRate` cercano | Anillo lejano | Extra |
|---|---|---|---|
| ≤ 20 | 15 Hz | 15 Hz (sin anillo) | — |
| 21-50 | 12 Hz | 6 Hz a partir de 1200 u | — |
| 51-100 | 10 Hz | 4 Hz a partir de 1200 u | Asteroides y NPC dormidos lejos |
| > 100 | 8 Hz | 3 Hz a partir de 900 u | Cola en el punto de salto |

**El radio de replicación se mantiene siempre en 3000 unidades**, pase lo
que pase. Lo que se degrada es cada cuánto se refresca, no hasta dónde
llega. El motivo está en 8.4.7 y es una restricción dura, no una
preferencia.

**Excepción que salta el anillo:** una nave que te tenga bloqueado o que
te haya disparado en los últimos segundos se replica **siempre a
frecuencia completa**, esté a la distancia que esté. Quien puede matarte
nunca se actualiza despacio. Son unas pocas entidades por jugador, así que
el coste es despreciable y elimina el peor fallo posible del sistema.

Son valores de arranque, no definitivos: hay que **instrumentar el tiempo
real de tick** del servidor y recalibrar con datos. El número de jugadores
es el disparador porque es simple y predecible, pero el coste real depende
también del número de entidades activas.

**Nota técnica:** partir una room en dos solo aporta CPU si se puede crear
en **otro proceso u otra máquina**. En el hosting actual (Render free tier,
un único proceso Node — ver 14.1) no la aporta: añade overhead. El escalado
real por rooms exige multi-proceso + proxy, y eso implica salir del free
tier. Hasta entonces las palancas son AoI y `patchRate`, no el número de
rooms.

**Filtrado por interés — decisión: migrar a Colyseum 0.16 antes de
construir el AoI.** El servidor usa hoy `0.15.x` con `@colyseus/schema`
2.x, donde el filtrado por cliente son decoradores `@filter`, evaluados por
cliente y por campo — justo lo que interesa que sea barato. Construir el
AoI sobre 0.15 significaría rehacerlo al migrar. La migración se hace como
**bump aislado** (`v0.1`, sin ningún otro cambio dentro), para que si algo
se rompe se sepa exactamente qué lo rompió.

### 5.4.1 Estado offline — todo es dato con fecha, no simulación

**Regla general: nada se simula en segundo plano.** Un chunk dormido está
congelado; su estado se recalcula al despertar a partir de marcas de tiempo
guardadas en Supabase.

- **Ataques a estructuras offline:** la pregunta se disuelve sola. Si
  alguien ataca una estructura, ese alguien está dentro del chunk, luego la
  room existe y está viva. No hay caso "combate en chunk vacío".
- **Asedios largos / timers de refuerzo** (tipo EVE): no requieren
  simulación. Se guardan como timestamps (cuándo empezó, cuándo vence la
  ventana de vulnerabilidad) y el resultado se evalúa al cargar la room.
- **Regeneración de recursos:** tiempo transcurrido × tasa, calculado en el
  momento de despertar el chunk.

Esto vale también como criterio para mecánicas futuras: si algo tiene que
"ocurrir" sin jugadores delante, se modela como fecha y evaluación
perezosa, nunca como tick en segundo plano.

### 5.5 Descubrimiento y puntos de salto

- **Descubrimiento**: es global, no individual. Al revelarse un chunk queda
  marcado en una tabla de Supabase (`discovered_chunks`) y visible para
  todos los jugadores desde ese momento.
- **Puntos de salto**: pueden ser fijos (conocidos, entre chunks ya
  descubiertos) o anomalías que solo aparecen escaneando cerca del borde de
  lo explorado — esto incentiva la exploración activa en vez de revelar el
  mapa de golpe.
- Los chunks son grandes en **espacio** (scroll libre, miles de unidades),
  no en **densidad de entidades simultáneas**. El límite técnico real es
  cuántas entidades sincronizadas soporta una room sin degradar el
  tickrate. Se gestiona con culling: solo se simula con detalle lo que está
  cerca de jugadores; el resto queda dormido.

#### 5.5.1 Universo determinista por semilla

**Decisión previa y necesaria:** el contenido de un chunk no se genera al
descubrirlo — se **deriva de una semilla global + sus coordenadas
`(x, y)`**. El chunk existe matemáticamente desde el día uno; descubrirlo
solo lo revela.

Por qué no hay alternativa razonable:

- Dos jugadores escaneando en la misma dirección tienen que encontrar lo
  mismo. Con generación en el momento del descubrimiento, el resultado
  dependería de quién llegó primero.
- No hay que guardar en Supabase los chunks no descubiertos: son función
  pura de la semilla. Solo se persisten los **deltas** (asteroides ya
  minados, estructuras construidas, propiedad, nombre).
- Es la misma filosofía de 5.4.1: evaluación perezosa a partir de un dato
  fijo, en vez de estado precalculado y almacenado.

#### 5.5.2 Escaneo — cómo se encuentran los puntos de salto

**Mecánica: pulso direccional y triangulación.** Un solo botón, pensado
para funcionar igual en teclado y en táctil (ver 13):

1. La nave lleva un **módulo de escáner** que ocupa slot. Ese es el coste
   real: quien explora renuncia a armas o a minería, lo que hace del
   explorador un rol especializado y vulnerable — bueno para el sandbox.
2. Al pulsar, emite un pulso con cooldown. Devuelve **dirección y distancia
   aproximada** de la firma no descubierta más cercana del chunk, dibujada
   como arco/blip en el HUD. Nunca una posición exacta.
3. El jugador se desplaza y vuelve a pulsar: los arcos se cortan y la
   posición se estrecha. Es triangulación clásica, sin minijuego ni UI
   propia.
4. Tras varios pulsos acertados la firma **se estabiliza** y el punto de
   salto pasa a ser un objeto permanente y visible del chunk **para todos**
   (el descubrimiento es global, ver 5.5).

Dos reglas que le dan sentido al conjunto:

- **La dificultad de la firma escala con la distancia a la entrada.** Los
  chunks profundos exigen mejores módulos de escáner. Da una razón concreta
  de progresión que no es "más daño".
- **No todos los chunks tienen salida sin descubrir.** Hay callejones sin
  salida. Sin esto la frontera se expande de forma trivial e infinita y
  deja de sentirse como frontera.

**Recompensa al descubridor: el nombre del chunk.** Quien estabiliza el
punto de salto bautiza el chunk de destino, y ese nombre queda en el mapa
para todos, con su autoría. Es barato de implementar, no desequilibra nada
y genera lore de comunidad — el tipo de recompensa que sobrevive años.

Al descubrirse, la fila que se escribe en Supabase es mínima: coordenadas,
descubridor, fecha y nombre. El contenido del chunk ya estaba en la semilla
(5.5.1).

**Tamaño de chunk: 30.000 × 30.000 u.** No lo decide el aburrimiento de
cruzarlo — eso lo resuelve el warp (5.8), en el que un cruce en diagonal
son ~13s. Lo decide que quepan varios puntos de interés separados por más
que el AoI máximo (3000u, tabla de 5.4) y que el radio de un futuro
scrambler de interdicción, para que un enganche en un punto no arrastre a
los vecinos.

**Pendiente de definir:** cuántos pulsos acertados hacen falta para
estabilizar una firma; si el escáner ocupa slot alto o medio (ver 8.3);
proporción de callejones sin salida; si los nombres puestos por jugadores
pasan por algún filtro o moderación.

### 5.6 Contenido de los chunks vírgenes

#### 5.6.0 El centro del chunk es siempre la estrella

**Decisión: cada chunk tiene una estrella (o dos, sistema binario) fija en
el centro exacto de la grilla de 30.000×30.000u.** No es solo lore — es la
referencia geométrica de la que cuelga todo lo demás:

- Es el **punto de origen natural para el resto de coordenadas** del chunk:
  planetas, campos de asteroides y estaciones se generan a distancias
  orbitales de la estrella, no en posiciones sueltas — coherente con que
  todo sale de la semilla (5.5.1).
- **Sistema binario:** dos estrellas orbitándose cerca del centro en vez de
  una sola. Se decide por semilla igual que cualquier otro rasgo del chunk
  — no hace falta una tabla nueva, es una probabilidad más dentro de la
  generación ya existente.
- La estrella **no es navegable ni destructible**, es geometría de fondo y
  referencia — no ocupa slot de contenido de los tres tipos de 5.6.
- Efecto de diseño colateral bueno: le da a cada chunk una **identidad
  visual instantánea** en el minimapa y en el mapa estelar, sin coste de
  arte extra por chunk — es la misma estrella reescalada/recoloreada según
  semilla, no un asset por sistema.

**Pendiente de definir:** proporción de sistemas binarios frente a
estrella única; si el tipo de estrella (color/tamaño) influye en algo
mecánico (p. ej. radiación que afecta a escudos) o es puramente visual.

Cada chunk sin explorar puede combinar tres tipos de contenido (no son
mutuamente excluyentes — un mismo chunk puede tener las tres cosas):

- **Recursos minables** — asteroides con materiales de distinta rareza
  (más raros cuanto más lejos de la entrada, en la línea de Avorion).
- **Ruinas / anomalías precursoras** — restos de los seres superiores que
  crearon los wormholes (ver 1.1.1), con propósito desconocido y que ni
  humanos ni las demás civilizaciones NPC terminan de entender. Es el
  vehículo del misterio narrativo permanente ("quién hizo esto y para qué")
  y una fuente de loot/lore único, no repetible por minería normal.
- **Fauna espacial hostil** — vida alienígena que ataca, no es solo "otros
  jugadores" el peligro de la frontera.

#### 5.6.1 Cómo se mezclan los tres elementos por chunk

**Decisión: tablas de rareza ponderadas por distancia, con la semilla
(5.5.1) como única fuente de aleatoriedad.** No biomas con nombre propio —
son más trabajo de diseño (definir y ilustrar cada bioma) para el mismo
resultado funcional, y en un juego de descubrimiento progresivo por
triangulación (5.5.2) nadie ve el chunk completo de golpe para apreciar un
bioma como conjunto.

El peso de cada elemento se deriva de `d` (saltos desde el wormhole, ya
usado en CONCORD, 4.3.1) y de un valor de aspereza propio del chunk
(también determinista por semilla):

- **Recursos minables**: presentes en casi todo chunk, con la rareza
  máxima disponible escalando con `d` — misma curva de progresión que ya
  gobierna CONCORD y el escáner (5.5.2), coherencia entre sistemas gratis.
- **Ruinas**: raras y con probabilidad plana, no creciente con `d`. Si
  solo aparecieran lejos, el misterio se convertiría en otra recompensa de
  final de progresión en vez de en algo que se puede tropezar temprano.
- **Fauna hostil**: probabilidad creciente con `d`, y ella sí ligada al
  valor de aspereza del chunk — así hay chunks profundos tranquilos y
  chunks intermedios ya peligrosos, evitando que "peligro" sea 1:1 con
  "lejos".

#### 5.6.2 Las ruinas dan pistas, nunca la respuesta

**Decisión: sí dan pistas progresivas, con dos reglas que protegen el
misterio permanente ya decidido en 1.1.1:**

- Cada ruina explorada entrega un **fragmento** — imagen, dato o
  artefacto — que se archiva en un **compendio de servidor compartido**
  entre todos los jugadores, no una barra de progreso individual. Encaja
  con la filosofía de "descubrimiento global" ya usada en puntos de salto
  (5.5) y facciones (1.1.4).
- **Los fragmentos generan más preguntas de las que cierran.** Nunca
  convergen hacia una explicación única y verificable. Es la única forma
  de que la mecánica sea compatible con la decisión ya tomada de que el
  misterio no se resuelve nunca del todo (1.1.1) — si los fragmentos
  sumaran a una respuesta completa, la comunidad acabaría por completarla
  y el contenido se agotaría, que es justo lo que se quería evitar.

**Pendiente de definir:** valores exactos de las tablas de rareza; cadencia
de publicación de fragmentos nuevos (¿generados de antemano y liberados por
hitos de la comunidad, o descubribles desde el día uno?); si hay algún tipo
de recompensa mecánica (no solo lore) por fragmento.

### 5.7 Warp — desplazamiento intra-chunk

**Velocidad de warp: 15× la velocidad sublight**, es decir 220 × 15 =
**3.300 u/s** sobre el `SHIP_SPEED` ya fijado en código (`server/rooms/ChunkRoom.js`,
`client/src/main.js`). A 30.000u de lado (5.5), cruzar el chunk en
diagonal en warp son ~13s.

**Solo se puede saltar a un destino reconocido**, no a cualquier
coordenada libre: punto de salto, estación, campo de asteroides, ruina, o
una nave sobre la que ya tengas lock. Es una simplificación deliberada
frente al "warp a cualquier celestial" de EVE — con un universo generado
por semilla y POIs discretos (5.5.1, 5.6.1) no existe "espacio vacío" al
que merezca la pena saltar, así que no hace falta soportarlo.

**Secuencia de warp:**

1. **Alineación.** Unos segundos acelerando hacia el rumbo del destino
   elegido, a velocidad sublight normal (220u/s). Durante este tramo el
   jugador es un blanco legítimo — es la ventana de vulnerabilidad que le
   da sentido a interceptar a alguien.
2. **Duración de alineación por clase de nave**, no un valor fijo:
   cazadores/interceptores ~1,5-2s, naves grandes ~5-8s. Diferenciación de
   rol gratuita dentro de la naveteca FHI (41 naves ya catalogadas), sin
   tocar armamento — mismo principio que ya se aplicó con el tamaño de
   estación (4.2.1): la elección de nave pesa antes de que empiece el
   combate.
3. **Warp.** Una vez completada la alineación, la nave es intocable e
   inintervenible hasta llegar al destino (como en EVE). Interrumpir el
   viaje solo es posible **antes** de que la alineación termine, nunca
   durante el warp en sí.

**Pendiente de definir — interdicción.** Sin nada que impida iniciar la
alineación, la ventana de vulnerabilidad del punto 1 es la única
oportunidad de CONCORD (4.3) o de un perseguidor: puede ser suficiente
para el diseño, pero es una decisión pendiente, no una omisión. Falta
decidir si existe un módulo tipo scrambler/disruptor de corto alcance que
impida entrar en warp dentro de su radio, y si ese radio se calibra contra
el tamaño de chunk (5.5) para que un enganche no arrastre a los POIs
vecinos.

**Otras pendientes:** valores exactos de tiempo de alineación por clase de
nave; si hay algún coste (combustible/energía) por salto o es gratuito una
vez alineado; si se puede cancelar un warp ya en curso desde el propio
piloto (p. ej. para abortar si el destino resulta hostil) o es siempre
hasta llegar.

### 5.7.1 Estado actual del prototipo — versión simplificada, no el diseño final

Lo que hay implementado en el código ahora mismo **no es** el modelo de
"lock a un destino reconocido + alineación" descrito arriba — es una
versión mucho más simple, pensada como peldaño intermedio mientras no
existen POIs/destinos reconocibles en el chunk fijo de fase 0:

- No hay destino elegido. El warp es un **impulso en la dirección actual
  de vuelo** (el vector velocidad en el momento de completarse la carga),
  no un viaje dirigido a un punto.
- **Carga por tiempo fijo** (10s en la única nave que existe ahora, FHI
  Wren) en vez de alineación proporcional a la distancia al destino — no
  hay destino del que calcular una distancia todavía.
- Requiere velocidad ya distinta de cero para activarse (si la nave está
  parada al completarse la carga, no pasa nada — sin dirección de vuelo no
  hay hacia dónde impulsarse).
- Al activarse: invulnerabilidad + velocidad = 500% de la máxima, sin
  control manual (ni giro ni empuje) hasta cancelar a mano o topar con el
  borde del mundo.
- Enfriamiento de 30s tras iniciar la carga (no tras completarla).
- Botón dedicado en el HUD (verde, junto al de minar) + tecla `E`.

**Por qué esta diferencia es temporal, no una decisión definitiva:** el
modelo de destino+alineación necesita POIs reconocibles (5.5.1/5.6.1) que
todavía no existen como objetos en el chunk fijo del prototipo. En cuanto
haya destinos reales a los que apuntar, este impulso direccional debería
evolucionar hacia (o convivir con) el modelo completo de esta sección —
no se ha descartado nada, solo se ha aplazado por dependencia técnica.

### 5.8 Sincronización cliente-servidor (decidido en el prototipo)

El servidor es siempre la autoridad — el cliente nunca decide la posición
real de nadie, solo la predice/interpola visualmente:

- **Predicción local**: la propia nave se mueve al instante en pantalla
  según el input, sin esperar confirmación del servidor. Si la posición
  predicha se desvía demasiado de la última confirmada por el servidor
  (paquete perdido, lag puntual), se corrige suavemente en vez de
  teletransportar de golpe.
- **Interpolación de jugadores remotos**: se dibujan con un pequeño
  retraso (~100ms) interpolando entre las dos últimas posiciones reales
  recibidas del servidor, en vez de saltar bruscamente cada vez que llega
  un paquete de red (que llega más lento que el framerate de render).
- **Límite del mundo**: se aplica por clamp de posición en el servidor
  (autoridad real); el cliente solo dibuja el borde visual.
- Este enfoque nació resolviendo un bug del prototipo (jugadores viendo
  posiciones distintas entre sí) pero es la técnica estándar de netcode
  para cualquier MMO en tiempo real — se mantiene como decisión de
  arquitectura para cuando exista el sistema de chunks dinámico, no es
  algo exclusivo del chunk fijo de fase 0.
- Es además el requisito que hace viable bajar `patchRate` bajo carga
  (5.4): sin interpolación, menos parches se notarían como tirones.

## 6. Territorio y organizaciones

- Jerarquía: `jugador → corporación → alianza` (nombres provisionales).
- El dominio de un chunk en nullsec se marca físicamente con estructuras
  (tipo citadels de EVE / estaciones de Avorion).
- La propiedad puede ser de un jugador individual, una corporación o una
  alianza/coalición.

### 6.1 Corporaciones

- **Roles y permisos configurables**: no es solo "líder + miembros" — se
  puede definir quién dentro de la corp puede minar de las reservas
  comunes, construir/modificar estructuras, gastar de la tesorería, invitar
  o expulsar miembros, etc. Similar en espíritu a los roles de EVE Online.
- **Tesorería compartida**: la corporación tiene fondos propios en créditos
  (independientes de las cuentas personales de cada miembro), alimentados
  presumiblemente por cuotas, ventas de recursos comunes, o impuestos sobre
  actividad de miembros (a definir).
- **Fundar una corporación no es libre desde el minuto uno**: hay algún
  requisito de entrada — dado que no hay niveles de personaje (ver sección
  12), este requisito debe ser económico/social (coste en créditos,
  reputación, o similar), no de progresión de personaje. Evita spam de
  micro-corps vacías y le da peso a la decisión de fundar una.

**Pendiente de definir:** requisito exacto para fundar una corp (coste en
créditos, reputación, u otro criterio no ligado a nivel de personaje),
catálogo completo de permisos configurables, cómo se alimenta la tesorería
común, estructura de alianzas (¿es solo un grupo de corporaciones aliadas,
o tiene su propia tesorería/permisos como las corps?), límite de miembros
por corp o alianza.

### 6.2 Conquista y mantenimiento de territorio

**Pendiente de definir:** mecánica de conquista (¿asedio, ventana de
vulnerabilidad, timers como en EVE?), costes de mantener territorio
(¿upkeep periódico en créditos/recursos, o solo el riesgo de defenderlo?).

## 7. Arquitectura de datos (borrador)

**Supabase (persistente, autoridad global):**
- `players`, `corporations`, `alliances`
- `chunk_ownership` (qué chunk pertenece a quién)
- `discovered_chunks` (qué está revelado)
- Posición/inventario/estado de nave cuando el jugador no está en una room activa

**Colyseum (efímero, por chunk activo):**
- Estado en tiempo real de naves, proyectiles, asteroides, NPCs dentro de ese sector
- Se sincroniza contra Supabase al crear/destruir la room

### 7.1 Persistencia real — implementada en v0.3.0

El sustituto de `localStorage` queda retirado. Hay cuentas de verdad,
personajes por cuenta y progreso guardado en servidor.

**Identificación: correo y contraseña** (v0.4.0), con casilla de mantener
la sesión iniciada.

Se probó primero con enlace mágico al correo, sin contraseñas, y se
descartó por dos razones:

1. **Obliga a salir del juego para entrar al juego.** El jugador tiene que
   irse a su aplicación de correo, buscar el mensaje y volver. En un juego
   eso es una barrera desproporcionada, y peor aún en móvil, donde salir de
   la pestaña puede costar recargar toda la partida.
2. **No escala más allá del desarrollador.** El servicio de correo que
   Supabase trae de serie solo envía mensajes a los dueños del proyecto y
   con un límite de unos pocos por hora. Funcionaba en las pruebas
   únicamente porque el probador era el dueño; ningún otro jugador habría
   recibido nunca su enlace.

**Consecuencia asumida:** sin correo saliente propio no hay recuperación de
contraseña. Si un jugador la olvida, la cuenta se recupera a mano desde el
panel. Es aceptable en fase cerrada y **deja de serlo antes de abrir el
juego a desconocidos**: conectar un servicio de correo propio es requisito
previo a la apertura, y con él la recuperación funciona sola.

**Dónde se guarda la sesión.** La casilla elige entre un almacén que
sobrevive a cerrar el navegador (por defecto) y otro que se borra al cerrar
la pestaña, para dispositivos prestados o compartidos.

#### 7.1.1 Login dormido durante el desarrollo

**El login está construido pero desactivado** (`LOGIN_ENABLED = false` en
`client/src/cuenta.js`). Durante la fase de pruebas, pedir credenciales en
cada sesión de prueba cuesta más de lo que aporta.

**No se desactiva saltándose el sistema.** Con el login dormido, el juego
crea al vuelo una **cuenta anónima**: una cuenta real en la base de datos,
sin correo asociado. Los personajes siguen viviendo en Supabase, con su
límite de 5, sus nombres únicos, sus reglas de escritura y su progreso
guardado por el servidor.

Esto importa más de lo que parece. La alternativa —volver a guardar
personajes en el navegador mientras dure el desarrollo— crearía **un
segundo camino que nadie prueba**: todo funcionaría en pruebas por una vía
distinta de la que usarán los jugadores, y el día de activar el login
habría que volver a probarlo entero, con los fallos apareciendo justo
cuando hay gente mirando. Con cuentas anónimas, las pruebas diarias
ejercitan exactamente el mismo recorrido que el juego final; lo único que
desaparece es la pantalla.

**Degradación:** si las sesiones anónimas no están habilitadas en el panel
de Supabase, el juego enseña la pantalla de login normal en lugar de
quedarse en blanco.

**Coste asumido:** una cuenta anónima vive en el navegador. Borrar los
datos del navegador la deja huérfana junto con sus personajes. Es
aceptable en pruebas y es precisamente la razón de que exista el login.

**Cuándo despertarlo:** cuando haya contenido y jugadores reales, es decir,
cuando perder una cuenta empiece a doler. Se cambia una constante a `true`
y nada más. Antes de ese momento hay que resolver el correo saliente (7.1),
o no habrá recuperación de contraseña.

**Tablas:**

| Tabla | Contiene |
|---|---|
| `auth.users` | Cuentas (lo gestiona Supabase) |
| `characters` | Personajes: nombre, cuenta propietaria, fechas. Máx. 5 por cuenta |
| `character_state` | Estado de vuelo: nave, posición, velocidad, orientación, casco, carga |

**Quién puede escribir qué — la regla que sostiene todo lo demás.** El
navegador puede crear, listar y borrar sus propios personajes, y nada más.
**No tiene permiso para escribir en `character_state`.** Posición, casco y
carga solo los escribe el servidor del juego, que usa una clave de
servicio guardada en una variable de entorno.

Esto no es una precaución de más: si el navegador pudiera escribir su
propio estado, cualquiera podría declararse 50.000 unidades de mineral en
bodega sin haber minado nunca. La base de datos lo impide por sí misma,
aunque alguien modifique el código del cliente.

**Cadena de comprobación al entrar a jugar.** El cliente manda dos cosas al
servidor: el testigo de sesión que le dio Supabase y el identificador del
personaje elegido. El servidor, antes de dejarlo entrar:

1. Verifica contra Supabase que el testigo es auténtico y no ha caducado
   → obtiene de quién es la cuenta.
2. Comprueba que ese personaje pertenece a esa cuenta.

Sin el paso 2, bastaría con conocer el identificador del personaje de otro
para jugar con su nave. El identificador no es un secreto; la propiedad
sí se comprueba.

**Reglas aplicadas en la base, no en el cliente.** El límite de 5
personajes y la unicidad del nombre (ignorando mayúsculas) viven en la
base de datos. Cualquier regla que solo viva en el navegador es una
sugerencia, porque el navegador es del jugador. Además, crear un personaje
crea automáticamente su estado inicial, de forma que no puede existir un
personaje sin estado aunque el servidor falle justo después del alta.

**Ritmo de guardado.** No se escribe cada tick: veinte escrituras por
segundo y por jugador fundirían la base sin aportar nada. Se guarda:

- cada 30 segundos mientras se juega,
- al salir de forma explícita,
- al expirar la ventana de reconexión sin que el jugador vuelva,
- al cerrarse la sala.

Perder los últimos segundos de vuelo si el servidor cae es irrelevante;
perder la sesión entera no lo es. Los dos últimos casos son los que de
verdad importan, porque cerrar el móvil de golpe es la forma habitual de
terminar una partida en este juego.

**Degradación deliberada.** Si faltan las variables de entorno, el
servidor arranca igual y el juego funciona sin guardar, avisando por
consola. Una configuración incompleta deja el juego jugable en vez de
tirarlo abajo.

**Pendiente:** conectar un servicio de correo propio antes de abrir el
juego (bloquea la recuperación de contraseña y cualquier aviso por email);
guardar la nave elegida cuando existan varias (hoy todos
los personajes vuelan la lanzadera inicial); mover a la base la bodega de
mineral separada (8.2.2) cuando exista; copias de seguridad, que el plan
gratuito de Supabase no incluye (ver 14).

## 8. Mecánicas

- Minado / recolección de recursos (rareza según distancia a la entrada, tipo Avorion)
- **Fabricación / crafteo — núcleo del juego desde el inicio.** Fuera de la
  estación hub NPC, todo lo que existe (naves, estructuras, mejoras) lo
  construyen los jugadores. Ver 8.1.
- **Modo a pie (estilo GTA2, cenital)** — dentro de estaciones (hub NPC
  inicial y, a futuro, estaciones de jugadores). Ver 4.2.
- Combate (incluye fauna alienígena hostil, no solo PvP)
- Comercio (mercados formales en estaciones con créditos, trato libre entre jugadores fuera de eso — ver sección 9)
- Progresión de nave / construcción de estructuras
- CONCORD como seguridad, no como dador de misiones tradicionales (a
  revisar más adelante)

### 8.2 Minado y recursos

Los recursos se organizan combinando dos ejes: **tipo** (minerales, gases,
componentes orgánicos, etc.) y **rareza** dentro de cada tipo (más raros
cuanto más lejos de la zona de entrada, en la línea de Avorion). No hay
restricción de zona por material del casco de la nave (a diferencia de
Avorion): el material afecta a **estadísticas y estética**, no bloquea
físicamente a qué zonas puede ir un jugador — el riesgo de adentrarse en la
frontera viene de CONCORD/fauna/otros jugadores, no de un límite técnico de
resistencia del casco.

#### 8.2.1 Quién puede minar — módulo abierto, rendimiento muy desigual

**Minar requiere un módulo que ocupa ranura, y ese módulo puede montarse
en cualquier casco.** No hay una lista blanca de naves autorizadas: si
sacrificas una ranura, minas.

**Pero las naves mineras dedicadas extraen muchísimo más**, no un poco
más. La diferencia es de orden de magnitud, no de porcentaje. Esa
magnitud es lo que hace que la decisión signifique algo:

- Si la diferencia fuera pequeña (×2), lo óptimo sería minar siempre con
  nave de combate: minas casi igual y encima puedes defenderte. La nave
  minera no existiría en la práctica.
- Con una diferencia grande (~×10 como cifra de trabajo), minar con un
  casco genérico es **un apaño**: sirve para rascar un asteroide de paso,
  para salir de un apuro o para empezar. Extraer en serio obliga a sacar
  la nave minera, que es lenta, frágil y va cargada.

Ese es justamente el objetivo de diseño. La nave minera es **un blanco**:
el jugador que quiere producir de verdad tiene que exponerse, y eso crea
por sí solo la necesidad de escolta, la tentación del robo y el motivo
para tener territorio seguro. Es contenido social que sale gratis de una
sola decisión numérica — al contrario que un sistema donde todo el mundo
mina cómodamente en su nave de combate, que no genera ninguna
interacción entre jugadores.

Consecuencias que esto obliga a respetar en el resto del diseño:

- **La bodega acompaña al bonus.** Una minera que extrae ×10 pero
  transporta lo mismo que una fragata no gana nada: haría diez viajes.
  Bodega y rendimiento de extracción van juntos.
- **El bonus vive en el casco, no en el módulo.** El mismo módulo montado
  en una minera rinde mucho más que en un crucero. Si el bonus estuviera
  en el módulo, bastaría con comprar el módulo bueno y montarlo donde
  fuera.
- **Ocupar ranura tiene que doler.** Si un acorazado puede llevar el
  módulo sin renunciar a nada relevante, la restricción es decorativa.

**Pendiente de definir:** el multiplicador exacto por clase de casco
(~×10 es cifra de trabajo, no medida); si hay varios niveles de módulo
minero.

#### 8.2.2 Dos arquetipos de nave minera — autónoma e industrial

No hay una sola "nave minera", hay **dos roles distintos**, y la
diferencia entre ellos no es de potencia sino de si puedes jugar solo:

**Minera autónoma** — extrae bastante y lleva **bodega de mineral
propia**, separada del pequeño espacio de carga general de la nave.
Está pensada para el **minero solitario**: sales, llenas, vuelves, vendes.
Es autosuficiente. No es la forma más eficiente de extraer, pero es la
única que funciona sin depender de nadie.

**Minera industrial** — extrae **muchísimo más**, pero con bodega
ridícula. Se llena en poco tiempo y entonces deja de servir. Es
deliberadamente **inviable en solitario**: obliga a montar una operación
con **hauleres y cargueros** que retiren el mineral mientras la minera
sigue extrayendo.

La lógica de diseño es que el eje de progresión no sea "nave mejor" sino
**"organización mejor"**. La industrial no es un upgrade de la autónoma
que se compra y ya: es una nave que solo rinde si tienes gente. Un jugador
solitario con la nave industrial extrae peor que con la autónoma, aunque
la industrial mine el triple. Eso convierte a la corporación (§6) en algo
que sirve para producir, no solo para pelear por territorio.

**La bodega de mineral es un inventario aparte.** No es "más espacio de
carga": es un compartimento que solo acepta mineral bruto, y convive con
la bodega general pequeña donde caben módulos, munición y demás. Se
separan porque si fueran el mismo saco, el jugador podría vaciar la
bodega general para minar más, y la restricción de la industrial —que es
todo el punto de su diseño— se esquivaría llevando la nave vacía.

**Pendiente de definir:** cifras concretas de extracción y bodega para
cada arquetipo; cuántas naves del catálogo de 41 se reasignan a estos
roles (hoy ninguna es minera); si los gases y los orgánicos usan el mismo
módulo y la misma bodega o requieren los suyos.

#### 8.2.3 Consecuencia obligatoria — mover mineral entre naves

La minera industrial **no puede existir sin una forma de pasar el mineral
a otra nave en pleno espacio**, y esa mecánica no existe todavía. Es una
dependencia dura, no un adorno: sin ella, el arquetipo industrial es
simplemente una nave peor.

Tres formas posibles, con consecuencias distintas:

| Opción | Cómo funciona | Qué implica |
|---|---|---|
| **Contenedor flotante** | La minera suelta el mineral en un bulto que queda en el espacio; el carguero lo recoge | Lo más simple de implementar y ya encaja con la acción `loot` (15.4). **Cualquiera puede robarlo**, incluido un tercero que pase por ahí |
| **Transferencia directa** | Minera y carguero acercados, el mineral pasa de bodega a bodega | Sin riesgo de robo, pero obliga al carguero a quedarse quieto al lado — se convierte en blanco junto a la minera |
| **Bodega de flota compartida** | El carguero ofrece un compartimento al que la minera vuelca directamente | Lo más cómodo y lo menos interesante: elimina el momento de vulnerabilidad, que es justamente lo que hace la operación tensa |

El contenedor flotante es el candidato natural porque **reutiliza piezas
que ya están decididas**: la acción contextual `loot` y su icono ya
existen, y el robo de carga ajena ya es un acto agresivo definido que
dispara CONCORD (4.3). Introduce riesgo sin introducir sistemas nuevos.

**Pendiente de decidir:** cuál de las tres, o combinación; si el
contenedor flotante caduca con el tiempo; si volcar a un contenedor
propio y que otro se lo lleve cuenta como robo o hay concepto de
propiedad sobre el bulto.

**Pendiente de definir:** listado concreto de tipos de recursos y sus
niveles de rareza, si los gases/orgánicos tienen usos distintos a los
minerales (¿solo crafteo de módulos, o también consumibles/combustible?).

### 8.3 Construcción de naves

Sin decidir todavía si el diseño es libre por bloques/piezas (tipo Avorion
o Space Engineers, más complejo pero más profundo a largo plazo) o por
plantillas fijas mejorables con módulos (tipo EVE, más simple de
desarrollar y balancear). Es una decisión que puede esperar — afecta
mucho al alcance técnico y probablemente conviene decidirla cuando ya haya
un prototipo mínimo jugando con minado y combate básicos.

**Decisión tomada — clases de nave**: se adopta el sistema de clases de
EVE Online como escala de progresión: Shuttle → Frigate → Destroyer →
Cruiser → Battlecruiser → Battleship → Carrier → Dreadnought. Cada clase
sube en HP, carga y tripulación necesaria, y baja en velocidad — la
progresión natural del juego pasa por ir subiendo de clase, no solo de
equipo dentro de una misma nave.

**Fabricante — Fiji Heavy Industries (FHI)**: primer set de cascos base
del juego, uno de los astilleros humanos que trajo planos de construcción
al otro lado del wormhole (encaja con la premisa de 4.2: la estación hub
inicial vende equipo básico porque lo trajeron los propios humanos). Los
jugadores fabrican naves a partir de estos planos con licencia FHI; a
futuro pueden aparecer otros fabricantes (humanos o de las civilizaciones
NPC no-humanas de 1.1.1) con estética y estadísticas propias.

Catálogo actual: 41 modelos de casco (6 lanzaderas, 6 fragatas, 9
destructores, 6 cruceros, 5 cruceroacorazados, 5 acorazados, 3 portanaves,
1 dreadnought), con sprite 2D, estadísticas base y sonido de motor
(placeholder, pendiente de audio final) para cada uno. Los assets viven en
`client/public/ships/` (sprites, sonidos, `ships.json`) — es la misma
carpeta que usa el propio juego para renderizar las naves, no una copia
de referencia separada: cambiar un archivo ahí cambia el juego. Por ahora
todo el mundo usa la misma nave inicial (FHI Wren, lanzadera) —
selección/crafteo real de nave queda para cuando exista el sistema de
fabricación (8.3).

**Herramienta `client/public/naveteca/` — editor, no solo visor.** Cada
nave se puede editar desde la propia interfaz (nombre, clase,
descripción, stats) y se le puede sustituir el sprite o el sonido de
motor subiendo un archivo. El guardado tiene dos niveles, porque GitHub
Pages es hosting estático y no puede escribir en el repo por sí solo:
1. **Local (instantáneo)** — se guarda en `localStorage` del navegador y
   se ve reflejado al momento tanto en la naveteca como en el juego real
   (misma clave de almacenamiento, mismo navegador).
2. **Exportar parche** — genera un `.zip` con el catálogo fusionado y los
   archivos sustituidos, para aplicarlo al repo (ver sección 14) y que lo
   vea todo el mundo.

**Pendiente de definir:** armamento y módulos equipables por clase,
diferencias de rol dentro de una misma clase (algunos modelos priorizan
velocidad, otros tanque — ya reflejado ligeramente en las estadísticas
generadas, pero sin mecánica de módulos real todavía), coste de
fabricación de cada clase en recursos.

### 8.4 Combate

**Apuntado — decisión cerrada: no hay armas manuales.** Se descarta el
sistema híbrido que estaba apuntado aquí. **Todos los módulos son
automáticos**: se marca un objetivo y las armas disparan solas mientras el
bloqueo se mantenga. Ver 8.4.10 para qué hace entonces el jugador, que es
la parte importante.

**Pérdida al morir — es punitivo de verdad**: al morir en combate se puede
perder la **nave entera**, no solo la carga transportada. Esto tiene
implicaciones de diseño importantes a tener en cuenta más adelante:
- El coste de fabricar una nave debe estar calibrado contra el riesgo real
  de perderla — si es muy cara de construir y fácil de perder, la fricción
  puede ahuyentar a jugadores nuevos de salir de zona segura.
- Refuerza que la zona de entrada (con CONCORD) sea un espacio real de
  aprendizaje antes de arriesgar naves construidas con esfuerzo.
- Puede (a definir) generar un mercado de "naves desechables" baratas para
  minería/combate arriesgado en frontera, frente a naves de alto valor
  reservadas a zonas más seguras — decisión de balance, no cerrada aún.

**Pendiente de definir:** si queda algo recuperable tras perder la nave
(¿un pod/cápsula de escape, como en EVE, o el jugador simplemente
respawnea en la estación más cercana sin nada?), si hay seguro/reembolso
parcial, cómo funciona el looteo de los restos de una nave destruida por
otros jugadores.



### 8.4.1 Automatización y tareas offline

**Decisión: tres niveles de la misma mecánica, con el modelo matemático
puro (no simulación física) como base de los tres.**

| Nivel | Cuándo | Eficiencia | Requiere |
|---|---|---|---|
| Manual | Jugando activamente | 100% | Nada nuevo |
| Piloto automático online | Conectado, sin intervenir | ~65% | Nada nuevo — corre en el `update()` que ya existe |
| Tarea offline | Desconectado | ~40% | Persistencia real (Supabase, ver 14) |

**El modelo es siempre el mismo: orden persistente + evaluación
perezosa, nunca una nave simulándose sola en segundo plano.** El jugador
da una orden ("minar en el cinturón X hasta llenar bodega y volver") y el
servidor guarda `orden`, `nave usada`, `hora de inicio` y las stats
relevantes de esa nave en ese momento. No hay nada moviéndose de verdad
mientras tanto — es el mismo patrón ya usado para regeneración de
recursos y asedios (5.4.1): al jugador reconectar (o al consultarse la
orden), el servidor calcula cuánto tiempo ha pasado y resuelve el
resultado de golpe (viaje + minado + vuelta, con los tiempos de la propia
simulación existente).

**Por qué el piloto automático online no necesita nada nuevo.** A
diferencia de la tarea offline, la room ya está viva y el bucle de
simulación del servidor (`update()` en `ChunkRoom.js`) ya corre a tick
completo. Automatizar es sustituir el origen del input: en vez de leer el
input del jugador, la nave sigue una pequeña máquina de estados (ir a
destino → minar → volver) que empuja por ese mismo `update()`. Es, con
diferencia, la pieza más barata de las tres — se puede construir **antes**
de tener Supabase, y de hecho conviene por ese orden: sirve como el primer
tramo de la máquina de estados que luego reutiliza la tarea offline
completa.

**Los tres niveles no son un ajuste fino, son la palanca central de todo
el sistema** — mismo principio que ya rige `F0`/`k` en CONCORD (4.3.1) o
la estrella central del chunk (5.6.0): un número pequeño de parámetros
controla toda la sensación de balance. Aquí concretamente protege el
incentivo de jugar activamente sin quitarle progreso a quien no puede
estar pendiente de la pantalla — que es exactamente el público de un
juego pensado también para móvil.

**Descartado para esta fase: materializar la tarea offline como nave
física, interactuable/atacable, cuando un jugador real entra en el
chunk.** Se consideró como capa visual — un "fantasma" calculado por
posición + tiempo, dibujado solo cuando la room ya está despierta por
otro motivo — y ahí el coste adicional es casi cero, porque la room ya
está pagada por quien la despertó. El problema no está en pintarlo, está
en hacerlo interactuable: eso obliga a construir de golpe tres piezas que
hoy no existen —

- **Combate contra un jugador ausente**, con hitbox y resolución de daño
  reales, reutilizando el sistema de CONCORD (4.3.2) pero contra una
  nave que su dueño no puede defender ni ver.
- **Persistencia en caliente**: un impacto tiene que escribirse en el
  momento en que ocurre, no esperar a que el dueño se reconecte para
  resolver la tarea de una vez — rompe justo el patrón de escritura
  diferida que sostiene 5.4.1.
- **Equidad de pérdida**, del mismo tipo que ya existe para estaciones
  (custodia parcial, 4.2.4): sin ella, desconectarse para trabajar puede
  significar perder la nave sin haber podido reaccionar ni consentirlo.

Ninguna de las tres es un interruptor — son subsistemas enteros. Se deja
como expansión futura posible, no descartada para siempre, pero fuera del
alcance de la primera versión de esta mecánica.

**Pendiente de definir:** dónde se traza exactamente la frontera entre
"seguro" e "inseguro" a efectos de permitir órdenes offline (8.4.1.1);
catálogo de órdenes disponibles por clase de nave (¿una lanzadera solo admite una orden simple, una minera dedicada
encadena varias?); si existen mejoras (módulos, tripulación, skills) que
suban la eficiencia offline por encima del 40% base; tope de fantasmas
visuales simultáneos por chunk al despertar, mismo patrón que el tope de
naves CONCORD (4.3.2); si el piloto automático online se puede activar
con el jugador mirando otra pantalla del juego (mercado, fabricación) o
exige minimizar/salir del modo vuelo.

### 8.4.1.1 Alcance actual: solo automatización ONLINE

**Acotación, agosto 2026.** Todo lo offline queda aplazado. Lo que se
diseña y se construye ahora es únicamente la **automatización con el
jugador conectado**: dejar la nave minando, viajando o combatiendo NPCs
mientras se está AFK en el PC o con el móvil en el bolsillo.

El motivo es que el offline arrastra subsistemas enteros que hoy no
existen —combate contra jugador ausente, escritura en caliente, reparto
justo de la pérdida (ver el descarte al final de 8.4.1)— y diseñarlo ahora
significa decidir sobre piezas que aún no se pueden probar.

**Lo que sí importa ya, porque afecta al online:** la nave automatizada
está dentro del chunk y es **física e interceptable como cualquier otra**.
No hay atajo: si otro jugador te encuentra minando en automático, te puede
atacar igual que si estuvieras pilotando. Eso es deliberado y es lo que
impide que automatizar sea una forma de volverse inmune.

El resto de esta subsección se conserva como **notas para cuando llegue el
offline**, no como decisiones vigentes.

---

#### Notas aparcadas — qué se simula y qué se calcula (offline, futuro)

No todas las tareas automatizadas son iguales. Minar en un cinturón,
transportar carga de un sistema a otro y combatir a NPCs tienen costes muy
distintos, y meterlas todas en el mismo saco de "idle" llevaría a simular
cosas que no hace falta simular o, peor, a calcular cosas que otros
jugadores deberían poder interceptar.

**La regla, y de ella se derivan todas las demás:**

> Se **simula físicamente** aquello que otro jugador debe poder
> interrumpir. Se **calcula matemáticamente** todo lo demás.

No es una regla de rendimiento disfrazada de diseño: es la misma razón por
la que 5.4 descarta instanciar chunks. Si una nave cargada de mineral
cruza un sistema hostil resolviéndose con una fórmula, **emboscar deja de
existir**, bloquear un punto de salto deja de significar nada y todo el
dominio de territorio (§6) se queda sin dientes. La intercepción es
contenido, y el contenido no se puede optimizar hasta hacerlo desaparecer.

**Aplicada a los casos concretos:**

| Tarea | Zona segura (CONCORD) | Zona insegura |
|---|---|---|
| Viajar / transportar carga | Cálculo. Nadie puede interceptarte, así que mover la nave no aporta nada | **Nave física**, interceptable, con su firma y su velocidad reales |
| Minar en un cinturón | Nave física si el chunk está despierto; cálculo si duerme | Igual, y por eso minar lejos de casa es arriesgado |
| Combatir NPCs | Nave física — hay combate real | Nave física |
| Cualquier tarea con el chunk dormido | Cálculo | Cálculo (no hay nadie que pueda interceptar) |

**La pieza que hace que esto no se contradiga: el chunk dormido.** Un chunk
sin nadie dentro no existe (5.4.1). Si no hay nadie, tampoco hay nadie que
pueda emboscarte, así que resolver tu viaje con una fórmula no le quita
nada a nadie. Cuando alguien despierta el chunk, se calcula dónde estaría
tu nave según el tiempo transcurrido y **se materializa ahí**, a partir de
ese momento física e interceptable.

Es el mismo patrón de orden persistente y evaluación perezosa que ya
sostiene 5.4.1, aplicado a naves en tránsito en lugar de a recursos. No
hay nada simulándose en segundo plano en ningún momento: hay una orden con
fecha, y una nave que aparece cuando hace falta que aparezca.

**Corolario:** si estás dentro del chunk, tu nave es física — ya estás
pagando ese coste. El cálculo se reservaría para lo que nadie mira.

**Cuando llegue el momento**, el caso difícil será la nave automática en
zona insegura con el dueño desconectado: destruirla exige las tres piezas
que 8.4.1 dejó fuera de alcance. Decisión aplazada hasta entonces.

### 8.4.2 Resolución del disparo — matemática, no proyectiles

**Decisión, y manda sobre todo lo demás del combate: los disparos no son
objetos que vuelan por el espacio.** El servidor decide en el instante del
disparo si acierta y cuánto daño hace, lo aplica y manda un mensaje. El
cliente dibuja el fogonazo, el rayo o la traza; ese dibujo es puramente
cosmético y no existe para el servidor.

La alternativa —cada disparo como entidad con posición, replicada y
comprobada contra todas las naves cada tick— escala fatal. Cincuenta naves
con seis torretas disparando una vez por segundo son trescientas entidades
nuevas por segundo, cada una comprobada contra cada nave veinte veces por
segundo. Funciona perfectamente con cuatro amigos probando y funde el
servidor el día que la batalla importa, que es exactamente el día que no
puede fallar.

**Encaja de forma natural con la decisión de 8.4.10**: como no hay armas
manuales, nadie espera ver una bala en vuelo ni esquivarla mirándola. El
disparo instantáneo no es una concesión al rendimiento que el jugador
sufra, sino exactamente lo que el sistema promete.

**Ciclos largos, no fuego continuo.** Cada disparo es un mensaje. Un arma
que dispara cada 3 segundos genera un mensaje; una ametralladora a 10
disparos por segundo genera treinta veces más para el mismo daño. Los
ciclos de arma se sitúan en el rango de 2 a 5 segundos, y el tiempo de
recarga **no se replica**: el cliente lo cuenta solo desde el disparo, que
para eso conoce el arma.

**Las torretas se agrupan.** Seis torretas iguales disparan como una sola
y se resuelven con un cálculo, no con seis. La diferencia entre llevar dos
o seis torretas es el daño de ese cálculo, no el número de cálculos.

### 8.4.3 Capas defensivas y tipos de daño

**Dos barras: escudo → estructura.** Todo el daño entra por el escudo
mientras quede; agotado, pasa a estructura. La estructura representa
conjuntamente casco, blindaje y compartimentos internos: no hay tercera
barra de armadura.

**Cuatro tipos de daño**, cada uno con color propio para que la interfaz
se lea de un vistazo (ver 15.3):

| Tipo | Color | Armas típicas |
|---|---|---|
| Cinético | Amarillo | Autocañones, railguns, coilguns |
| Térmico | Rojo | Láseres, plasma |
| Radiológico | Verde | Neutrones, gamma, tecnología alienígena |
| Iónico | Azul | Cañones de iones, aceleradores de partículas |

Escudo y estructura tienen **resistencias independientes** contra los
cuatro tipos. Esto no cuesta prácticamente nada en red, porque las
resistencias son parte del equipamiento: se mandan una vez al entrar y no
cambian salvo que el jugador active un módulo.

**Penalización por apilamiento — obligatoria.** El segundo módulo de la
misma resistencia rinde bastante menos que el primero, el tercero menos
aún. Sin esto, alguien apila cinco módulos térmicos, llega a inmunidad
efectiva y quedan facciones enteras del PvE trivializadas. Es la pieza que
convierte elegir resistencias en una decisión con techo en lugar de en una
carrera hacia el 100%.

**Perfiles de daño NPC predecibles.** Cada facción golpea con una mezcla
reconocible (por ejemplo 60% radiológico / 40% térmico), de modo que
preparar la nave para un contenido concreto forme parte de la partida:
identificar al enemigo, conocer su daño y sus vulnerabilidades, ajustar
resistencias, elegir armas, salir. El fitting es preparación de PvE, no
solo de PvP.

**Energía: existe, es visible, y solo la ve su dueño.** Los pocos módulos
activos (8.4.10) la consumen mientras estén encendidos, así que el jugador
**sí la administra**: mantener el reparador y el inhibidor a la vez vacía
la reserva, y quedarse seco en mitad de un combate significa no poder
reparar ni impedir que el otro huya. Decidir qué encender y durante cuánto
es la decisión de recurso del sistema, y por eso la barra tiene que verse.

Se administra también **pilotando**: alejarse para dejar de recibir daño y
que el reparador deje de ciclar es tan válido como apagarlo.

La energía **no se replica a los demás**: es el dato que más cambia de todo
el juego, drena y regenera de forma continua, y a nadie le sirve la ajena.
Va por mensaje privado al cliente afectado, igual que el botón de acción
contextual (15.5).

### 8.4.4 Tamaños de arma, tracking y firma

Cuatro tamaños: **Small, Medium, Large, Capital**. El tamaño no es una
escalera de potencia: cada uno está pensado para objetivos de su escala.
Un arma Capital puede disparar a una fragata; lo difícil es acertarle.

**Dos estadísticas hacen que eso funcione, y las dos son necesarias:**

- **Tracking** — si el arma es capaz de seguir el giro del objetivo.
  Depende de la velocidad angular: lo que importa no es lo rápido que va
  el objetivo, sino lo rápido que cruza el punto de mira.
- **Firma** — el tamaño aparente del objetivo. Un arma grande contra una
  firma pequeña pierde buena parte del impacto aunque el objetivo esté
  quieto.

La firma es **estadística de primer nivel**, junto a escudo y estructura.
Sin ella, una fragata detenida un segundo recibe el impacto completo de un
arma Capital y toda la filosofía de "la grande no barre a la pequeña" se
cae en el peor momento.

**Corto alcance:** más daño, mejor tracking, obliga a exponerse. Favorece
el combate cuerpo a cuerpo.
**Largo alcance:** menos daño, mucho más alcance, peor tracking. Sufre
mucho cuando algo rápido consigue acercarse.

### 8.4.5 Familias de torretas — y por dónde empezar

El objetivo final son dos familias (corta y larga) por tipo de daño:

| Daño | Corto alcance | Largo alcance |
|---|---|---|
| Cinético | Autocañón | Railgun |
| Térmico | Plasma | Láser |
| Radiológico | Proyector de neutrones | Arma gamma |
| Iónico | Cañón iónico | Acelerador de partículas |

Con cuatro tamaños son **32 variantes**, y esa cifra no es un objetivo de
la primera versión. Cada variante son arte, icono, sonido, balance y
pruebas.

**Se empieza por un solo tamaño, Medium: 8 armas.** Con eso ya se puede
saber si el sistema es divertido, que es la única pregunta que importa
ahora. Los tamaños multiplican el mismo trabajo y no aportan nada hasta
que existan naves de escalas distintas peleando a la vez. La nomenclatura
no está cerrada.

### 8.4.6 Clases de nave y roles

**Principio: el tamaño determina qué armamento montas; el casco determina
qué haces bien con él.** Dos naves con armas Medium pueden comportarse de
forma completamente distinta — un crucero brawler con bonos de tracking y
escudo activo, frente a un battlecruiser de artillería con bonos de
alcance y mucha estructura.

| Escala | Clases | Notas |
|---|---|---|
| Small | Fragatas, destructores | Interceptor, tackle, exploración, EWAR ligero, anti-fragata |
| Medium | Cruceros, battlecruisers | La franja más versátil; battlecruiser = plataforma pesada |
| Large | Acorazados | Núcleo de flota, artillería, tanque pesado |
| Capital | Dreadnoughts, carriers, supercarriers | Anti-capital, anti-estructura, proyección |

**Los cascos llevan bonos** (capacidad o regeneración de escudo, reparación
de estructura, resistencias, daño, tracking, alcance, velocidad, EWAR) que
orientan la nave hacia un papel sin impedir experimentar.

**Una nave grande no es una versión mejor de la pequeña.** Un acorazado
tiene mucho más aguante y daño; una fragata tiene movilidad, firma
pequeña, velocidad angular y tackle, y puede acercarse hasta hacer muy
difícil que las armas Large la toquen. De ahí que incluso una nave carísima
necesite escolta, que es lo que hace que las flotas tengan composición.

Las excepciones (un battlecruiser con armas Large, pagándolo en tanque,
tracking o ranuras) sirven para crear cascos memorables, no para ser la
norma.

**Los fighters de carrier son la entidad más cara del juego.** Cuarenta
cazas por supercarrier y seis supercarriers son 240 entidades extra
moviéndose en la misma batalla en la que ya hay demasiado. **Un escuadrón
es UNA entidad con un número dentro**, no N naves; el cliente puede dibujar
varios cazas alrededor de esa única entidad. Sin esta regla, los capitales
son directamente inviables.

**El catálogo actual no da para este esquema.** De las 41 naves hay 9
destructores, 6 lanzaderas, 6 fragatas, 6 cruceros, 5 battlecruisers, 5
acorazados, 3 carriers, **1 dreadnought y ningún supercarrier**. Las
lanzaderas tampoco encajan como clase de combate. Habrá que ampliar el
catálogo por arriba o recortar las clases capitales del diseño.

#### 8.4.6.1 Estadísticas físicas reales por clase — implementado (v0.5.7)

Hasta esta versión, giro y aceleración eran **una única constante global**
para todo el juego (180°/s, 300u/s²) — literalmente los valores pensados
para la lanzadera FHI Wren, aplicados también al crucero del jugador y al
crucero NPC. HP/escudo/firma sí eran ya del crucero (Warden/Bastion), pero
a mano, sin catálogo detrás. Resultado: un crucero con la vida de un
crucero pero el manejo de una lanzadera.

Corregido con un catálogo real en el servidor
(`server/data/shipStats.js`, copia recortada — solo id/clase/HP/velocidad
— del catálogo del cliente en `client/public/ships/ships.json`, para no
depender de rutas cruzadas al desplegar en Render):

- **Modelo de masa, no números sueltos.** Giro y aceleración no son un
  valor fijo por clase: salen de dividir el **empuje/par del motor**
  (fijo por clase — es el diseño del casco) entre la **masa** de esa nave
  concreta (F = m·a). Motivo: cuando en el futuro haya carga en bodega,
  blindaje extra o módulos de estabilización de inercia, todos esos
  sistemas cambian "cuánto pesa la nave ahora mismo" — con masa como
  número central, tocar UN valor cambia giro Y aceleración de forma
  coherente, sin retocar dos stats a mano por cada efecto.
- **Simplificación de este prototipo: masa = HP.** No es realista (el HP
  mezcla blindaje, casco e interior, que no pesan igual), pero da una
  nave más pesada dentro de su propia clase un pelín más torpe que una
  más ligera de la misma clase — mismo tipo de variación que ya tenían
  HP y velocidad entre naves de una clase. El día que haya masa "real"
  separada del HP, se cambia solo de dónde sale `ship.mass`, sin tocar el
  resto.
- **Empuje y par son del casco** (fijos por clase, iguales para toda la
  clase — representan los motores de fábrica de ese diseño), calibrados
  para que en la masa media de la clase el giro/aceleración caigan cerca
  de un objetivo de diseño (de 260°/s y 520u/s² en lanzadera a 9°/s y
  30u/s² en dreadnought) — es lo que hace que un dreadnought SE SIENTA
  pesado y no solo "tenga más HP".
- **Por nave individual dentro de su clase**: escudo = 60% del HP (mismo
  ratio que ya se usaba a mano para Warden y Bastion) y firma = una
  constante × √HP, calibrada para que el crucero del jugador dé ≈120 de
  firma — el valor fijo que ya llevaba todo el combate (jugador, NPC, y
  `signatureRef` del arma en 8.4.3) — así el crucero apenas cambia y el
  resto de clases queda escalado de forma consistente a partir de ese
  punto real.

**Sigue siendo solo una nave por rol** (jugador = crucero Warden
`cruiser_01`, NPC hostil = crucero Bastion `cruiser_04`) — la selección
de nave por el jugador (13, "Todavía fuera del prototipo") no está
implementada todavía. Lo que cambia es que ahora esos dos roles leen sus
números reales de un catálogo con las 41 naves ya cargadas, en vez de
constantes sueltas — el día que haya selección de nave, cada jugador se
resuelve por su `shipId` sin tocar la física del servidor.

**Bug real encontrado al probar esto en caliente (no relacionado con el
catálogo, pero descubierto gracias a él):** el esquema `Player` pone
`structure = 100` por defecto en su constructor. El código que debía
aplicar las stats del crucero comprobaba `if (!player.structure)` antes
de asignarlas — pero 100 es un valor verdadero, así que esa comprobación
nunca disparaba. Un piloto invitado, o un personaje recién creado sin
partida guardada todavía, entraba con 100 HP fijos en vez de los 698 del
crucero. Corregido distinguiendo explícitamente "se restauró de una
partida guardada" de "es la primera vez" en vez de fiarse de si el campo
ya tenía algo dentro.

### 8.4.7 Alcance contra degradación — restricción dura

**Decisión: hay francotiradores de verdad. Por tanto el radio de
replicación no se degrada nunca.**

El conflicto es real y era invisible: la escalera de 5.4 preveía estrechar
el área de interés hasta 900 unidades bajo carga, mientras que las armas de
largo alcance existen precisamente para disparar más lejos. Combinadas, un
francotirador a 2500 unidades **estaría matando a alguien cuyo cliente no
sabe que existe**, justo en el momento de máxima carga, que es cuando hay
batalla, que es cuando peor se puede permitir.

De ahí sale una regla que ata dos partes del diseño:

> **El alcance máximo de arma del juego define el suelo del radio de
> replicación.** Nunca se puede degradar por debajo.

**Cifra de trabajo: alcance máximo 3000 unidades**, que es exactamente el
radio de área de interés ya fijado en 5.4. No es casualidad buscada: se
elige así para que las dos decisiones encajen sin tocar ningún número
existente. Si algún día se quiere un arma que llegue más lejos, hay que
subir también el suelo de replicación, y eso tiene coste.

Lo que se degrada en su lugar es la **frecuencia** (ver la tabla de 5.4):
lo lejano sigue estando, pero se refresca más despacio. A 2500 unidades y
con la cámara alejada la nave ocupa poquísimos píxeles, así que refrescarla
3 veces por segundo en vez de 15 no se nota y cuesta una quinta parte.

**Y quien te dispara nunca va despacio:** una nave que te tenga bloqueado o
que te haya disparado hace poco se replica a frecuencia completa esté donde
esté. Son pocas entidades por jugador y elimina el único fallo grave que
este esquema podría tener.

**Consecuencia para la interfaz (15.6):** si te pueden disparar desde fuera
de la pantalla, hace falta un indicador de dirección del daño en el borde.
Sin él, morir a manos de algo invisible es indistinguible de un fallo del
juego.

### 8.4.8 Qué viaja por la red

| Dato | Replicado a todos | Motivo |
|---|---|---|
| Escudo, estructura | Sí | Cambian con el daño y todos deben verlo |
| Firma, resistencias | No | Son del equipamiento: se mandan al entrar |
| Energía | Solo al dueño | Cambia continuamente y a nadie le sirve la ajena |
| Recarga de arma | No | El cliente la cuenta desde el disparo |
| Impacto de disparo | Evento puntual | Un mensaje, no una entidad que vuela |

**Los restos caducan.** Una batalla de cien naves deja cien pecios. Sin
caducidad, el sistema acumula basura permanente que hay que replicar a todo
el que pase por allí para siempre.

### 8.4.10 Qué hace el jugador — pilotar, no microgestionar

**Decisión: no hay armas manuales, y los módulos activos se reducen a unos
pocos botones** — cinco en el peor de los casos. El jugador se dedica a
**pilotar la nave, posicionarla, gestionar objetivos y mantener conciencia
situacional**, con un puñado de interruptores encima.

Los botones previstos, siempre asociados a tener un objetivo fijado:

| Botón | Qué hace |
|---|---|
| Disparar | Enciende las armas contra el objetivo fijado |
| Tanque activo | Reparador de escudo o estructura |
| Ralentizador | Reduce la velocidad del objetivo |
| Inhibidor de warp | Le impide huir |
| (reserva) | Un quinto según casco: EWAR, sobrecarga, etc. |

No es "cero micromanejo": es **el mínimo que hace falta para que haya
decisiones**, que es más o menos donde acaba EVE en la práctica una vez
descontado lo que allí hace el piloto automático.

**La diferencia con EVE, y es la que justifica todo el sistema: en EVE no
pilotas.** Se da una orden ("orbitar a 500") y el piloto automático la
ejecuta; la habilidad del jugador está en el micromanejo de módulos. Aquí
el vuelo es newtoniano y manual desde v0.1 — **la nave la llevas tú**.
Trasladar además el micromanejo de EVE encima sería pedir dos trabajos a la
vez y hacer ambos mal, sobre todo con un pulgar en un móvil (15.1).

Así que el reparto es el contrario: **el grueso de la habilidad vive en el
vuelo**, y encima van los pocos interruptores que de verdad cambian el
resultado de un combate.

**Por qué esto puede funcionar de verdad y no ser "orbitar y esperar".**
Porque el tracking depende de la **velocidad angular**, es decir, de lo
rápido que cruzas el punto de mira del otro, y eso es pura geometría: tu
distancia, tu velocidad y tu ángulo. En EVE esa geometría la resuelve el
piloto automático; aquí la construyes tú con el mando. Volar pegado y
rápido alrededor de un acorazado para que sus armas Large no te enganchen
deja de ser una orden y pasa a ser una maniobra que se te da bien o no.

**El posicionamiento ES la defensa activa.** No se esquivan disparos —no
existen como objetos (8.4.2)—; se esquiva *estadísticamente*, haciéndose
difícil de acertar. Eso preserva la sensación de pilotar sin ningún coste
de red.

**Riesgo asumido, y hay que vigilarlo:** si la geometría influye poco en el
resultado, el combate degenera exactamente en lo que se quería evitar. Para
que el pilotaje se sienta, hacen falta dos cosas:

1. Que la diferencia entre buena y mala posición sea **grande**, no un
   ajuste del 10%.
2. Que el jugador **vea** esa relación mientras vuela. Sin indicación de
   que está demasiado cerca, demasiado lejos o demasiado lento, no puede
   aprender a pilotar mejor y concluirá que su vuelo no hace nada. Esto es
   requisito de interfaz, no un adorno (15.6).

**Las decisiones en vivo del jugador** quedan así: a quién fijar y en qué
orden, a qué distancia y ángulo mantenerse, cuándo encender cada módulo,
cuándo romper el combate y hacia dónde huir.

**Coste en red: mínimo, y por un motivo concreto.** Lo que se envía al
pulsar un botón es el **interruptor, no cada ciclo**. Un reparador
encendido cicla cada pocos segundos durante minutos, pero el cliente manda
un único mensaje al encenderlo y otro al apagarlo; los ciclos los lleva el
servidor solo. Cinco botones que se pulsan unas cuantas veces por combate
no se acercan ni de lejos al coste del pilotaje, que ya viaja de forma
continua.

**Lo que otros ven de tus módulos: un solo número.** Que un ralentizador o
un inhibidor esté activo sí tiene que verse (el afectado necesita saber por
qué no puede huir). Replicarlo como cinco campos por nave serían quinientos
valores en una batalla de cien naves. Se replica en su lugar **un único
entero por nave donde cada bit es un módulo**: un campo en vez de cinco, y
solo cambia cuando alguien pulsa algo.

### 8.4.10.1 Combate automático y componente idle

**Decisión: todo se puede configurar en automático, estando conectado.**
El offline queda aplazado (8.4.1.1); lo que se construye ahora es el nivel
intermedio de 8.4.1 —piloto automático online, ~65% de eficiencia— pensado
para **jugar desde el móvil o estar AFK en el PC**. El jugador define
umbrales antes de salir —"repara por debajo del 60%", "inhibe si el
objetivo intenta huir", "dispara al más cercano"— y la nave se apaña sola
mientras él mira otra cosa.

**El manual siempre puede intervenir.** Tocar un botón sobreescribe al
automático en ese momento; no son dos modos separados entre los que hay que
elegir al empezar. Sin esto el juego se parte en dos juegos distintos.

**Los tres niveles no se comportan igual en combate que en minería, y es
importante no tratarlos como si sí.** Minar al 65% es minar más despacio.
Combatir al 65% contra alguien que va al 100% **no es perder un poco: es
perder**. El combate tiene realimentación —quien empieza perdiendo recibe
más daño, pierde módulos, pierde el escudo antes— así que una desventaja
del 35% no resta, multiplica.

De ahí una regla que hay que asumir explícitamente:

> **El combate automático es una herramienta de PvE, no de PvP.** Contra
> facciones NPC de perfil predecible (8.4.3) funciona: tardas más y gastas
> más. Contra un jugador que pilota, dejarlo en automático es entregar la
> nave, y como al morir se pierde la nave entera (8.4), la pérdida es real.

El juego debe **decirlo claramente** al activar el automático fuera de zona
segura. Y como el jugador está conectado, siempre puede volver y tomar el
mando: el automático es un respiro, no un compromiso irreversible.

**Coste en servidor — el riesgo real de esta fase.** Hay una nave de verdad
dentro del chunk y su piloto automático corre en el servidor. Cincuenta
naves en automático son cincuenta pilotos artificiales que el servidor
tiene que pensar, justo encima de la carga que ya se está intentando
degradar (5.4). Es la razón por la que este nivel necesita límites desde el
primer día y no cuando se note.

Restricciones que esto impone:

- **La IA de pilotaje corre a 2-4 Hz, no a 20.** Reevaluar la maniobra
  cuatro veces por segundo basta de sobra para orbitar y disparar.
- **IA barata a propósito**: mantener una distancia orbital, disparar al
  objetivo asignado, aplicar los umbrales configurados. Nada de predecir
  trayectorias ni buscar la posición óptima; eso es caro y además haría el
  automático demasiado bueno.
- **El automático entra en la escalera de degradación** (5.4): si el chunk
  satura, los pilotos automáticos son de lo primero que baja de frecuencia
  o se congela, por delante de cualquier jugador activo. Quien está
  jugando tiene preferencia sobre quien ha dejado la nave trabajando.
- **Límite de naves automáticas por cuenta en un mismo chunk.** Sin él,
  una persona despliega una flota entera en automático y el resultado es
  indistinguible de una granja de bots, con el coste de servidor
  correspondiente.

**Por qué el automático mediocre es lo correcto y no una limitación
técnica disfrazada:** si el piloto automático volara bien, el pilotaje
manual —que es donde se decidió poner toda la habilidad del juego
(8.4.10)— dejaría de importar. El 65% no es un castigo arbitrario: es lo
que mantiene en pie la decisión de diseño central.

### 8.4.10.1.1 Fallo en producción — orden de inicialización (v0.5.0)

El primer despliegue de v0.5.0 no arrancaba ninguna partida: fallaba al
crear la sala con `Cannot read properties of undefined (reading 'set')`.
El mensaje llegaba al jugador disfrazado de "error de conexión", que
llevó a sospechar primero de Supabase, luego de un desfase de versión
entre cliente y servidor, y solo al reproducirlo en aislamiento (fuera de
Render, con un cliente Colyseus real hablando con una copia mínima de la
sala) apareció la causa real.

**La causa era trivial una vez encontrada:** `spawnNpc()` escribe en dos
sitios, `this.state.npcs` (el estado replicado) y `this.npcBrains` (un
`Map` normal con la IA de cada NPC). `onCreate()` llamaba a `spawnNpc()`
casi al principio del método, pero `this.npcBrains = new Map()` se
inicializaba más abajo, en el mismo método. El NPC llegaba a crearse en
el estado replicado —esa escritura funcionaba— y reventaba en la
siguiente línea, sobre un `Map` que todavía no existía.

**La lección, más que el fallo en sí:** un método que depende de que
varias piezas de `this` ya existan es frágil si se llama antes de que
`onCreate` termine de montar todas esas piezas. La corrección no fue
tocar `spawnNpc`, sino mover su primera llamada (junto a la de
`spawnAsteroids`) al **final** de `onCreate`, después de todas las
inicializaciones. Cuando un método de la sala lee o escribe varias
propiedades de `this`, esas propiedades deben estar garantizadas antes de
la primera llamada — idealmente inicializándolas todas al principio de
`onCreate`, o llamando al método que las usa al final.

### 7.1.2 Segundo fallo en producción — unión prematura sin identidad (v0.5.2)

Tras corregir el fallo de `spawnNpc` (v0.5.1), el mismo mensaje —"Ese
personaje no existe o no es tuyo"— volvió a aparecer, esta vez de forma
persistente y sin relación con ningún despliegue en marcha. Solo le
pasaba a quien tenía **sesión recordada** de una vez anterior (casilla de
"mantener sesión iniciada" marcada); alguien sin sesión guardada no lo
veía.

**La causa:** al abrir la página, el juego iniciaba una unión completa a
la sala —con token de sesión y personaje— *antes* de que el jugador
hubiera llegado a elegir personaje, como optimización para tener la
conexión ya lista. Esa unión temprana viajaba con `characterId: null`.
Con sesión válida pero sin personaje que buscar, el servidor respondía
exactamente ese error. El intento fallido se guardaba y se **reutilizaba**
en el momento de la unión real, así que ni recargar la página lo
arreglaba: el personaje elegido de verdad nunca llegaba a comprobarse.

**La lección — no reutilizar un resultado obtenido antes de tener todos
los datos que ese resultado necesitaba.** "Adelantar trabajo mientras el
jugador todavía está decidiendo" es una optimización válida (aquí,
despertar el servidor de Render antes de que haga falta), pero solo para
la parte que no depende de una decisión pendiente. La unión a la sala sí
dependía de qué personaje se iba a elegir, así que no podía adelantarse:
se separó en dos pasos — despertar el servidor (sin identidad, seguro de
adelantar) y unirse a la sala (con identidad, solo cuando ya existe).

### 15.4.2 Fallos de interfaz en producción (v0.5.3)

Dos fallos de interfaz, distintos entre sí pero con la misma raíz: CSS y
HTML que se quedaron desincronizados al reescribir una pantalla.

**Botón "Crear cuenta" invisible.** El CSS del botón de login se escribió
para el `id` de la versión con enlace mágico (`#login-send-btn`); al
reescribir esa pantalla con botones separados de Entrar/Crear cuenta
(15.4, v0.4.0), el `id` cambió pero el CSS no se actualizó. El botón
secundario quedó con fondo transparente y sin color de texto propio,
prácticamente invisible sobre fondo negro. **Lección:** un botón "fantasma"
que no aparece en ningún registro de error — el navegador no avisa de un
selector CSS que ya no coincide con nada, simplemente deja de aplicarse en
silencio.

**Cambio de idioma "de golpe".** La pantalla de login no tenía ningún
estado oculto por defecto, a diferencia de la de intro. En el primer
pintado —antes de que corriera código— ya era visible, mostrando el texto
en español escrito directamente en el HTML. En cuanto la app detectaba el
idioma real del dispositivo y lo aplicaba, ese texto se sustituía. En un
teléfono con el navegador en inglés, eso se veía como un cambio brusco de
idioma; no era un fallo de detección, era una pantalla enseñada antes de
tiempo. **Corregido** ocultándola por defecto, igual que ya hacían las
otras dos pantallas previas al juego.

**Pendiente de decidir, no resuelto aquí:** hoy el idioma del dispositivo
gana sobre el español por defecto si el idioma detectado está entre los
disponibles. Es una decisión de producto válida, pero cabe preguntarse si
conviene forzar español por defecto independientemente del idioma del
teléfono, dado que el equipo de desarrollo y la base de jugadores inicial
son hispanohablantes.

### 8.4.10.2 Primera implementación — v0.5.0

**Primer combate jugable, en producción.** Sirve para validar si el
sistema se siente bien antes de ampliarlo. Alcance deliberadamente
mínimo: un arma, un enemigo, sin muerte permanente todavía.

- Nave inicial: **crucero** (FHI Warden). El armamento Medium no decía
  nada probado sobre una lanzadera.
- **Un arma**: autocañón Medium corto alcance. Daño = 170 en calidad
  perfecta, ciclo de 3 s, óptimo 600u + falloff 300u, tracking 0,8 rad/s.
- **Fijado**: 4 s, hasta 3 objetivos simultáneos, rango de fijado 2000u.
- **Botón de disparo + casilla de autodisparo**, ambos aparecen solo con
  objetivo bloqueado (15.4.1).
- Escudo, estructura y energía como tres barras reales.
- **Dos NPC** (FHI Bastion) por chunk, IA a 4 Hz: persiguen, orbitan a
  550u, disparan con las mismas fórmulas que el jugador. Reaparecen a los
  30 s.

**Balance verificado por simulación, no fijado a ojo.** El primer intento
(daño 110, regeneración de escudo 12/s) daba **inmunidad de facto**
orbitando pegado: 162 s de combate sin recibir un solo punto de daño,
comprobado simulando la pelea completa antes de tocar el cliente. Se subió
el daño a 170 y se bajó la regeneración a 5/s. Con eso: quedarse quieto
gana en ~24s (llega con 127/698 de estructura), orbitar en rango en ~42s
(133/698), orbitar pegado en ~63s pero es la opción más segura (231/698).
El orbiteo sigue siendo la defensa real que pedía 8.4.10, pero deja de ser
un techo de cristal invisible.

**Muerte: deliberadamente incompleta.** Al perder la estructura, la nave
reaparece a los 5 s en el centro con todo lleno. No se pierde la nave ni la
carga. El diseño (8.4) exige que morir cueste la nave entera, pero eso
necesita inventario, seguro y equidad de pérdida — ninguno existe aún. Una
penalización a medias sería peor que ninguna, así que se pospone entera en
vez de improvisar una versión floja.

### 8.4.10.3 Joystick analógico 360° y piloto crucero — implementado (v0.5.7)

Hasta esta versión el control era de 8 direcciones (WASD y el joystick
táctil cuantizaban a arriba/abajo/izquierda/derecha, sin diagonales
intermedias reales) y el joystick táctil era todo-o-nada: cualquier
desplazamiento por encima de la zona muerta empujaba a tope. Corregido con
tres cambios relacionados, todos server-authoritative:

- **360° reales.** El input ya no manda 4 booleans — manda un ángulo
  (radianes) y una magnitud (0..1, cuánto se ha desplazado el joystick;
  el teclado manda magnitud fija a tope). El servidor gira la nave hacia
  ESE ángulo exacto, no hacia el más cercano de 8 posibles.
- **Pivotar sin empuje.** Por debajo de `THRUST_THRESHOLD` (0.45) la nave
  gira hacia el rumbo marcado pero NO acelera — deja apuntar con un toque
  suave sin salir disparado. El giro en sí siempre va a velocidad angular
  completa en cuanto se supera `PIVOT_THRESHOLD` (0.12, la zona muerta
  real): un toque leve ya orienta la nave igual de rápido que uno a
  fondo, solo cambia si además empuja.
- **Empuje progresivo.** Por encima de `THRUST_THRESHOLD` el empuje entra
  gradual (0% justo en el umbral, 100% con el joystick a tope), no de
  golpe — mismos umbrales en servidor y cliente (predicción local).

**Piloto crucero — dejar la nave viajando sin mantener el dedo pulsado.**
Gesto: mover el joystick de verdad (por encima de `THRUST_THRESHOLD`),
soltar, y volver a tocar SIN arrastrar (un tap limpio, no un nuevo
arrastre) — eso activa `player.cruising` (replicado, para que el cliente
pueda mostrarlo) y la nave sigue viajando sola a la velocidad y rumbo que
llevaba en ese instante: sin fricción, sin input, hasta que:
- se vuelve a tocar el joystick de verdad (magnitud > `PIVOT_THRESHOLD`)
  — se cancela en el mismo tick, del lado del servidor, no hace falta que
  el cliente avise;
- se activa el warp (`player.cruising` se pone a `false` al completarse
  la carga — no tiene sentido combinar ambos);
- la nave muere (se limpia al morir y de nuevo al reaparecer, para no
  dejar el flag pegado).

Pensado explícitamente para trayectos largos sin depender de mantener el
dedo en la pantalla — en escritorio, con teclado, queda pendiente decidir
el gesto equivalente (una tecla dedicada es la candidata obvia, no
implementado todavía).

### 8.4.10.4 Fijar automáticamente a quien te ataca — implementado (v0.5.7)

**Preferencia del jugador, activada por defecto.** Cuando un NPC te
elige como objetivo — ya sea por contraataque (le disparaste y no tenía
a nadie más) o por agresión de rango (te acercaste demasiado y no tenías
nada fijado todavía) — el servidor te fija automáticamente de vuelta a
ese NPC, ahorrándote el toque manual justo en el momento en que más
ocupado estás esquivando.

- **Se puede desactivar** desde el menú de opciones (casilla "Fijar
  automáticamente a quien me ataque"), por defecto marcada. Es una
  preferencia de CLIENTE — se guarda en su `localStorage`, no en
  Supabase, y se manda al servidor al conectar y cada vez que cambia.
- **Quien decide fijar de verdad sigue siendo el servidor** (15.5): el
  auto-fijado pasa por el mismo `startLock` de un toque manual, así que
  respeta exactamente las mismas reglas — límite de `MAX_TARGETS`
  simultáneos, rango de fijado (`LOCK_RANGE`), y no duplica un objetivo
  que ya estuviera fijado. El cliente nunca "finge" un fijado por su
  cuenta, solo manda su preferencia.
- **No salta el tiempo de fijado** (`LOCK_TIME`, 4s) — automatiza el
  TOQUE, no el proceso de fijar en sí. Sigue viéndose la retícula
  llenándose igual que con un fijado manual.

### 8.4.10.5 Fallo en producción — crash del proceso entero (v0.5.8)

**Encontrado revisando los logs de Render tras un aviso de caída con
jugadores dentro.** `dispararCiclo()` leía `cs.activeTarget.kind`/`.id`
en varios puntos a lo largo de la función, incluyendo DESPUÉS de llamar a
`destruirNpc()` cuando el disparo mataba al objetivo. El problema:
`destruirNpc()` recorre a TODOS los jugadores conectados — incluido el
que acaba de disparar — y a cualquiera cuyo `activeTarget` fuera
justo el NPC destruido le reasigna ese campo a otro objetivo fijado o a
`null`. Si el NPC destruido era el ÚNICO objetivo fijado del propio
tirador (el caso más normal: le disparas, lo matas), su
`cs.activeTarget` quedaba en `null` DENTRO del mismo ciclo de disparo que
lo había causado — y el código de después, que seguía leyendo
`cs.activeTarget.kind`/`.id` sin comprobar que existiera, lanzaba
`TypeError: Cannot read properties of null (reading 'id')`.

Una excepción sin capturar en el bucle de simulación de Colyseus no tumba
solo ESE disparo: tumba el proceso Node.js ENTERO — se cae la partida
para todos los conectados en ese momento, no solo para quien disparó.
Render lo reinicia solo (segundos después), pero de golpe y sin aviso.

Corregido capturando `kind`/`id` en variables locales justo después de
resolver el objetivo, ANTES de la llamada que puede vaciar
`cs.activeTarget`, y usando esas variables locales el resto de la
función en vez de releer un estado compartido que puede cambiar por
debajo. Confirmado con los logs de Supabase que ningún progreso se
perdió — el guardado automático de personaje ya había corrido justo en
el segundo del crash.

Bug pre-existente en el código (no introducido en v0.5.7 — ya estaba en
v0.5.6 y probablemente antes), solo detectado ahora al revisar logs de
producción reales tras un reporte de caída.

### 8.4.11 Pendiente en combate

- **Qué módulos van a botón y cuáles ciclan solos.** Los cinco de 8.4.10
  son la lista de partida, no una lista cerrada. El criterio propuesto:
  va a botón lo que tenga un **momento correcto** (encender el reparador
  cuando cae el escudo, el inhibidor cuando el otro intenta huir), y cicla
  solo lo que se querría tener siempre encendido, porque un botón que
  siempre se pulsa no es una decisión, es un trámite.
- **Cuánta energía consume cada módulo** y si dos activos a la vez deben
  ser insostenibles a propósito: es lo que convierte los cinco botones en
  una elección en vez de en cinco cosas que se encienden al empezar.
- **Qué umbrales puede configurar el jugador** para el automático, y con
  qué interfaz: demasiados convierten la preparación en programar; muy
  pocos hacen el automático inservible.
- Límite concreto de naves automáticas por cuenta y por chunk (8.4.10.1).
- Si el automático avisa al jugador (vibración, sonido) cuando recibe daño
  de otro jugador, para que pueda volver y tomar el mando — estando
  conectado, esa es la respuesta natural, y es mucho más simple que
  cualquier mecánica de protección automática.
- **Límite de objetivos simultáneos por casco, según clase.** El fijado
  múltiple en sí ya existe y se ve entero en el HUD desde v0.7.0 (8.4.14)
  — lo que falta es que el tope (`MAX_TARGETS`, hoy 4 fijo para
  cualquier nave) varíe por clase de casco, que es lo que convertiría la
  gestión de objetivos en una decisión real ligada a qué pilotas y no en
  un número igual para todos.
- Fórmulas concretas de tracking, firma, resistencias base y penalización
  por apilamiento.
- Ranuras por casco y coste energético de cada módulo.
- Si EWAR (bloqueo, ralentización, interferencia) es familia propia de
  módulos y cómo se replica sin coste.
- Cifras de alcance por familia dentro del techo de 3000 unidades.

### 8.4.12 Herramienta de colocación de hardpoints (Naveteca)

Para no depender de coordenadas a mano, la Naveteca (editor de naves en
el navegador, `client/public/naveteca/`) incorpora dos pestañas nuevas:

- **Slots de torretas**: sobre el sprite de cada nave se marcan los
  puntos donde van montadas las torretas, con simetría opcional en eje X
  y/o eje Y para colocar pares a la vez, más ajuste fino por coordenadas
  x/y además de arrastrar. Al elegir una nave se muestra una cifra
  orientativa de torretas recomendadas según su clase (tabla
  `RECOMMENDED_TURRETS` en el propio HTML) — punto de partida editable,
  no sustituye la definición real de "ranuras por casco" que sigue
  pendiente en 8.4.11.
- **Eje de rotación (torretas)**: por cada modelo de torreta se marca el
  punto exacto sobre el que debe girar al apuntar, que no tiene por qué
  ser el centro de la imagen.

Existe ya un catálogo de fábrica en `client/public/turrets/`
(`turrets.json` + `sprites/`) con **32 torretas** recortadas de las
hojas de referencia, con las 4 familias de daño de 8.4.5 ya
representadas: 8 cinéticas (autocañón/railgun), 8 iónicas (cañón
iónico/acelerador de partículas — una única variante de arte válida;
una primera versión con errores se descartó y se quitó del catálogo),
8 radiológicas (proyector de neutrones/cañón gamma) y 8 térmicas
(cañón de plasma/láser), todas en tamaños S/M/L/C. Cada una lleva un
pivote por defecto (estimado, cerca de la base) pensado para revisar a
mano. Falta EWAR/minado si se arman como "torretas" propias más
adelante.

El resultado se exporta como `turret-slots.json` (posición de cada slot
por nave, en píxeles nativos del sprite, con su grupo de simetría y qué
torreta tiene asignada) y un `turrets.json` que sustituye por completo
al de fábrica (con cualquier ajuste de pivote/nombre hecho en la
herramienta ya fusionado). **Pendiente:** el código de cliente/servidor
que lea estos archivos para dibujar y girar las torretas en combate —
de momento todo esto es solo la herramienta y el material de autoría.

### 8.4.13 VFX de combate — explosiones y escudo (implementado v0.6.0)

Hasta v0.5.12 el combate era puramente numérico en el cliente: barra de
vida, número de daño flotante y un parpadeo rojo de pantalla (8.4.10).
Sin nave, sin escudo visible, sin nada que "explote". v0.6.0 añade la
primera capa de VFX real, generada a partir de una hoja de referencia
(arte por IA) procesada igual que el catálogo de torretas de 8.4.12:
chroma-key sobre magenta + despill de color (no solo transparencia — sin
despill queda un halo rosado en el borde, visible sobre todo en las
partículas de humo) para quitar el fondo, y recorte a frames individuales
por detección de contenido real (no rejilla fija: varios frames no eran
del mismo ancho que sus vecinos, una rejilla equitativa cortaba naves...
perdón, explosiones, por la mitad).

**Material**: `client/public/effects/` + manifest `effects.json`.
- **Explosiones** (daño a estructura), 4 tamaños con distinto nº de
  frames según lo generado en origen: pequeña (13), mediana (10), grande
  (7), crítica (6).
- **Escudo** (daño absorbido por el escudo), 2 formas — circular y
  ovalada — cada una con 3 fases: aparición, mantenido (en bucle) y
  disipación.

**Disparo genérico, no por nave concreta.** Igual que 8.4.6 evita reglas
por `shipId`, el sistema de VFX decide dos cosas en tiempo de ejecución a
partir del sprite real de la nave, no de una tabla:
- **Forma del escudo**: si el casco mide aproximadamente igual de ancho
  que de alto (`min(w,h)/max(w,h) >= 0.8`) usa el anillo circular; si
  está claramente alargado en un eje, usa el ovalado. Con el catálogo
  actual (fragata, destructor, crucero, acorazado, portanaves...) casi
  todo cae en "ovalado" — los cascos de la Naveteca son alargados por
  diseño — pero una nave nueva no requiere tocar `effects.js`.
- **Tamaño del anillo**: escalado para que el ancho nativo del escudo
  case con `displayWidth` real del sprite de esa nave × 1.3, así que un
  caza y un acorazado llevan el mismo anillo proporcionalmente sin tabla
  de tamaños por clase.
- **Tamaño de la explosión**: por el daño APLICADO a estructura en ese
  golpe concreto (no el daño bruto del disparo), con 4 umbrales sobre el
  máximo del arma actual (170). Un golpe que solo roza estructura tras
  vaciar el escudo no debe verse tan grande como uno que la destroza
  entera.

**Qué dispara qué**, en el cliente (`effects.js`, enganchado desde los
`onMessage` de `main.js`):
- `shot` (mensaje al jugador que dispara) → si `shieldDamage>0`,
  chispazo de escudo sobre el objetivo; si `structureDamage>0`, explosión
  de casco; si `destroyed`, explosión crítica.
- `hit` (mensaje al jugador que recibe el golpe de un NPC) → mismo
  reparto, sobre la nave propia.
- `destroyed` (mensaje al jugador que muere) → explosión crítica sobre
  la nave propia antes de reaparecer.

Esto obligó a un cambio de servidor: `aplicarDano()` (8.4.3) ya devolvía
el reparto escudo/estructura internamente, pero los mensajes `shot`/`hit`
solo mandaban el daño total. Ahora ambos llevan también `shieldDamage` y
`structureDamage` — el cliente decide el efecto visual con esos dos
números, sin inferir nada a partir de la vida restante.

**Rendimiento**: cada explosión/chispazo es un `Sprite` de Phaser que se
autodestruye al completar la animación (`animationcomplete` → `destroy()`),
nunca se acumulan. Las texturas se cargan una vez en `preload()` (75
imágenes sueltas, mismo patrón que las torretas de 8.4.12 — sin atlas
todavía) y las animaciones se registran una vez en `create()`, reutilizadas
por todos los disparos de la sesión.

**Pendiente:**
- El escudo de PvP no tiene aviso (`hit`) al jugador que recibe el
  disparo de OTRO jugador, solo de NPC — hueco preexistente en el
  servidor, no algo que introduzca este parche.
- No se validó end-to-end con Playwright (8.x, práctica habitual del
  proyecto): el sandbox de esta sesión no tenía salida de red hacia los
  paquetes del sistema que necesita el navegador headless. Se validó en
  su lugar con `vite build` limpio, comprobación de que las 75 imágenes
  referenciadas en `effects.js` responden `image/png` real (no el
  fallback de index.html de Vite) bajo el `BASE_URL` del proyecto, y
  revisión visual de cada frame recortado. Pendiente una pasada con
  Playwright cuando el entorno lo permita.
- Sin atlas de texturas: 75 archivos sueltos son 75 peticiones HTTP. Con
  HTTP/2 y cacheado no debería notarse, pero si el catálogo de efectos
  crece (torreta impactando, minería, etc.) merece la pena empaquetar en
  un atlas antes de que sea un problema real de carga inicial.

### 8.4.14 HUD de combate y contactos — v0.7.0

Pase completo sobre cómo se leen los contactos y objetivos en pantalla,
a partir de feedback jugando en móvil real (capturas con la cuadrícula
de rejilla en zoom out, ver conversación de la sesión).

**Marcadores de contacto rediseñados.** Antes: un punto blanco (o
naranja si era objetivo fijado) indistinguible del fondo de estrellas, y
un tinte naranja permanente sobre TODO el sprite de cualquier NPC (el
"velo"). Ahora:
- El velo naranja desaparece — el sprite del NPC se ve con sus colores
  reales, sin tinte.
- El punto se mantiene (se pidió explícitamente no quitarlo) pero se
  envuelve en una caja de targeting — 4 esquinas sueltas tipo retícula,
  no un cuadrado completo, para no tapar el punto de dentro.
- Color por hostilidad real, no por estado de fijado: rojo si es un NPC
  (hostil de verdad — no hay bandera de hostilidad entre jugadores
  todavía), blanco para cualquier otra nave. La caja crece un poco si
  además está fijado, sin cambiar de color.
- La retícula de bloqueo en el mundo (el anillo giratorio sobre el
  objetivo) llevaba un bug real: no compensaba el zoom de cámara, así
  que a partir de cierto nivel de zoom out se encogía hasta ser
  invisible ANTES de que el objetivo entrara en el rango de "demasiado
  lejos, márcalo con un punto fijo" — un hueco donde el objetivo fijado
  parecía esfumarse. Corregido con el mismo truco que ya usaban los
  marcadores fuera de pantalla (escala inversa al zoom, tamaño constante
  en pantalla).

**Estelas de motor en batería por clase.** Antes: una sola estela, con
un offset fijo de 16px sin relación con el tamaño real del sprite.
Ahora, según la clase real del casco (tabla `ENGINE_TRAIL_LAYOUT` en
`effects.js`... corrección, en `main.js`):

| Clase | Estelas | Estilo |
|---|---|---|
| Shuttle / Frigate | 1 | fina |
| Destroyer | 2 | fina |
| Cruiser | 3 | fina |
| Battlecruiser | 4 | fina |
| Battleship / Carrier / Dreadnought | 2 | gruesa, separada |

Todas paralelas (mismo ángulo, no en abanico), en fila horizontal
centrada en la popa, dentro del 60% del ancho real del casco (no de
punta a punta — evita salirse por alas largas y finas). El offset hacia
atrás sale de `sprite.displayHeight/2` + un margen fijo de 5px, así que
una fragata pequeña y un acorazado enorme llevan la estela bien puesta
sin tabla de tamaños por nave — genérico por clase del catálogo real
(`ships.json`), igual que la heurística de forma de escudo de 8.4.13.

**Triángulo de referencia propio, más tardío.** El umbral de zoom al que
el triángulo sustituye al sprite real (8.4.10.1.1 lo introdujo) usaba la
media geométrica exacta entre `MIN_ZOOM` y `MAX_ZOOM` (50/50 en escala
logarítmica) — sustituía al sprite demasiado pronto y tapaba la propia
nave en acercamientos que todavía se consideraban "normales". Ahora la
ponderación es 70/30 hacia `MIN_ZOOM`, así que hace falta alejarse
bastante más para que aparezca.

**Autodisparo, arreglado de verdad.** La casilla vivía DENTRO de
`#combat-buttons`, que se oculta entera (`display:none`) en cuanto no
hay un objetivo activo Y bloqueado — así que la casilla se volvía
intocable la mayor parte del tiempo (entre objetivos, mientras se fija
uno nuevo...), lo que se leía como "no funciona" aunque su estado en el
servidor (`combatState.autoShoot`) nunca se perdía. Ahora es un elemento
independiente que solo se oculta cuando no hay NINGÚN objetivo fijado en
absoluto — se puede ver y tocar mientras se gestionan varios objetivos,
y como el estado siempre fue del servidor (no del checkbox), activarlo
una vez ya no "se resetea" con cada cambio de objetivo.

**HUD de objetivos múltiples — el sistema de fijado ya existía.** El
servidor YA tenía multi-target real desde antes de este parche
(`combatState.targets[]`, hasta `MAX_TARGETS` fijados a la vez con
progreso de bloqueo individual — ver `startLock`/`sendCombatState` en
`ChunkRoom.js`); lo único de un solo objetivo era el HUD del cliente
(`targetInfo` singular, sobrescrito por el último toque). v0.7.0:
- `MAX_TARGETS` sube de 3 a 4.
- El HUD pasa a una cuadrícula de 2 columnas bajo las barras de
  escudo/estructura/energía (mismo contenedor en columna, sin offset a
  ojo): objetivos 1-2 arriba, 3-4 debajo, en el orden en que se fijaron.
- Cada tarjeta tiene su propio nombre + barras de escudo/estructura,
  borde naranja mientras se fija y verde una vez bloqueada, y un aro
  rojo por dentro si es la que tiene el arma apuntada ahora mismo
  (`activeTarget` en el servidor — sigue habiendo un arma, un disparo a
  la vez, aunque haya varios objetivos fijados).
- Tocar una tarjeta manda `unlock` para ESE objetivo — antes no había
  ninguna forma de soltar un objetivo fijado desde la UI.
- Vida por objetivo: `shot` ahora manda `shieldDamage`/`structureDamage`
  desglosados (8.4.13), así que la estimación de vida de cada tarjeta es
  más precisa que la aproximación anterior por daño total. Si un
  objetivo se fija por auto-fijado de vuelta (8.4.10.4, sin pasar por el
  toque del jugador), su tarjeta se siembra con lo que ya se sepa del
  NPC por estado replicado en vez de arrancar en 100% a ciegas.

**Pendiente:**
- Límite de objetivos por clase de casco, no plano (ver 8.4.11).
- No se validó con Playwright por la misma limitación de red del
  sandbox que 8.4.13.

### 8.4.15 PvP de pruebas — targetear, atacar y matar a otros jugadores (v0.8.0)

Hasta v0.7.0 solo los NPC eran tocables/fijables — el servidor ya
aceptaba `kind:"player"` en `startLock`/`resolverEntidad`/`aplicarDano`
desde antes (era genérico por diseño, ver 8.4.2/8.4.3), pero no había
forma de activarlo desde el cliente ni de avisar a la víctima. v0.8.0
cierra ese hueco — explícitamente **de pruebas**: el objetivo es poder
testear mecánicas de combate real entre jugadores, no un sistema de PvP
diseñado con todas sus consecuencias (sin flag de hostilidad, sin
recompensa/penalización por matar a otro jugador, sin zona seguirdad ni
CONCORD todavía — eso sigue siendo 8.4.11 y más adelante).

- **Cliente**: el sprite de cualquier otro jugador (no el propio) es
  tocable igual que un NPC — mismo `combatTarget`, misma hitArea
  generosa. El HUD de objetivos (8.4.14) ya era genérico por `kind`, así
  que las tarjetas, la vida estimada y los VFX de escudo/explosión
  funcionan igual para un jugador que para un NPC sin ninguna rama
  especial — la única pieza que faltaba de verdad era esta.
- **Servidor**: cuando un jugador dispara a otro, la víctima ahora
  recibe `hit` (antes `dispararCiclo` calculaba `aplicarDano` en la rama
  `player` pero no avisaba a nadie — el atacante veía su propio `shot`,
  la víctima no se enteraba de nada hasta que las barras cambiaban solas
  por el `onChange` del estado). Mismo formato de mensaje que un golpe de
  NPC (`shieldDamage`/`structureDamage` desglosados, 8.4.13).
- **Auto-fijado de vuelta también entre jugadores**: `intentarAutoTargetBack`
  (8.4.10.4) solo aceptaba `kind:"npc"` — ahora recibe el `kind` como
  parámetro, así que si te dispara otro jugador (y tienes la preferencia
  activada, por defecto sí) te lo fija de vuelta igual que a un NPC.
- Muerte: reutiliza `matarJugador` sin cambios — ya era genérico por
  `sessionId`, funcionaba igual si moría por NPC o (ahora) por jugador.

**Pendiente:**
- Nada de balance ni de consecuencias por matar a otro jugador — es
  deliberadamente solo el mecanismo, para testear.
- El tinte naranja fijo sobre las naves de otros jugadores
  (`0xffb090`) sigue ahí — el mismo argumento de 8.4.14 para quitarlo de
  los NPC (identificar por marcador, no por teñir el sprite entero)
  aplicaría aquí también si el PvP deja de ser solo de pruebas.

### 8.4.16 Decoración de fondo cósmico (v0.8.0, bug de carga corregido en v0.8.1)

⚠️ **v0.8.0 tenía un bug real que dejaba el juego colgado en pantalla
negra** ("le ha costado conectar al server, al entrar se ve todo negro y
no pasa nada" — reporte de sesión jugando en móvil real). Causa: los 63
`this.load.image()` de esta sección se añadieron al `preload()`
existente, que es **bloqueante** — `create()` (y con él,
`await this.connectToServer()`) no arranca hasta que el loader entero
termina. El loader de Phaser no tiene timeout por defecto: una sola
petición que se quede colgada (dato móvil flojo, no necesariamente el
propio servidor de juego) bloqueaba el juego entero para siempre, no
solo la decoración — de ahí que pareciera un problema de conexión al
servidor cuando en realidad el servidor nunca llegaba a intentarse
contactar. Corregido en v0.8.1, ver el capítulo de esa versión.

Capa "estrellas/galaxias de ambientación" de la conversación de diseño
gráfico por capas (por debajo de planeta/estación/naves): hasta ahora
esa capa era solo el `starfield()` procedural (900 puntos blancos). Se
añaden nebulosas/galaxias de verdad, recortadas de hojas de referencia
con el mismo pipeline de despill que las torretas (v0.5.6) y el VFX de
combate (8.4.13): chroma-key sobre magenta + despill de color + recorte
por detección de contenido real.

**Material**: dos hojas de referencia de ~160 objetos cada una (galaxias,
nebulosas, planetas, agujeros negros, campos de asteroides — arte de
referencia variado, no todo pensado para el juego) más 7 imágenes
sueltas de nebulosas/galaxias grandes. Del total (~330 objetos
recortados), se curó un set de 63 texturas únicas para el juego: los 7
grandes ("hero") + las 56 de más área de las dos hojas — se descartaron
las estrellas puntuales sueltas porque el starfield procedural ya cubre
ese papel, no hacía falta duplicarlo. Las imágenes "hero" se reescalaron
a un máximo de 700px de lado (pesaban ~2.4MB cada una a resolución
completa — nada razonable para carga inicial en móvil); el set curado
completo pesa ~4.7MB.

**Dispersión determinista por semilla, no aleatoria de verdad.** El
mundo es determinista por semilla en otras partes del diseño (CONCORD,
chunks) y aquí aplica el mismo principio por la misma razón: todos los
clientes tienen que ver la MISMA decoración en las MISMAS posiciones sin
que el servidor mande ni una coordenada. `spawnBackdropsUnsafe()` en
`main.js` usa un mulberry32 (PRNG determinista de una función, sin
dependencias) con semilla fija (`BACKDROP_SEED`) para elegir textura,
posición, rotación y escala de cada instancia — 22 "hero" dispersas
ralas + 130 "medium" más densas, reutilizando las 56 texturas medianas
en distintas posiciones/rotaciones/escalas para dar variedad sin tener
que cargar 330 imágenes distintas (justo lo que se pidió: "puedes
girarlos para dar más variedad").

**Capa y aspecto**: se crean antes que cualquier nave (por orden de
inserción quedan siempre detrás — mismo truco que ya usa `starfield()`,
sin gestionar profundidad a mano), con `scrollFactor` reducido
(0.35-0.55) para dar sensación de parallax/lejanía, alpha bajo
(0.22-0.52) y modo de mezcla ADD para que se lean como resplandor de
fondo y no tapen naves/asteroides ni compitan visualmente con el HUD. A
diferencia del `starfield()` (que sí contrarresta el zoom para mantener
tamaño de punto constante en pantalla), las decoraciones NO se
contrarrestan — son manchas de área real, tienen que encogerse/crecer
con el resto del mundo al hacer zoom para sentirse parte de la escena.

**Pendiente:**
- Blend mode ADD aplicado por igual a las 63 texturas, incluidas las que
  parecen planetas sólidos dentro del set "medium" — con alpha bajo
  queda como resplandor de fondo aceptable, pero si algún día se usan
  para representar un planeta real de un sistema (8.x, capa "planeta"
  de la conversación de capas) necesitarán su propio tratamiento sin
  ADD, como objeto opaco.
- No se validó con Playwright, misma limitación de red del sandbox.

### 8.4.17 Fix: carga de assets no puede bloquear la conexión (v0.8.1)

Bug real reportado jugando en móvil: v0.8.0 dejaba el juego en pantalla
negra sin conectar. Causa raíz explicada en 8.4.16 — el `preload()` de
Phaser es bloqueante y no tiene timeout por defecto, así que cualquier
petición colgada (no hacía falta que fallase, bastaba con que tardase
indefinidamente) paraba TODO lo que viene después en `create()`,
incluida `await this.connectToServer()`. Con 63 peticiones nuevas de
golpe en el mismo preload(), la probabilidad de que alguna se atascase
en una red móvil floja subió mucho — de ahí que empezara a notarse justo
en v0.8.0 y no antes.

Dos correcciones, una general y una específica:

1. **Timeout global del loader** (`loader: { timeout: 15000 }` en la
   config de `Phaser.Game`): protege CUALQUIER carga futura, no solo los
   fondos — 15s de margen de sobra en cualquier red normal, pero ya
   ninguna petición individual puede colgar el juego para siempre.
2. **Los 63 PNG de fondo salen del `preload()` bloqueante.** Ahora se
   cargan en una SEGUNDA pasada del loader (`loadBackdropsDeferred()`),
   lanzada solo DESPUÉS de `await this.connectToServer()` — con el
   jugador ya dentro y jugando. Si esa segunda carga tarda, falla, o se
   cuelga, el jugador ya está viendo su nave y moviéndose; las nebulosas
   simplemente aparecen tarde (o no aparecen) en vez de bloquear nada.
   `spawnBackdrops()` además queda envuelta en try/catch — puramente
   decorativo, un fallo ahí no debe poder tirar nada más.

**Principio general para el futuro**: cualquier asset que no sea
imprescindible para que el jugador entre a la partida y vea su nave
(decoración, efectos, catálogos opcionales) debería cargarse DESPUÉS de
conectar, no en el `preload()` inicial — el `preload()` bloqueante debe
reservarse para lo mínimo indispensable (sprite propio, catálogo de
naves). effects.js (VFX de explosión/escudo, 8.4.13) todavía carga sus
75 imágenes en el preload() bloqueante original — funciona hoy porque el
timeout global de este parche ya evita el cuelgue infinito, pero sería
buen candidato para el mismo tratamiento de carga diferida si el
catálogo de VFX sigue creciendo.

### 8.4.18 Pantalla de carga (v0.8.2)

Hasta v0.8.1 no había NINGÚN feedback visual entre elegir personaje
(`selectCharacter()`) y ver la propia nave en pantalla: el `preload()`
de Phaser (nave, sonidos, catálogo, 75 imágenes de VFX) y luego
`connectToServer()` corrían sobre un canvas negro liso, indistinguible
de un juego colgado de verdad — exactamente la confusión del bug de
v0.8.0 (8.4.16/8.4.17): "cuesta conectar" y "no pasa nada" se veían
igual estuviera el juego cargando normal o realmente atascado. Motivada
directamente por esa confusión, se añade una pantalla de carga con
progreso real.

**Overlay HTML fijo** (`#game-loading-overlay`, `z-index:40` — por
encima del HUD del juego en 15, por debajo del aviso de "juego cerrado"
en 50), con tres fases:

1. **Cargando recursos** (`preload()`): barra de progreso enganchada al
   evento `progress` real del `LoaderPlugin` de Phaser (0..1 de
   bytes/archivos resueltos), no una animación decorativa — si el
   preload se atasca de verdad, la barra se para en el punto exacto en
   vez de seguir "cargando" indefinidamente.
2. **Conectando** (`connectToServer()`): la barra de progreso se oculta
   (ya no hay un % real que enseñar, solo esperar respuesta del
   servidor — una barra parada en 100% confunde más que ayuda) y el
   texto cambia a "Conectando con el servidor…".
3. **Error**: si `joinRoom()` falla, el overlay pasa a estado de error
   con el mensaje real y un botón de reintentar. Antes ese mismo error
   solo se veía en `#ui`, una línea pequeña arriba a la izquierda, fácil
   de no ver con el HUD encima — ahora es imposible no verlo. El botón
   de reintentar simplemente recarga la página (`location.reload()`) en
   vez de intentar reconstruir el estado a medias desde JS — más simple
   y más fiable dado el poco tiempo que llevaría automatizar mejor.

**Se oculta cuando hay algo real que ver**, no un punto arbitrario: se
llama `hideLoadingOverlay()` dentro del `player.onAdd` para `isMe`, justo
cuando `this.localEntry` queda asignado — la propia nave ya tiene
posición real y la cámara ya la sigue. Ocultar el overlay justo tras el
`await connectToServer()` habría sido un punto menos fiable: el primer
parche de estado con la nave podría llegar un instante después de la
confirmación de unión a la sala.

**De paso**: como el overlay tapa toda la pantalla mientras el error de
conexión sigue mostrándose en `#ui` (redundante a propósito, por si
algún día se quita el overlay y no se quiere perder ese aviso).

**Pendiente:**
- No cubre la fase de "despertando servidor" (`warmupServer()`, antes de
  la pantalla de personaje) — esa ya tenía su propio texto de estado
  independiente; no se tocó.
- No se validó con Playwright, misma limitación de red del sandbox de
  las últimas sesiones.

### 8.4.19 Errores visibles en pantalla + fallback de renderer (v0.8.3)

Tras v0.8.2, reporte de "el juego carga, pantalla de carga desaparece,
pero se ve todo negro, el joystick no responde, no hay sonido, el botón
de WARP sí funciona (se pone en enfriamiento)". Ese último dato es la
pista clave: el botón de WARP y las barras de HP/escudo/energía son HTML
normal, completamente aparte del canvas de Phaser — que funcionen
mientras TODO lo que vive dentro del canvas (nave, estrellas, joystick,
sonido) esté muerto apunta a que el canvas de Phaser nunca llegó a
arrancar de verdad, no a un problema de posición de cámara ni de
conexión.

**No se pudo confirmar la causa exacta** (sin acceso a la consola real
del dispositivo, tercera vez seguida con síntoma "pantalla negra" sin
poder reproducirlo) — así que en vez de seguir adivinando a ciegas, este
parche es sobre todo instrumentación: convertir fallos silenciosos en
mensajes visibles, para que el próximo reporte venga con el error real
en vez de una descripción del síntoma.

1. **Cualquier error de JS se ve en pantalla.** `window.addEventListener
   ("error", ...)` y `("unhandledrejection", ...)` fuerzan la pantalla de
   carga a estado de error con el mensaje real (y archivo:línea si lo
   hay), en vez de morir en silencio con solo un rastro en la consola del
   navegador — invisible en un móvil normal. `showFatalError()` puede
   saltar en cualquier momento, no solo durante la carga inicial.
2. **Fallback de Canvas2D si WebGL falla.** El juego fuerza
   `Phaser.WEBGL` desde v0.5.x (evita un bug de nitidez conocido de
   Canvas2D en pantallas de alta densidad) — pero si el dispositivo NO
   soporta WebGL de verdad, forzarlo sin más deja el juego
   COMPLETAMENTE roto: pantalla negra, sin input, sin sonido, exactamente
   el síntoma reportado. `launchGame()` ahora intenta WebGL primero y,
   si `new Phaser.Game(...)` falla, reintenta con `Phaser.CANVAS` —
   peor nitidez en pantallas de alta densidad, pero un juego que
   funciona es mejor que uno nítido y completamente muerto. Si también
   falla eso, se ve el error real en pantalla en vez de nada.

**Pendiente:**
- Sigue sin confirmarse si esta fue la causa real del reporte concreto —
  la próxima vez que pase, la pantalla debería decir por qué.
- No se validó con Playwright, misma limitación de red del sandbox de
  las últimas sesiones.

### 8.4.20 Bug real encontrado y arreglado: "box is not defined" (v0.8.4)

La instrumentación de 8.4.19 funcionó a la primera: el reporte de
pantalla negra vino con el error exacto —
`ReferenceError: box is not defined`. Causa: en `updateOffscreenMarkers()`
(8.4.14, rediseño de marcadores), `box` y `dot` se declaraban con `const`
**dentro** del bloque `if (!marker) {...}` (solo para el caso de crear un
marcador nuevo), pero se usaban más abajo, **fuera** de ese bloque, en la
misma función — `box.clear()`, `dot.setRadius(...)`. En JavaScript el
scope de un `const`/`let` es el bloque `{}` donde se declara, así que
eso no era "falla la segunda vez que se actualiza un marcador ya
existente": era un `ReferenceError` **la primera vez que se llamaba a
`consider()` con cualquier marcador**, nuevo o no.

Como esta función vive en `updateOffscreenMarkers()`, llamada desde
`update()` en cada frame, el error cortaba en seco todo lo que `update()`
hace DESPUÉS de ese punto para ese frame — y como vuelve a lanzar en el
frame siguiente (mismo bug, mismo NPC), nunca llegaba a ejecutarse nada
posterior: predicción de movimiento, sonido del motor, lo que sea que
esté después en el método. De ahí el síntoma exacto reportado: joystick
muerto, sin sonido, nave sin moverse — mientras el HUD (HTML aparte,
nada que ver con el bucle de Phaser) seguía funcionando con normalidad,
incluido el botón de WARP.

**Arreglo**: `box`/`dot` se declaran con `let` al nivel de toda la
función, rellenándose desde `marker.box`/`marker.dot` cuando el marcador
ya existía en vez de crearse de nuevo.

**Lección de proceso — `node --check` no basta.** Este bug es sintaxis
100% válida (un `const` fuera de su bloque de declaración no es un error
de sintaxis, es un error de EJECUCIÓN) — por eso pasó desapercibido pese
a verificar sintaxis tras cada cambio en 8.4.14. Se instaló `eslint` con
las reglas `no-undef` y `block-scoped-var` (config mínima con los
globals del navegador, sin depender de una config de proyecto) y se pasó
sobre `main.js`/`effects.js`/`cuenta.js` — encontró un SEGUNDO bug real
de la misma familia (ver 8.4.21) que llevaba desde v0.8.1 sin que nadie
lo notara porque no crasheaba nada, solo fallaba en silencio. A partir
de ahora, `eslint -c <config mínima> --rule no-undef,block-scoped-var`
debería correr antes de dar por bueno cualquier parche que toque
`main.js`, no solo `node --check`.

### 8.4.21 Bug real encontrado por eslint: fondos cósmicos nunca aparecían (v0.8.4)

Mismo barrido de eslint de 8.4.20, en `spawnBackdropsUnsafe()` (8.4.16):
la línea `const rand = mulberry32(BACKDROP_SEED);` se perdió sin querer
durante el refactor de carga diferida (8.4.17, v0.8.1) — al renombrar la
función de `spawnBackdrops()` a `spawnBackdropsUnsafe()` con una edición
de texto, se sustituyó la línea de la firma Y la de `const rand = ...`
por solo la nueva firma, borrando esta última por accidente.

Con `rand` sin definir en toda la función, `spawnBackdropsUnsafe()`
lanzaba en su primera línea de uso real — pero como `spawnBackdrops()`
ya la envuelve en try/catch a propósito (decoración pura, no debe poder
tirar nada más, ver 8.4.17), el fallo quedaba atrapado y solo
registrado por `console.error`, invisible del todo para cualquiera sin
la consola abierta. Resultado: **las 63 nebulosas/galaxias de fondo
llevaban desde v0.8.1 sin aparecer nunca**, en ninguna sesión, sin que
lo notara nadie — un fallo silencioso de verdad, el peor tipo, porque ni
siquiera generaba un reporte de bug (el juego "funcionaba", solo que sin
una parte entera de lo que debía hacer).

**Arreglo**: se restaura la línea `const rand = mulberry32(BACKDROP_SEED);`
al principio de `spawnBackdropsUnsafe()`.

**Reflejo de por qué importa el try/catch de 8.4.17 aquí también**: sin
él, este bug habría sido tan visible como el de 8.4.20 (crash total) —
con él, quedó invisible durante 3 versiones. Ninguna de las dos cosas es
"mejor" en abstracto: un crash total se nota y se reporta rápido; un
fallo silencioso no rompe nada más pero puede pasar desapercibido mucho
más tiempo. Lo que de verdad hacía falta en los dos casos era la
verificación estática (eslint) que los habría pillado ANTES de
publicarse, no solo la decisión de crashear o no crashear en caliente.

### 8.4.22 Estelas juntas + fondos mucho más grandes (v0.8.5)

Dos ajustes pedidos directamente jugando:

**Estelas de la batería, sin separación entre sí.** El espaciado lateral
(8.4.14... corrección, el rediseño de estelas vive en 8.4.14 del HUD de
combate, sección de estelas) salía de una fracción del ancho del casco
(`sprite.displayWidth * 0.6`), lo que dejaba hueco visible entre los 3
chorros del crucero — se leían como 3 llamas independientes, no como una
sola ancha. Ahora el espaciado es un valor FIJO en píxeles
(`ENGINE_TRAIL_SPACING_PX`/`_THICK_PX`, ~4px para chorros finos, ~11px
para los gruesos de battleship/capital) calibrado al tamaño visual real
de la partícula, así que los chorros contiguos quedan pegados sin
importar la clase de nave — 3 en el crucero, 4 en el battlecruiser,
todos igual de juntos entre sí.

**Fondos cósmicos, mucho más grandes.** Escala de las "hero" subida de
0.5-1.1x a 2.5-6x; de las "medium" de 0.35-0.9x a 1.1-3x. Son la capa de
fondo de verdad ("ambientación", el artefacto visual que va por debajo
de TODO — planeta, estación, naves, contenedores encima), no un detalle
discreto de esquina.

**Bug de profundidad encontrado de paso, y arreglado.** Desde el fix de
carga diferida (8.4.17/v0.8.1), los fondos se crean DESPUÉS de que la
propia nave (y la de cualquiera ya conectado) exista en `worldLayer` —
por orden de inserción a secas, se habrían pintado ENCIMA de las naves,
justo lo contrario de lo pedido. Ahora llevan `setDepth(-100)` explícito,
así Phaser los ordena siempre detrás de cualquier cosa con profundidad 0
(el valor por defecto de naves/estaciones/asteroides), sin depender de
cuándo se creó cada cosa.

### 8.4.23 Catálogo de slots de torretas (datos, v0.8.6)

Entregado desde la Naveteca (pestañas "Slots de torretas" / "Eje de
rotación"), aplicado como parche de **datos puro** — cero cambios de
código en este parche, el juego en vivo no usa nada de esto todavía
(ver más abajo).

**`client/public/turrets/turrets.json`** — sustituido entero. Mismas 32
torretas de siempre (ningún id añadido/quitado), 21 con el pivote
(centro de rotación) recalibrado. Validado antes de aplicar: sin ids
duplicados, todos los campos requeridos presentes, y los 32 pivotes
caen dentro del propio tamaño del sprite (un pivote fuera de esos
límites sería o un dato mal exportado o una torreta que gira desde un
punto fuera de su propio dibujo).

**`client/public/ships/turret-slots.json`** (nuevo, junto a
`ships.json` — no existía carpeta fija para esto, sitio sugerido por el
propio README del parche): para 35 de las 41 naves del catálogo,
`spriteSize` (tamaño de sprite nativo usado al colocar los slots) + la
lista de slots (`id`, `x`, `y` en píxeles nativos, `mirrorGroup` para
slots pensados para existir/moverse en conjunto, `turretId` — casi todos
`null` de momento, es la asignación por defecto de fábrica, no un
fitting hecho). Las 6 shuttles se quedan sin entrada — coherente, son
naves utilitarias sin combate, no una casilla vacía por error.

Validación completa antes de aplicar: cada `spriteSize` declarado
coincide EXACTO con las dimensiones reales del PNG en disco (si no
coincidiera, todos los slots de esa nave estarían mal escalados);
ningún `turretId` asignado apunta a una torreta que no exista en el
catálogo; ningún id de slot duplicado dentro de la misma nave; ningún
slot cae fuera del área del sprite; ningún grupo de simetría con un solo
miembro suelto (todos los `mirrorGroup` tienen 2+ integrantes, como
corresponde a algo pensado para ir en pareja o más). 194 slots en total
repartidos por todo el catálogo.

**Importante — esto es preparación, no una función jugable todavía.**
Ni `turrets.json` ni `turretId` ni `pivot` se leen en ningún sitio de
`main.js` ni de `ChunkRoom.js` — hoy por hoy el combate sigue siendo un
único arma fija (`ARMA_MEDIUM_CORTA`, 8.4.x) sin ninguna torreta visible
sobre el casco. Lo único que consume estos archivos ahora mismo es la
propia Naveteca (herramienta de edición offline). Construir el sistema
de verdad (fitting real, render de torretas sobre cada slot con su
pivote, disparo por torreta en vez de un arma fija por nave) sigue
pendiente y es un parche propio bastante más grande — este solo deja
los datos calibrados y listos para cuando se aborde.

### 8.4.24 Torretas visibles en el casco — sistema, placeholder (v0.8.7)

Primera entrega del sistema de torretas de verdad en el juego (8.4.23
solo dejó los datos calibrados). Alcance decidido explícitamente:
**"monta el sistema, que estén, que giren y pon torretas placeholder, la
misma en todos los slots"** — no fitting todavía, no cambios de daño
todavía. Con 0 de los 194 slots teniendo `turretId` asignado (8.4.23),
no había ninguna asignación real de la que partir de todas formas.

**Placeholder**: `kinetic_autocanon_m` (autocañón cinético medium) en
TODOS los slots de TODAS las naves, sin distinguir tamaño de slot ni
clase de nave — literal a lo pedido.

**Bug real encontrado y corregido de paso: coordenadas de slot vs.
recorte de transparencia en caliente.** `trimTransparentPadding()`
(existe desde antes, recorta el margen transparente del sprite de la
nave propia al cargarla) desplaza el centro visual del sprite respecto
a la imagen ORIGINAL sin recortar — la misma que usó la Naveteca para
calibrar `turret-slots.json`. Si el recorte quita más margen por un lado
que por otro (nada raro, casi ningún sprite tiene padding simétrico),
el centro geométrico se mueve, y una torreta calculada sobre la imagen
original habría aparecido desplazada sobre la nave ya recortada. Se
modificó la función para que DEVUELVA el rectángulo real recortado
(`{minX, minY, w, h}`, antes se descartaba) y se guarda por nave en
`spriteTrimOffsets` — `getTurretMounts()` lo resta antes de centrar. El
NPC (`ship-${NPC_SHIP_ID}`) nunca se recorta hoy, así que no necesita
esta corrección (offset 0,0 implícito).

**Piezas del sistema (`main.js`):**
- `getTurretMounts(shipId)` — posiciones de slot en píxeles nativos ya
  centrados, cacheadas por clase de nave (no por instancia: todas las
  naves de la misma clase comparten montaje).
- `createTurretSprites(shipId)` — un sprite por slot, con `setOrigin`
  puesto en el pivote calibrado (no el centro geométrico del sprite),
  para que la rotación salga del punto de anclaje real y no del medio de
  la imagen del cañón.
- `updateTurretSprites(entry, deltaMs, targetX, targetY)` — cada frame:
  recalcula la posición rotando el offset local (calculado sin rotación,
  "nave mirando arriba") por la rotación REAL actual del casco, igual
  cálculo que el offset de las estelas de motor (8.4.14) pero por
  torreta en vez de una vez detrás de la nave. La rotación PROPIA de la
  torreta persigue el objetivo con velocidad de giro limitada
  (`TURRET_TURN_SPEED_RAD_PER_MS`, 140°/s) — instantáneo se veía como un
  salto, no como una torreta girando de verdad. Sin objetivo, se alinea
  con el casco.
- **Independientes del sprite del casco, no hijos suyos**: el casco rota
  aplicando `sprite.rotation` directamente, no `container.rotation` (ver
  8.4.14) — así que, igual que las estelas de motor, las torretas
  necesitan su posición recalculada a mano cada frame en vez de heredar
  la rotación del padre gratis.

**Quién apunta a qué**: la nave PROPIA apunta a su objetivo activo
bloqueado (el mismo del HUD de combate, 8.4.14) — se resuelve su
posición vía `npcEntities`/`playerEntities` cada frame. El resto de
naves (jugadores remotos, NPCs) no tienen forma de saber a quién le
dispara cada uno desde el cliente sin que el servidor lo retransmita, así
que sus torretas se quedan alineadas con el casco por ahora.

**Puramente visual, cero efecto en combate.** El servidor sigue
decidiendo acierto y daño con `ARMA_MEDIUM_CORTA` sin mirar hacia dónde
apunta el dibujo del cañón — mismo principio que la retícula de bloqueo
o los VFX de explosión, el disparo es matemática (8.4.2), no algo que
dependa de dónde esté el sprite.

**Pendiente** (todo lo que hace esto un sistema de verdad, no una
demo):
- Fitting real: elegir qué torreta va en cada slot (UI todavía
  inexistente).
- Persistencia del loadout — bloqueada en general por no tener Supabase
  conectado todavía.
- Que el daño salga de las torretas fijadas de verdad (por familia y
  tamaño), no de un arma fija por nave — implica diseñar stats por
  familia/tamaño (8.4.4/8.4.5) que hoy no existen en el servidor.
- Torreta según tamaño de slot y clase de nave, no la misma para todas.
- Que las torretas de OTRAS naves también apunten a su objetivo real
  (requiere que el servidor retransmita a quién le dispara cada uno).
- No se validó visualmente con Playwright, misma limitación de red del
  sandbox de sesiones anteriores — el cálculo de offset de recorte y de
  rotación está razonado pero no visto en pantalla.

### 8.4.25 Bug real (cómico): torretas del tamaño de la nave entera (v0.8.8)

Reportado con captura y bastante humor: cada torreta salía prácticamente
tan grande como la nave que la llevaba montada. Causa: `updateTurretSprites`
aplicaba a la torreta la MISMA escala que al casco (`entry.sprite.scale`,
0.5) — razonable para la POSICIÓN del montaje (el hueco en el casco sí
tiene que escalar con la nave), pero no para el TAMAÑO del propio dibujo
de la torreta. `kinetic_autocanon_m` mide 110×176px nativos, casi
IDÉNTICO al sprite de la nave (101×175px) — a la misma escala, salían
del mismo tamaño literal.

El arte de `turrets.json` está pensado a un tamaño tipo "icono/ficha de
fitting" (para verse bien en una futura UI de selección), no a la escala
real relativa al casco donde se monta — hace falta encogerlo aparte.
Nueva constante `TURRET_RELATIVE_SCALE = 0.15`, aplicada SOLO al tamaño
del sprite de la torreta (`scale * TURRET_RELATIVE_SCALE`), dejando
intacto el cálculo de posición (que sigue usando `scale` a secas, sin
tocar). Deja la torreta en ~15% de la altura del casco — reconocible
como protuberancia sobre la nave, no una estructura que compite en
tamaño con ella.

Valor de partida razonado, no medido en pantalla — sin Playwright, la
proporción exacta puede necesitar un ajuste fino más una vez se vea de
verdad; el número está aislado en una única constante para poder tocarlo
sin rebuscar en la lógica.

### 8.4.26 Color de la torreta desentonaba con el casco (v0.8.9)

Feedback jugando tras v0.8.8 (escala ya arreglada): el amarillo saturado
de `kinetic_autocanon_m` desentonaba con la iluminación mucho más
neutra/gris del casco — se notaba "pegada encima", no montada.

**Proceso**: en vez de ajustar a ciegas, se generó una composición fiel
(mismos sprites reales, misma fórmula de posición/escala del código, vía
Python/PIL) con 4 tratamientos de color distintos lado a lado —
original, desaturado, gris metal, y tintado hacia el color medio del
casco — y se enseñó como imagen antes de tocar nada. Se eligió
"desaturado" (`ImageEnhance.Color` a 0.35 + `Brightness` a 1.05 sobre el
sprite completo).

**Implementación — variante nueva, no se toca el archivo del catálogo.**
El PNG "oficial" en `turrets.json` (el que en su día usará una UI de
fitting para mostrar el arma tal cual es) se queda intacto; se generó
`kinetic_autocanon_m_ingame.png` como variante SOLO para el montaje
visible en el casco. Nueva constante `TURRET_INGAME_SPRITE_FILE`, que
controla qué archivo carga `preload()` para la textura
`turret-${TURRET_PLACEHOLDER_ID}` — la metadata (tamaño, pivote) se
sigue leyendo de la entrada real de `turrets.json`, sin duplicar nada,
ya que el tratamiento de color no cambia las dimensiones del sprite.

**Nota para cuando haya fitting de verdad**: el amarillo no es un
capricho de arte — es el color de daño CINÉTICO en el esquema de
colores del combate (8.4.3: cinético=amarillo, térmico=rojo,
radiológico=verde, iónico=azul). Desaturar el color de UNA torreta
placeholder ahora no sienta precedente ni rompe nada (solo hay un
"tipo" en pantalla), pero cuando existan varias torretas de distintas
familias montadas a la vez, la desaturación tendrá que revisarse para no
perder esa codificación de color que el propio diseño necesita para
leerse de un vistazo.

### 8.5 Bootstrap del jugador nuevo

Resuelto en gran parte por la estación hub (ver 4.2): el jugador nuevo
empieza en la estación humana, donde puede conseguir equipo básico de
vendors NPC y acceder a fabricación/hangar antes de salir al espacio
abierto. Esto le da sentido narrativo a por qué existe equipo "no
fabricado por jugadores" sin romper la premisa sandbox del resto del
universo.

**Pendiente de definir:** catálogo exacto de lo que vende la estación hub
(¿solo lo mínimo para sobrevivir, o también naves completas?), si hay más
de un hub NPC o solo uno junto al wormhole de llegada.

## 9. Comercio

- **Mercados formales**: viven dentro de las estaciones (el hub NPC inicial
  y, a futuro, estaciones construidas por jugadores). Usan **créditos**
  como moneda única, con órdenes de compra/venta tipo EVE (asincrónico: se
  publica una orden y se resuelve cuando otro jugador la acepta, no hace
  falta que ambos estén conectados a la vez).
- **Cada estación tiene su propio mercado local**, no hay un mercado
  global único compartido — los precios y la disponibilidad pueden variar
  de una estación a otra según qué se produce/consume cerca. Esto le da
  sentido económico a las rutas comerciales entre estaciones distintas.
- **Trato directo entre jugadores**: fuera del mercado formal, los
  jugadores pueden intercambiar lo que quieran entre ellos sin
  restricciones — trueque, acuerdos informales, regalos, lo que negocien
  cara a cara (o nave a nave) sin pasar por una estación.

**Pendiente de definir:** cómo se originan los créditos en la economía
(¿misiones, venta a NPC, o solo circulan entre jugadores desde el
principio?), si hay algún mecanismo de transporte de mercancía entre
mercados de distintas estaciones (¿un jugador tiene que llevarla
físicamente, o hay logística automatizada?), impuestos/comisiones del
mercado y quién se los queda (¿el dueño de la estación, si es de
jugadores?).

## 10. Referencias

- **Avorion** — sectores en grid, minería por rareza, territorio de facciones, crafteo como núcleo
- **EVE Online** — seguridad tipo CONCORD, corporaciones/alianzas
- **GTA2** — vista cenital para el modo a pie dentro de estaciones
- **Halo (Forerunners) / Mass Effect (Gran Filtro)** — referencia de tono para el misterio de los precursores: presencia permanente, propósito nunca del todo resuelto

## 11. Preguntas abiertas (registro)

- ~~¿Mosaico continuo o sistemas discretos?~~ — resuelto: sistemas
  discretos con puntos de salto, grilla como metadato del mapa (5.1)
- ~~¿Instanciar chunks llenos?~~ — resuelto: no, se degrada bajo carga (5.4)
- ~~Tamaño exacto de un chunk en unidades de juego~~ — resuelto: **30.000
  × 30.000 u** para el sistema de chunks completo (5.5). Ya aplicado
  también al prototipo (`WORLD_SIZE = 30000` en el código, antes era
  `4000` de marcador temporal) — mismo tamaño en ambos ahora.
- ~~¿Hay velocidad de warp dentro del chunk?~~ — resuelto: sí, 15× la
  velocidad sublight (3.300 u/s), con alineación previa y solo a destinos
  reconocidos (5.7)
- ~~Estructura del centro del chunk~~ — resuelto: siempre hay una estrella
  (o dos, binario) fija en el centro exacto de la grilla (5.6.0)
- Interdicción del warp: ¿existe scrambler/disruptor que impida alinear?
  (5.7)
- Valores exactos de tiempo de alineación por clase de nave (5.7)
- Coste (combustible/energía) del warp, y si se puede cancelar en curso (5.7)
- Proporción de sistemas binarios frente a estrella única (5.6.0)
- ¿Existe un overview textual tipo EVE, o el HUD se queda solo con
  marcadores gráficos? (15.6)
- ~~Qué decisiones toma el jugador durante un combate~~ — resuelto:
  **pilotar**. Sin armas manuales ni módulos a mano; la habilidad está en
  el vuelo, el posicionamiento y la gestión de objetivos (8.4.10)
- ¿Se amplía el catálogo por arriba (faltan supercarriers, solo hay 1
  dreadnought) o se recortan las clases capitales? (8.4.6)
- Qué módulos llevan botón y cuáles ciclan solos; cuánta energía consume
  cada uno (8.4.11)
- ~~Cuántos objetivos simultáneos admite cada casco y cuánto tarda el
  bloqueo~~ — valores de partida en v0.5.0: 3 objetivos, 4 s de fijado
  (8.4.10.2). Pendiente variar por clase de casco.
- EWAR: el ralentizador y el inhibidor de warp ya son módulos activos con
  botón (8.4.10); queda por decidir si hay más familias (interferencia de
  sensores, drenaje de energía) y si alguna es pasiva
- Cómo se muestran escudo/armadura/casco cuando sean tres capas separadas
  (15.6)
- ~~Qué naves llevan capacidad de minado~~ — resuelto: **módulo que ocupa
  ranura en cualquier casco**, pero las naves mineras dedicadas extraen
  del orden de ×10 más (8.2.1)
- Multiplicador exacto de extracción por clase de casco (8.2.1)
- ¿Gases y orgánicos usan el mismo módulo minero o uno propio, y la misma
  bodega de mineral? (8.2.1, 8.2.2)
- **Cómo se mueve el mineral de la minera industrial al carguero**:
  contenedor flotante, transferencia directa o bodega de flota (8.2.3) —
  bloquea el arquetipo industrial por completo
- Cifras de extracción y bodega de cada arquetipo minero (8.2.2)
- ¿Hay propiedad sobre un contenedor soltado en el espacio, o recogerlo es
  siempre legítimo? (8.2.3)
- Si el tipo de estrella influye mecánicamente (radiación, escudos) o es
  solo visual (5.6.0)
- ~~Mecánica de escaneo para encontrar puntos de salto~~ — resuelta: pulso
  direccional + triangulación, con módulo que ocupa slot (5.5.2)
- ~~¿El mundo se genera al descubrirlo o está pregenerado?~~ — resuelto:
  determinista por semilla + coordenadas, solo se persisten deltas (5.5.1)
- Cuántos pulsos acertados estabilizan una firma (5.5.2)
- ~~Cuántos puntos de spawn y criterio de rotación~~ — resuelto: 3 puntos
  fijos, rotación por ocupación (~15 jugadores/punto), no por tiempo (4.1.1)
- ~~Mezcla de recursos/ruinas/fauna por chunk~~ — resuelto: tablas de
  rareza ponderadas por distancia y aspereza, sin biomas con nombre (5.6.1)
- ~~¿Las ruinas dan pistas o son solo flavor?~~ — resuelto: pistas vía
  compendio compartido que nunca converge en respuesta (5.6.2)
- Si el umbral de spawn (15) se ajusta con telemetría real (4.1.1)
- Si el jugador puede elegir su punto de spawn manualmente (4.1.1)
- Valores exactos de las tablas de rareza por chunk (5.6.1)
- Cadencia de publicación de fragmentos de ruinas (5.6.2)
- Si el escáner ocupa slot alto o medio (5.5.2)
- Proporción de chunks sin salida sin descubrir (5.5.2)
- Si los nombres de chunk puestos por jugadores se moderan (5.5.2)
- ~~Qué ocurre con un chunk dormido~~ — resuelto: congelado, estado como
  timestamps y evaluación perezosa al despertar (5.4.1)
- ~~Duración de la histéresis antes de destruir una room vacía~~ —
  resuelto: 3 minutos, con volcado a Supabase al vaciarse (5.3)
- ~~Umbrales de la escalera de degradación~~ — resueltos como valores de
  partida, pendientes de recalibrar con tiempo de tick medido (5.4)
- ~~¿Migrar a Colyseum 0.16?~~ — resuelto: sí, como bump aislado y antes de
  construir el AoI (5.4)
- Reglas de conquista territorial
- Cuántos puntos de spawn simultáneos y criterio de rotación por carga
- Catálogo de órdenes de automatización por clase de nave (8.4.1)
- Mejoras que suben la eficiencia offline por encima del 40% base (8.4.1)
- Tope de fantasmas visuales offline simultáneos por chunk (8.4.1)
- Si el piloto automático online exige salir del modo vuelo o no (8.4.1)
- ~~¿CONCORD patrulla o solo responde?~~ — resuelto: solo responde, salvo
  presencia estática en el chunk del hub (4.3.4)
- Cómo se genera la mezcla recursos/ruinas/fauna por chunk
- Si las ruinas cuentan una progresión de misterio o son solo flavor/loot
- Catálogo exacto de la tienda NPC del hub inicial
- ~~Qué pasa con la nave mientras el jugador está dentro de una estación~~
  — resuelto: depende del tamaño de la estación (4.2.1)
- ~~Transición nave→estación~~ — resuelto: fundido corto de ~1s (4.2.2)
- ~~Capacidad de la instancia interior~~ — resuelto: una sola room con
  cola, sin instanciar (4.2.2)
- ~~Qué clasifica una estación como pequeña, mediana o grande~~ —
  resuelto: tres clases discretas por plano (Puesto / Estación / Bastión),
  con módulos como mejora dentro de la clase (4.2.3)
- Qué es exactamente la "protección parcial" de una estación mediana
  (propuesta: torretas de la estructura) (4.2.1)
- ~~Qué pasa con las naves guardadas si destruyen la estación~~ —
  resuelto: ~20% cae como botín, el resto entra en custodia con demora y
  comisión (4.2.4)
- Si un puesto puede ascender de clase o hay que reconstruir (4.2.3)
- Calibración de la custodia: % de botín, demora, comisión, y si aplica
  igual en conquista pacífica que en destrucción (4.2.4)
- Capacidad numérica de la room interior, y si el hub inicial es excepción
  y sí se instancia (4.2.2)
- ~~Cuántas facciones NPC y cómo se comportan~~ — resuelto: tres
  (territorial / mercante / errante), una implementada primero (1.1.2)
- ~~Diferencias visuales y tecnológicas~~ — resuelto: silueta + paleta +
  un rasgo mecánico por facción, sin árboles completos (1.1.3)
- ~~¿Se expanden las facciones NPC?~~ — resuelto: no avanzan solas; los
  jugadores bajan su influencia y ésta se regenera de forma perezosa (1.1.4)
- Nombres y lore de las tres facciones, y cuál se implementa primero (1.1.2)
- Ritmo de regeneración de influencia de facción (1.1.4)
- Si la reputación con facciones NPC es independiente de la de CONCORD (1.1.4)
- ~~Fórmula de degradación de CONCORD~~ — resuelta: distancia en saltos,
  retardo lineal y fuerza geométrica, sin escalar con nº de atacantes (4.3.1)
- ~~Qué manda CONCORD al intervenir~~ — resuelto: naves NPC reales y
  destruibles, con tope por room (4.3.2)
- ~~¿Queda flag/reputación tras agredir?~~ — resuelto: flag de combate
  corto + reputación persistente con umbral de proscrito (4.3.3)
- Calibración de `F0`, `k` y retardo con jugadores reales (4.3.1)
- Qué clase de naves manda CONCORD y si varía con la distancia (4.3.2)
- Duración del flag, umbral de proscrito y ritmo de recuperación (4.3.3)
- Si robar carga pesa lo mismo que disparar en la reputación (4.3.3)
- Si hay pod/cápsula de escape al perder la nave, o respawn sin nada
- Si existe seguro/reembolso parcial por pérdida de nave
- Cómo funciona el looteo de restos de una nave destruida
- Calibración coste de fabricación vs. riesgo real de pérdida (naves
  "desechables" para frontera vs. naves de alto valor en zona segura)
- Cómo se originan los créditos en la economía (misiones, venta a NPC, o
  solo circulan entre jugadores)
- Mecanismo de transporte de mercancía entre mercados de distintas
  estaciones (físico vs. logística automatizada)
- Impuestos/comisiones del mercado y quién se los queda

## 12. Progresión del jugador

**Sin sistema de niveles ni experiencia de personaje.** No hay skills que
entrenar ni XP que subir — toda la progresión viene del **equipo y la
nave**: mejores materiales, mejores módulos, naves más grandes o
especializadas. Un jugador nuevo con la nave adecuada puede ser tan
competente como un veterano; lo que cambia con el tiempo jugado es el
*acceso* a mejor equipo (por recursos, créditos, conocimiento del mapa),
no una ventaja de personaje inherente.

**Sin especialización forzada de rol.** No hay clases ni árboles de
habilidad que obliguen a elegir "soy minero" o "soy de combate" de forma
permanente — con el tiempo, cualquier jugador puede llegar a dominarlo
todo, limitado únicamente por qué naves/equipo tiene en cada momento (una
nave de combate no mina bien, una minera no combate bien — la
especialización existe a nivel de **nave**, no de jugador).

Esto refuerza que el foco de progresión a largo plazo esté en la economía,
la fabricación y el territorio (secciones 6, 8 y 9), no en un sistema de
niveles paralelo.

**Pendiente de definir:** si existe algún tipo de reputación o historial
(no XP, pero sí "cuánto confía CONCORD/una facción NPC en ti", por
ejemplo) que sea un tracking de comportamiento más que de poder.

## 13. Roadmap — estado del prototipo

Objetivo original: validar el stack completo (Phaser + Colyseum +
Supabase) con la pieza más pequeña de gameplay real. El prototipo ha ido
bastante más allá de la fase 0 original en pulido de cliente, aunque
sigue siendo un único chunk fijo sin las piezas grandes de mundo/economía
todavía.

**Ya implementado:**
1. Movimiento de nave sincronizado en tiempo real, con predicción local e
   interpolación de remotos (ver 5.2) — resuelve el desajuste visual
   entre jugadores conectados a la vez.
2. Minado básico: asteroides fijos en el chunk, extracción simple,
   inventario visible en el HUD.
3. Combate mínimo: disparo directo, daño y destrucción de nave (sin el
   apuntado híbrido de 8.4 ni pérdida de items todavía).
4. Un único chunk fijo con borde/límite real (30.000 unidades, tamaño de
   diseño definitivo — ver 5.5), sin sistema de descubrimiento ni
   CONCORD todavía.
5. Control completo: teclado (WASD) y táctil (joystick que aparece donde
   tocas + botón de acción contextual), pensado para jugarse desde el
   móvil.
6. Cliente robusto: indicador de ping real, reconexión automática si se
   cae la conexión, aviso de "servidor despertando" (Render free tier).
7. Dos pantallas antes de entrar: changelog scrolleable con barra de
   estado fija, y selección/creación de personaje (nombre, hasta 5 —
   placeholder en `localStorage`, ver sección 7).
8. Naves reales: 41 modelos catalogados por clase EVE-style con
   fabricante Fiji Heavy Industries (ver 8.3), con sprite y sonido de
   motor real en el juego (todavía una única nave inicial para todos).
   La naveteca (`client/public/naveteca/`) es editor, no solo visor.
9. Menú de opciones con "Cerrar juego", versión visible en pantalla.
10. Iconografía propia y botón de acción contextual (ver 15): atlas de 16
    iconos compartido entre HUD y mundo, un único botón que cambia de
    significado según lo que haya a rango, decidido por el servidor y
    enviado por mensaje privado solo al cambiar.

**Todavía fuera del prototipo:** modo a pie/estaciones, crafteo real de
naves (más allá de usar el sprite/stats ya catalogados), selección de
nave por el jugador, sistema de chunks dinámico y descubrimiento,
territorio/corporaciones, facciones NPC no-humanas, precursores/ruinas,
gradiente de CONCORD, pérdida de nave al morir, persistencia real en
Supabase (sustituir el placeholder de `localStorage`).

**Pendiente de definir:** orden exacto de lo siguiente — candidatos
fuertes son Supabase (para que los personajes no dependan del navegador)
y crafteo real, antes de abrir el sistema de chunks dinámico.

Dos tareas técnicas ya decididas que encajan aquí: **desacoplar
simulación de `patchRate`** (5.4) y el **bump a Colyseum 0.16** (5.4),
este último obligatorio antes de construir el AoI.

## 14. Infraestructura de desarrollo

Decisiones prácticas sobre cómo se despliega y se itera el prototipo —
no son diseño de juego, pero condicionan cómo de rápido se puede iterar.

### 14.1 Hosting

- **Servidor (Colyseum)**: Render, plan free, servicio `mmo-espacial-server-eu`,
  región **Frankfurt** (antes Oregon — se migró por latencia: ~190ms desde
  España bajaron a ~60ms). Se "duerme" tras inactividad (de ahí el aviso de
  "servidor despertando" en el cliente). Render no permite cambiar la
  región de un servicio existente — mover de región siempre implica crear
  uno nuevo y migrar la URL, no hay otra forma.
- **Cliente (Phaser)**: GitHub Pages, construido con Vite y publicado vía
  GitHub Actions (`deploy-pages.yml`) en cada cambio dentro de `client/`,
  con `VITE_SERVER_URL` apuntando al servidor de Render de arriba.
- Repo: `egoivaldes-code/mmo-espacial` (público).

### 14.2 Flujo de parches

El desarrollo va por parches en `.zip`, no por edición manual del repo.
Un workflow propio (`.github/workflows/apply-patch.yml`) aplica el parche
solo: se sube un `spacemmo_*.zip` a la raíz de `main`, el workflow lo
descomprime, crea/sobreescribe archivos en sus rutas reales, borra el
zip, hace commit y push, y dispara el deploy de Pages si el cambio tocó
`client/`. Detalle completo del mecanismo (incluida la protección contra
zip-slip/symlinks y los metadatos opcionales `PATCH.json`/`DELETE.txt`)
en el `README.md` del repo.

**Limitación conocida — archivos dentro de `.github/workflows/`.**
GitHub bloquea por diseño que el `GITHUB_TOKEN` automático de un workflow
modifique otros archivos de workflow (así un workflow nunca puede
ampliarse permisos a sí mismo sin que quede a la vista) — no depende de
los permisos que se activen en Settings, es una restricción de
plataforma. Por tanto `apply-patch.yml` **no puede aplicarse a sí mismo
ni a `deploy-pages.yml`**: cualquier cambio a un archivo dentro de
`.github/workflows/` hay que subirlo a mano vía "Add file → Upload
files" en la propia web de GitHub (funciona bien en móvil, evita el
editor de código en el navegador).

### 14.3 Política de versionado

- **`v0.0.X`** — parches pequeños: fixes, ajustes de UI, mejoras
  puntuales de una mecánica existente.
- **`v0.X`** — parches gordos: una pieza nueva de gameplay o
  infraestructura de mundo (sistema de chunks dinámico, crafteo real,
  modo a pie, CONCORD). Al llegar uno de estos, el contador de parches
  pequeños vuelve a 0.
- Historial completo en `CHANGELOG.md` (raíz del repo y
  `client/public/CHANGELOG.md`, esta última es la copia que lee el propio
  juego en la pantalla de inicio).

### 14.4 Auditoría completa del proyecto (v0.5.9 → v0.5.10)

Pasada completa por servidor y cliente en busca de bugs, bucles/costes
que escalen mal, y huecos de sincronización/rendimiento/latencia. No es
una lista de TODO — es un registro de lo que se encontró y por qué se
decidió actuar o no sobre cada cosa, para no tener que redescubrirlo.

**Corregido en v0.5.9** (ver CHANGELOG):
- Bug real: la orientación guardada (`facing`) no reflejaba la real de
  vuelo (`rotation`) — quedaba congelada en el valor de cuando se cargó
  la partida.
- `this.clients.find(...)` (recorrido lineal, O(jugadores conectados))
  en cuatro puntos calientes → `Map` sessionId→Client, O(1).

**Corregido en v0.5.10** (ver CHANGELOG):
- **Minado a 4Hz, no a 20Hz.** `tryMine()` se llamaba en cada tick del
  servidor mientras alguien mantenía pulsado minar. `MINING_RATE_BASE`
  sube ×5 (de 5 a 25) para que el ritmo de extracción por segundo sea
  idéntico — solo cambia la frecuencia de la comprobación.
- **`setTimeout` de respawn ya no queda huérfano.** Se trackea en
  `pendingRespawnTimeouts` y `onDispose()` los cancela todos al cerrar
  la sala.
- **Válvulas de seguridad**: `maxClients = 80` en la sala, y límite de
  40 mensajes/segundo por cliente (por encima se descarta en silencio,
  sin desconectar por un pico de red normal). Ninguna de las dos
  resuelve el problema de fondo de abajo — son un tope para que una
  anomalía no tumbe la partida mientras tanto.

**Encontrado, sin tocar todavía — por qué:**

- **Una sola sala global, sin sharding.** `index.js` define un único
  `"chunk"`, y Render corre 1 sola instancia (plan free). Todo el
  juego —cuantos jugadores existan— corre en un proceso Node, un hilo,
  un tick de 20Hz. Es la arquitectura correcta para el prototipo
  (dividir en salas reales necesita descubrimiento de chunks, que
  todavía no existe — ver 5), pero es el techo real de escalado. No se
  toca hasta que haga falta de verdad. `maxClients=80` (arriba) es un
  parche de emergencia, no una solución — a partir de ahí la sala
  simplemente rechaza gente nueva, no reparte la carga.
- **Sin área de interés.** Los tres `MapSchema` (jugadores, NPCs,
  asteroides) se replican enteros a cada cliente conectado sin filtrar
  por distancia — con `WORLD_SIZE=30.000` disperso, cada cliente
  descarga estado de gente invisible a kilómetros. Con pocos jugadores
  es gratis; es el segundo cuello de botella real tras la sala única, y
  se aborda junto con el sharding (un chunk *es*, de forma natural, un
  filtro de área de interés — no tiene sentido resolver esto antes que
  eso).
- **IA de NPCs es O(NPCs × jugadores)**, 4 veces/segundo — cada NPC
  recorre a todos los jugadores buscando el más cercano
  (`updateNpcs()`). Ya señalado en el propio código como conocido.
  Necesita rejilla espacial cuando haya "decenas de NPCs" de verdad, no
  antes.
- **Constantes de física duplicadas a mano entre cliente y servidor**
  (masa, empuje, giro — ver 8.4.6.1). Ya documentado como riesgo: un
  cambio de balance que se olvide replicar en el otro lado
  desincroniza la predicción local del cliente frente al servidor
  (visible como tirones). Candidato a archivo de config compartido el
  día que haya build step que lo permita compartir entre `server/` y
  `client/` limpiamente.
- **Normalización de barras de vida con constantes sueltas en el
  cliente** (`npc.shield / 380`, `npc.structure / 632`,
  `CRUISER_SHIELD_MAX = 420`) en vez de leer los valores reales del
  catálogo (`server/data/shipStats.js` / lo que ya manda el propio
  jugador). Funcionan hoy por coincidencia numérica, pero se
  desincronizarán solas en cuanto una clase de nave cambie sin que
  alguien recuerde tocar estas líneas también. Cosmético (una barra de
  vida un pelín imprecisa), no urgente.


### 14.5 Prototipo de shards (`proto-shards/`, aparte del juego)

Primer intento de medir el techo real del punto "una sola sala global"
de 14.4. Vive en `proto-shards/`, no toca `server/` ni `client/` y no lo
despliega ningún workflow. Detalle completo y cifras en
`proto-shards/README.md`.

- **Reparto:** sistema N → shard `N % número_de_shards`. Todos los shards
  conocen la misma lista de URLs, así que cualquiera enruta sin Redis. En
  Render, un servicio web por shard, para que el balanceador aleatorio no
  mande a nadie al proceso equivocado (ver 5.4, nota técnica).
- **Aplica lo ya decidido:** simulación a 20 Hz desacoplada del envío,
  tabla de `patchRate` y anillo lejano de 5.4, radio fijo de 3000 u
  (8.4.7), salas que duermen vacías (5.3).
- **Red:** `ws` directo con snapshots binarios de 8 bytes por nave y área
  de interés por rejilla, en vez del estado de Colyseus.
- **Lo que salió en v0.1 (máquina de 2 núcleos, generador de carga
  incluido):** 2000 jugadores en 8 sistemas van sobrados (1,5–2 ms de tick
  por sistema, 6–8 KB/s por jugador); una batalla de 1000 jugadores a la
  vista unos de otros supera los 50 ms de tick en los picos. El límite es
  la batalla concentrada, no el total de jugadores.
- **v0.2 — tres cambios:**
  - *Envío por celdas:* cada celda de 500 u se codifica una vez por envío y
    los snapshots copian bloques. Batalla de 1000: tick medio de 17 a 6 ms,
    picos de 52 a 22 ms.
  - *Deltas:* solo viajan las naves que cambian, más un fotograma clave
    por nave cada segundo; 6 bytes por nave en vez de 8. En batalla, -18 %
    de ancho de banda; con un 60 % de naves quietas, -40 %.
  - *Estado en el salto:* token firmado con HMAC (secreto compartido por
    los shards, un solo uso, 30 s, ligado al sistema de destino). Sin
    Redis ni base de datos en el salto; el guardado duradero en Supabase
    (7.1) sigue aparte.
- **v0.3 — velocidad y estima por rumbo:** cada nave viaja con su
  velocidad, el cliente la extrapola y el servidor solo la reenvía cuando
  se aparta de esa estima. Por sí solo no ahorra (en la prueba las naves
  maniobran todo el rato y cada una pesa 8 bytes en vez de 6), pero
  permite **bajar la tabla de `patchRate` de 5.4 a la mitad** (8/8, 6/3,
  5/2 y 4/2 Hz) y aun así verse más suave que la tabla original sin
  velocidad. Batalla de 1000: 30 → 22 KB/s por jugador; repartido:
  6 → 4,5 KB/s.
- **Propuesta para el juego:** cuando se construya el AoI en `ChunkRoom`,
  partir de esta tabla a mitad de ritmo con velocidad, no de la original
  de 5.4. Sigue pendiente la excepción de 5.4 (quien te ataca, a ritmo
  completo).

---

## 15. Interfaz

Sección añadida al final para no renumerar las anteriores: hay
referencias cruzadas por todo el documento ("ver 5.7") que se romperían.

### 15.1 Principio — el mundo es el juego, la interfaz estorba

El juego se juega **en móvil, en vertical, con un pulgar**. Esa es la
restricción que manda sobre todo lo demás: cada elemento permanente de
interfaz es superficie de pantalla que deja de ser espacio. Por tanto:

- **Nada permanente que no se use constantemente.** Un botón que solo
  sirve a veces no se queda apagado ocupando sitio: desaparece.
- **Iconos antes que palabras.** Se leen de un vistazo, ocupan menos y no
  hay que traducirlos.
- **Ningún menú anidado en el HUD de vuelo.** Si algo necesita submenús,
  es un panel aparte (inventario, mapa, gestión de corporación), no parte
  de la interfaz de pilotar.

### 15.2 Separación mundo / interfaz

Dos capas con tecnologías distintas, decidido en v0.1.4 y confirmado
aquí:

| Capa | Tecnología | Qué contiene |
|---|---|---|
| Mundo | Phaser (canvas) | Naves, asteroides, estrella, estelas, retículas, marcadores sobre objetos |
| Interfaz | HTML/CSS nativo | Botones, paneles, menús, contadores, texto |

El motivo es la nitidez: el navegador dibuja HTML a la resolución real de
la pantalla sin configurar nada, mientras que el texto y las formas
dibujadas dentro del canvas hay que corregirlas a mano y aun así se
degradan con el zoom. Regla práctica: **si tiene coordenadas en el
espacio, es Phaser; si está pegado al borde de la pantalla, es HTML.**

### 15.3 Iconografía — un solo archivo, teñido por código

Los iconos viven en **un único atlas** (`client/public/ui/icons.png`,
rejilla 4×4 de celdas de 256 px, fondo transparente). Dos razones:

1. **Una descarga en vez de dieciséis.** En móvil con conexión mala, esa
   es la diferencia entre ver el HUD entero de golpe o verlo aparecer a
   trozos.
2. **El mismo archivo sirve a las dos capas.** En HTML se usa como
   *máscara* CSS; en Phaser como hoja de sprites. El navegador lo
   descarga una sola vez y lo reutiliza.

**Los iconos se dibujan en blanco y se colorean por código**
(`background-color` en CSS, `setTint` en Phaser). Un solo dibujo de nave
sirve para amigo, enemigo, neutral y apagado. Guardar una imagen por
color multiplicaría el peso sin ganar nada, y ataría el color a la
imagen: los colores de facción y de estado cambiarán mucho durante el
desarrollo, la forma de una nave no.

Contenido del atlas v0.2.0 (índices 0-15, orden de lectura):

| # | Icono | Uso |
|---|---|---|
| 0 | Warp | Botón de warp |
| 1 | Escanear | Módulo de escaneo direccional (5.5.2) — reservado |
| 2 | Atracar | Acción contextual: estación |
| 3 | Mapa | Mapa del sistema / grilla — reservado |
| 4 | Carga | Contador de bodega en el HUD |
| 5 | Objetivo | Fijar blanco — reservado |
| 6 | Minar | Acción contextual: asteroide |
| 7 | Arma | Combate (8.4) — reservado |
| 8 | Nave | Integridad del casco en el HUD; marcador de nave |
| 9 | Estación | Marcador de estación (§3) — reservado |
| 10 | Punto de salto | Acción contextual: activar salto (5.5) |
| 11 | Asteroide | Sprite de asteroide en el mundo |
| 12 | Contenedor | Acción contextual: abrir pecio |
| 13 | Ruina precursora | Marcador de anomalía (5.6.2) — reservado |
| 14 | Retícula fijando | Bloqueo en curso |
| 15 | Retícula fijado | Objetivo de la acción contextual |

Los marcados "reservado" están dibujados pero sin uso hasta que exista la
mecánica correspondiente. Están de antemano a propósito: el estilo
gráfico sale coherente cuando los iconos se generan de una tirada, no de
uno en uno a lo largo de meses.

### 15.4 Botón de acción contextual

**Hay un único botón de acción**, y su significado lo determina lo que el
jugador tenga a rango:

| Acción | Objeto | Pulsación |
|---|---|---|
| `mine` | Asteroide, y solo con módulo de minado montado | Mantener |
| `dock` | Estación atracable (§3) | Un toque |
| `gate` | Punto de salto reconocido (5.5) | Un toque |
| `loot` | Pecio / contenedor | Un toque |

Reglas:

- **Gana lo más cercano.** Sin menús, sin listas, sin desambiguación por
  parte del jugador. Si hay varias cosas cerca, una **retícula sobre el
  objeto elegido** dice cuál es; para cambiar de objetivo, te acercas al
  otro.
- **Si no hay nada a rango, el botón no existe** — no aparece apagado.
- **El equipamiento filtra la acción.** Una nave sin módulo de minado
  montado sencillamente no ve el botón junto a un asteroide (ver 8.2.1).
  Lo que decide es la ranura ocupada, no la clase de casco: cualquiera
  puede montar el módulo, pero la clase determina cuánto extrae, y la
  diferencia es de orden de magnitud.
- **El botón no comunica el rendimiento.** Un crucero con módulo minero
  ve exactamente el mismo botón que una minera dedicada; lo que cambia es
  la velocidad a la que sube el contador de bodega. La interfaz no tiene
  que avisar de que estás minando mal — el número lo dice solo.

#### 15.4.1 Botones de combate — aparecen con el objetivo

Los módulos activos de combate (8.4.10) son hasta cinco botones más:
disparar, tanque activo, ralentizador, inhibidor de warp y una reserva por
casco. Sumados al warp y al botón de acción contextual son **siete**, y eso
es mucho para una pantalla vertical manejada mientras se pilota.

**Regla, coherente con 15.1: los botones de combate solo existen mientras
haya un objetivo fijado.** Sin objetivo no hay nada que disparar ni a quién
ralentizar, así que desaparecen igual que desaparece el botón de acción
cuando no hay nada a rango. Volando por el vacío la pantalla vuelve a tener
dos botones.

**Disposición:** el pulgar izquierdo pilota y el derecho pulsa; los botones
de combate se agrupan en el lado derecho, por encima de los dos fijos. El
jugador no puede mirar la botonera mientras vuela, así que la posición de
cada módulo debe ser **estable entre combates**: siempre el mismo módulo en
el mismo sitio, aunque el casco no lleve alguno y quede un hueco. Reordenar
los botones según lo equipado obligaría a leerlos cada vez.

**Estado visible en el botón:** encendido, apagado y sin energía suficiente
son tres estados distintos y hay que distinguirlos. Un botón que no
responde por falta de energía y uno apagado se ven igual si no se cuidan, y
el jugador concluye que el juego falla.

**Qué NO es el botón de acción contextual:** no es una barra de acciones
que se vaya llenando. Si un objeto admite varias cosas (atracar en una estación y
además repararse), la acción contextual es solo la principal —
"atracar" — y el resto vive dentro del panel de la estación, no en el
HUD de vuelo.

#### 15.4.2 Referencia fuera de pantalla / demasiado lejos para leerse — implementado (v0.5.7)

Dos problemas de lectura distintos, mismo remedio: un punto de tamaño
**fijo en pantalla** (no se encoge con el zoom — se contrarresta con
`setScale(1/zoom)` en el cliente, ya que un objeto colocado en el mundo
se escala igual que todo lo demás si no se hace nada).

- **Zoom muy alejado**: por debajo de `OFFSCREEN_SHIP_ZOOM_THRESHOLD`
  (0,15) el sprite de una nave (NPC u otro jugador) se reduce a un par de
  píxeles y se pierde visualmente. Se sustituye por el punto, en su
  posición real, sin esperar a que además esté fuera de cámara.
- **Objetivo fijado fuera de la parte de mundo visible**: pasa a
  CUALQUIER zoom, no hace falta estar alejado — el punto se coloca en el
  borde de la vista de cámara (con un margen constante en píxeles), en la
  dirección real hacia el objetivo, para no tener que alejar la cámara
  solo para encontrarlo.

**Los objetivos fijados llevan el tratamiento siempre** (offscreen o
demasiado pequeños); el resto de naves solo cuando el zoom está muy
alejado — así no se llena la pantalla de puntos con el zoom normal de
combate. Color: blanco para naves genéricas, naranja (mismo tono que la
retícula de bloqueo) para objetivos fijados, para que se lean como "lo
mismo" de un vistazo. Radios pequeños a propósito (4-6px en pantalla) —
son referencia, no deben competir visualmente con los sprites reales. La
propia nave del jugador nunca puede quedar OFFSCREEN (la cámara la
sigue siempre), pero sí puede volverse igual de ilegible que las demás
con zoom extremo — para eso está el triángulo de 15.4.3, un caso
distinto con remedio distinto.

#### 15.4.3 Triángulo de referencia de la propia nave — implementado (v0.5.9)

La propia nave nunca está fuera de cámara (la sigue siempre), pero su
sprite se vuelve igual de ilegible que el de cualquier otra con zoom muy
alejado — un punto no serviría aquí porque no dice hacia dónde se mira,
que es precisamente el único dato que hace falta de un vistazo cuando ya
no se distingue el sprite.

- **Umbral**: `OWN_SHIP_INDICATOR_ZOOM_THRESHOLD` = media geométrica de
  `MIN_ZOOM` y `MAX_ZOOM` — el 50% del recorrido de zoom en escala
  **logarítmica**, no lineal, porque el zoom se siente multiplicativo
  (pellizcar duplica o divide, no suma). Por debajo del umbral (más
  alejado que la mitad) aparece el triángulo; por encima (más cerca)
  desaparece y se ve el sprite normal. Un único umbral cubre las dos
  direcciones.
- **Vive en la capa de HUD**, no en el mundo: su tamaño en pantalla es
  constante sin tener que contrarrestar el zoom a mano (a diferencia de
  los marcadores de 15.4.2, que sí viven en el mundo y necesitan
  `setScale(1/zoom)`).
- **Anclado al centro exacto de la pantalla**, no a la posición en
  pantalla de la nave (que puede quedar un pelín descentrada por el
  suavizado del seguimiento de cámara, `startFollow` con lerp 0,15) — así
  queda garantizado que esté siempre bien centrado, sin heredar ese
  suavizado.
- Gira para reflejar el rumbo real (`facing + 90°`, misma convención que
  el sprite de la nave, que también parte apuntando hacia arriba).

#### 15.4.4 Estrellas de fondo a tamaño constante — implementado (v0.5.9)

Las estrellas vivían en el mundo (para el paralaje de `scrollFactor`),
así que su tamaño en pantalla escalaba con el zoom igual que cualquier
sprite — casi invisibles con `MIN_ZOOM` (0,025), manchas grandes con
`MAX_ZOOM` (2,5). Son el fondo del universo, no objetos del mundo: su
tamaño no debería depender de lo cerca o lejos que esté la cámara de la
acción local. Corregido con el mismo truco que los marcadores de 15.4.2
(`setScale(1/zoom)`), aplicado a las 900 estrellas cada vez que el zoom
cambia de verdad (no en cada frame si nadie está haciendo zoom en ese
instante — barato pero no gratis con 900 objetos).

### 15.5 Quién decide la acción — el servidor

El servidor calcula qué acción tiene disponible cada jugador y se lo
comunica. **El cliente solo dibuja lo que le dicen.** Si lo decidiera el
cliente, bastaría con manipularlo para atracar desde fuera de rango o
minar sin nave minera. El servidor vuelve a validar la capacidad al
ejecutar la acción, no solo al ofrecerla.

**Cómo viaja el dato, y por qué así.** No va por el estado replicado de
Colyseus. El estado es una pizarra compartida que se difunde a todos los
jugadores de la sala: poner ahí "este jugador tiene un asteroide a rango"
haría que ese dato llegue a los otros cuarenta y nueve pilotos del
sistema, a quienes no les sirve de nada. En su lugar:

- **Mensaje directo** al cliente afectado (`client.send`), no estado
  compartido.
- **Solo cuando el resultado cambia** respecto al anterior. Volando por
  el vacío no se transmite nada en absoluto.
- **A 4 Hz, no a los 20 Hz del tick de simulación.** Nadie percibe 250 ms
  de retraso en que se ilumine un botón, y recalcularlo veinte veces por
  segundo sería tirar el 80% del cálculo a la basura.

Este patrón —*información que solo le importa a un jugador va por mensaje
privado, con envío por cambio y no por tick*— debería ser la norma para
todo lo que sea interfaz: avisos, resultados de escaneo, notificaciones
de corporación. El estado replicado se reserva para lo que de verdad
tienen que ver todos: posiciones, estructuras, propiedad.

**Deuda técnica reconocida.** La búsqueda de lo que hay a rango recorre
hoy todos los objetos del chunk por cada jugador. Con pocos pilotos y 120
asteroides es irrelevante. Cuando un chunk tenga cientos de objetos y
decenas de naves hará falta una **rejilla espacial** (dividir el chunk en
casillas y consultar solo las nueve vecinas). No se implementa todavía a
propósito: añade complejidad para resolver un problema que aún no existe,
y encaja de forma natural con el trabajo de degradación bajo carga (5.4),
que necesitará esa misma rejilla para construir el área de interés.

### 15.5.1 Pack de UI comprado (Wenrexa "Sci-Fi Minimalism") — v0.5.11

Nemesis compró un pack de assets de UI y pidió auditarlo antes de
integrarlo. Veredicto: bueno para "cromo" general, incompleto para lo
que el juego necesita — los iconos venían de un survival de colonia
(población, medicina, O2, comida), no de un MMO espacial, así que no
hay ni un icono de escudo, estructura, capacitor, carga o fijado de
objetivo entre los suyos.

**Integrado** (`client/public/ui-pack/`):
- `bg-nebula.jpg` — fondo de las pantallas de intro/login/personaje,
  atenuado con degradado oscuro. Reducido de 1920×1080/134KB a
  960×540/6,8KB (era desenfocado de fábrica, no pierde nada).
- `icon-settings.png` — icono de engranaje real, sustituye al emoji ⚙
  del botón de opciones.
- `panel-bar.png` — barra metálica decorativa rematando las cajas de
  login/personaje.
- **Botones**: la FORMA (esquinas cortadas en ángulo) y el COLOR (cian,
  ya el mismo que usaba el resto del HUD) se tomaron del pack, pero
  implementados en CSS puro (`clip-path`, clase `.btn-scifi`), NO como
  los PNG de botón del pack tal cual. Motivo: esos vienen a un ancho
  fijo, pensados para un motor con 9-slice de verdad — con texto de
  longitud distinta según el idioma (i18n), un botón raster estirado a
  cualquier ancho se ve borroso o deformado. Vectorial resuelve esto sin
  perder el aspecto del pack.

**Reservado, sin usar todavía**:
- `hero-card.png` / `hero-card-2.png` — marcos de tarjeta en ángulo,
  formato retrato. No encajan en la lista de texto plano actual de
  personajes; el candidato natural es una futura pantalla de selección
  de nave (13, "todavía fuera del prototipo").
- `icon-planet.png` / `icon-reticle.png` — sin hueco claro en la UI de
  hoy; se guardan por si aparece un uso natural (mapa del sistema,
  acento visual de fijado).

**Descartado**: el resto del pack (los 15 iconos `IconD*`, el logo
—una cabeza de lobo, sin relación con la identidad del juego—, las
tarjetas de ejemplo `Main Game(Example)/Btn*`) no encaja o queda
redundante con lo ya integrado.

**Bug real encontrado de paso**: `#login-password-input` nunca tuvo
ninguna regla CSS propia (solo el campo de email la tenía) — se veía
con el fondo blanco por defecto del navegador. Corregido.

**Iconos de combate — resuelto en v0.5.12.** Nemesis generó los 5
iconos del inventario de prompts (escudo, casco/estructura, capacitor,
piloto crucero, auto-fijado) con un generador de imagen, todos juntos
en una sola entrega. Procesado igual que las torretas en su momento:
detección automática de las 5 regiones (componentes conexos con
dilatación, para separar iconos con trazos que no se tocan entre sí —
p. ej. las líneas de movimiento sueltas del icono de crucero), paso de
blanco-sobre-negro a blanco con transparencia real, y reescalado al
mismo margen/proporción que los 16 iconos ya existentes (medido de un
icono real del set con NumPy, no a ojo). Encajan perfecto con el estilo
ya existente — línea fina blanca, mismo grosor, mismo margen.

La hoja `ui/icons.png` crece de 4×4 a 4×6 (quedan 3 huecos libres). El
CSS de `.ui-icon` (`mask-size`/`mask-position`, ver 15.3) dependía del
tamaño exacto de la rejilla — actualizado a la vez, documentando en el
propio CSS qué tres números tocar si la rejilla vuelve a crecer.

**Usados de verdad, no solo añadidos a la hoja**: nuevo indicador
«Piloto crucero activado» en el HUD (8.4.10.3 no tenía NINGÚN reflejo
visual hasta ahora, solo se notaba por tacto), e iconos de escudo/
casco/capacitor junto a sus barras de combate — propias y del objetivo
fijado —, teñidos con el mismo color que cada barra vía `currentColor`.
El icono de auto-fijado (8.4.10.4) queda en la hoja, reservado para un
futuro ajuste visual del panel de opciones.

### 15.6 Pendiente de diseñar

- Disposición del HUD en horizontal y en pantallas grandes (hoy todo está
  pensado para vertical a una mano).
- Panel de estación: qué se ve al atracar y cómo se navega (§3).
- Representación de escudo, estructura y energía: son **tres** barras, no
  las dos que promete 15.1 (ver 8.4.3). Hoy solo hay un número de
  integridad. La energía complica el HUD y es imprescindible para que el
  tanque activo sea una decisión y no un botón siempre pulsado.
- Indicador de dirección del daño en el borde de la pantalla: con
  francotiradores a 3000 unidades te pueden matar desde fuera de la vista
  (8.4.7), y sin aviso eso es indistinguible de un fallo del juego.
- Overview tipo EVE (lista textual de objetos del sistema) — si existe,
  cómo convive con un HUD pensado para no tener listas.
- Marcadores en el borde de la pantalla para objetos fuera de vista.
